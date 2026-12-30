"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { ApiError, apiClient } from "@/lib/api/client";
import { financialStatusLabels, type FinancialAmounts } from "@/lib/api/individual-contributions";
import Button from "@/components/ui/Button";

const demoObligations = [
  { id: "30000000-0000-4000-8000-000000000001", label: "Cotisation novembre", dueDate: "30/11/2026", balance: 1500, financial: undefined },
  { id: "30000000-0000-4000-8000-000000000002", label: "Cotisation décembre", dueDate: "31/12/2026", balance: 1000, financial: undefined },
];

const field = "w-full rounded-lg border border-current/20 bg-transparent px-3 py-2";
type Proposal = {
  previewId?: string;
  allocatedMinor: number;
  unallocatedMinor: number;
  allocations: { obligationId: string; amountMinor: number; beforeMinor: number; afterMinor: number }[];
};

export type PaymentContext = {
  endpoint: string;
  currencyCode?: string;
  member: { id: string; name: string };
  obligations: { id: string; label: string; dueDate: string; balanceMinor: number; financial?: FinancialAmounts }[];
  methods: { id: string; name: string; referenceRequired: boolean }[];
};

type Confirmation = { previewId: string; key: string; amountMinor: number; date: string; method: string; reference?: string };
type Recorded = { payment: { id: string; amountMinor: number } };

export default function PaymentForm({ recipe, canConfirm = false, reload, onSubmissionLock, operational = false, recoveryScope }: {
  recipe?: PaymentContext; operational?: boolean; recoveryScope?: string; canConfirm?: boolean; reload?: () => Promise<void>; onSubmissionLock?: (locked: boolean) => void;
}) {
  const currency = recipe?.currencyCode ?? "XOF";
  const amountFormat = new Intl.NumberFormat("fr", { style: "currency", currency });
  const factor = 10 ** amountFormat.resolvedOptions().maximumFractionDigits!;
  const format = { format: (minor: number) => amountFormat.format(minor / factor) };
  const obligations = recipe ? recipe.obligations.map(item => ({ ...item, balance: item.balanceMinor })) : demoObligations;
  const [method, setMethod] = useState(recipe?.methods[0]?.id ?? "cash");
  const needsReference = recipe?.methods.some(item => item.id === method && item.referenceRequired);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Proposal>();
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [confirming, setConfirming] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [recorded, setRecorded] = useState<Recorded["payment"]>();
  const [refreshFailed, setRefreshFailed] = useState(false);
  const active = useRef(false);
  const recoverySlot = recipe && canConfirm
    ? "ikbs.c4.pending." + (operational ? recoveryScope + ":" + recipe.endpoint : recipe.member.id)
    : undefined;
  const [pending, setPending] = useState<{ slot?: string; key?: string }>({});
  const pendingKey = pending.slot === recoverySlot ? pending.key : undefined;
  const safeToEdit = !busy && !uncertain && !pendingKey && !refreshFailed && pending.slot === recoverySlot;

  useEffect(() => {
    if (!recoverySlot) return;
    const timer = window.setTimeout(() => {
      try {
        setPending({ slot: recoverySlot, key: localStorage.getItem(recoverySlot) ?? undefined });
      } catch {
        setPending({ slot: recoverySlot });
        setError("Le stockage de la référence de récupération est indisponible.");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [recoverySlot]);

  function clearPending(key: string) {
    if (!recoverySlot) return;
    try {
      if (localStorage.getItem(recoverySlot) === key) localStorage.removeItem(recoverySlot);
    } catch {
      setError("La référence locale n’a pas pu être effacée.");
    }
    setPending({ slot: recoverySlot });
  }

  async function recover() {
    if (!recipe || !canConfirm || !pendingKey || active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await apiClient<({ status: "CONFIRMED" } & Recorded) | {
        status: "INDETERMINATE" | "INCONSISTENT";
      }>(recipe.endpoint.replace(/\/preview$/u, "") + "/recovery/" + encodeURIComponent(pendingKey));
      if (response.status !== "CONFIRMED") {
        setError(response.status === "INCONSISTENT" ? "Incohérence du registre. Demandez un contrôle avant de poursuivre."
          : "Le résultat reste indéterminé. Conservez la référence et réessayez la vérification.");
        return;
      }
      clearPending(pendingKey);
      setRecorded(response.payment);
      setConfirmation(undefined);
      setResult(undefined);
      setUncertain(false);
      onSubmissionLock?.(false);
      await refreshBalances();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "La vérification est indisponible.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  async function refreshBalances() {
    try {
      await reload?.();
      setRefreshFailed(false);
    } catch {
      setRefreshFailed(true);
    }
  }

  async function confirm() {
    if (!recipe || !canConfirm || !confirmation || !recoverySlot || active.current) return;
    try {
      const stored = localStorage.getItem(recoverySlot);
      if (stored && stored !== confirmation.key) {
        setPending({ slot: recoverySlot, key: stored });
        setConfirmation(undefined);
        setResult(undefined);
        setConfirming(false);
        setError("Une référence est déjà en attente pour ce membre. Vérifiez d’abord ce versement.");
        return;
      }
      localStorage.setItem(recoverySlot, confirmation.key);
    } catch {
      setError("Le stockage de la référence est nécessaire avant de confirmer.");
      setConfirming(false);
      return;
    }
    setPending({ slot: recoverySlot, key: confirmation.key });
    active.current = true;
    onSubmissionLock?.(true);
    let keepLocked = false;
    setBusy(true);
    setError("");
    try {
      const response = await apiClient<Recorded>(recipe.endpoint.replace(/\/preview$/u, ""), {
        method: "POST", headers: { "Idempotency-Key": confirmation.key },
        body: JSON.stringify({ previewId: confirmation.previewId, confirmed: true }),
      });
      clearPending(confirmation.key);
      setRecorded(response.payment);
      setConfirmation(undefined);
      setResult(undefined);
      setUncertain(false);
      await refreshBalances();
    } catch (failure) {
      const definitive = !uncertain && failure instanceof ApiError && [400, 403, 404, 409, 422].includes(failure.status);
      keepLocked = !definitive;
      setUncertain(keepLocked);
      if (definitive) {
        clearPending(confirmation.key);
        setConfirmation(undefined);
        setResult(undefined);
        if (failure.status === 409) await refreshBalances();
      }
      setError(definitive
        ? failure.message
        : "Résultat inconnu. Vérifiez le même versement avec la clé conservée avant toute nouvelle tentative.");
    } finally {
      setConfirming(false);
      onSubmissionLock?.(keepLocked);
      active.current = false;
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!safeToEdit || active.current) return;
    active.current = true;
    const form = new FormData(event.currentTarget);
    const body = {
      currencyCode: currency, amountMinor: Number(form.get("amount")), paymentDate: form.get("date"),
      paymentMethodId: form.get("method"),
      ...(needsReference && { reference: form.get("reference") }),
      ...(manual ? { mode: "MANUAL", allocations: obligations.map(({ id }) => ({
        obligationId: id, amountMinor: Number(form.get(id)),
      })).filter(({ amountMinor }) => amountMinor > 0) } : { mode: "AUTO" }),
    };
    setResult(undefined);
    setConfirmation(undefined);
    setRecorded(undefined);
    setError("");
    setBusy(true);
    try {
      if (recipe) {
        const proposal = await apiClient<Proposal>(recipe.endpoint, { method: "POST", body: JSON.stringify(body) });
        setResult(proposal);
        if (canConfirm && proposal.previewId) {
          setConfirmation({ previewId: proposal.previewId, key: crypto.randomUUID(), amountMinor: proposal.allocatedMinor,
            date: String(body.paymentDate), method: recipe.methods.find(item => item.id === body.paymentMethodId)?.name ?? "",
            ...(needsReference && { reference: String(form.get("reference")).trim() }) });
        }
        return;
      }
      const response = await fetch("/demo/versements/apercu", {
        method: "POST", headers: { "Content-Type": "application/json", "x-ikbs-request": "1" },
        credentials: "omit", body: JSON.stringify(body),
      });
      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("L’aperçu est indisponible. Réessayez.");
      }
      if (!response.ok) {
        const failure = await response.json() as { message?: string };
        throw new Error(failure.message ?? "L’aperçu est indisponible.");
      }
      setResult(await response.json() as Proposal);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "L’aperçu est indisponible.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  const Container = operational ? "section" : "main";
  return (
    <Container aria-label="Aperçu de versement" className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Aperçu de versement</h1>
        <p>{operational ? (canConfirm ? null : "Aperçu sur les obligations du membre. La confirmation est indisponible.") : canConfirm ? "Recette fictive. Toute confirmation modifie uniquement les soldes de cette instance locale." :
          "Démonstration sur données fictives. L’aperçu ne réserve aucun solde."}</p>
        <p className="font-medium">{recipe?.member.name ?? "Membre Démonstration · MBR-DEMO-001"}</p>
      </header>
      <form onSubmit={submit} onChange={() => { setResult(undefined); setConfirmation(undefined); setError(""); }} className="space-y-6">
        <fieldset disabled={!safeToEdit} className="grid gap-4 rounded-xl border border-current/15 p-4 sm:grid-cols-2">
          <legend className="px-2 font-semibold">Versement envisagé</legend>
          <label className="space-y-1"><span>{operational ? "Montant en unités mineures · " + currency : "Montant en F CFA"}</span>
            <input className={field} type="number" name="amount" min="1" max={Number.MAX_SAFE_INTEGER} step="1" defaultValue={operational ? "" : "1800"} required />
          </label>
          <label className="space-y-1"><span>Date réelle envisagée</span>
            <input className={field} type="date" name="date" defaultValue={operational ? "" : "2026-12-21"} required />
          </label>
          <label className="space-y-1"><span>Moyen de paiement</span>
            <select className={field} name="method" value={method} onChange={event => setMethod(event.target.value)} required>
              {recipe ? recipe.methods.map(item => <option key={item.id} value={item.id}>{item.name}</option>) :
                <><option value="cash">Espèces</option><option value="transfer">Virement</option></>}
            </select>
          </label>
          <label className="space-y-1"><span>Répartition</span>
            <select className={field} value={manual ? "MANUAL" : "AUTO"} onChange={event => setManual(event.target.value === "MANUAL")}>
              <option value="AUTO">Automatique</option><option value="MANUAL">Manuelle</option>
            </select>
          </label>
          {needsReference && <label className="space-y-1"><span>Référence externe</span>
            <input className={field} name="reference" maxLength={120} required />
          </label>}
        </fieldset>
        <div className="overflow-x-auto rounded-xl border border-current/15">
          <table className="w-full text-left text-sm">
            <caption className="p-4 text-left font-semibold">Obligations existantes</caption>
            <thead><tr className="border-y border-current/15">
              <th scope="col" className="p-3">Obligation</th><th scope="col" className="p-3">Échéance</th>
              <th scope="col" className="p-3">Solde avant</th><th scope="col" className="p-3">Affectation</th>
              <th scope="col" className="p-3">Solde après</th>
            </tr></thead>
            <tbody>{obligations.map(item => {
              const allocation = result?.allocations.find(entry => entry.obligationId === item.id);
              return <tr key={item.id} className="border-b border-current/10 last:border-0">
                <th scope="row" className="p-3 font-medium">{item.label}</th>
                <td className="p-3">{item.dueDate}</td>
                <td className="whitespace-nowrap p-3">{format.format(allocation?.beforeMinor ?? item.balance)}
                  {item.financial && <span className="block text-xs">
                    Initial {format.format(item.financial.initialAmountMinor)} · Réglé {format.format(item.financial.paidAmountMinor)}
                    <br />{financialStatusLabels[item.financial.financialStatus]}
                  </span>}
                </td>
                <td className="p-3">
                  {manual && <input className={`${field} min-w-24`} aria-label={`Montant pour ${item.label}`}
                    name={item.id} type="number" min="0" step="1" max={item.balance} defaultValue="0" disabled={!safeToEdit} />}
                  {result && <span className="block whitespace-nowrap">{format.format(allocation?.amountMinor ?? 0)}</span>}
                  {!manual && !result && "—"}
                </td>
                <td className="whitespace-nowrap p-3">{result ? format.format(allocation?.afterMinor ?? item.balance) : "—"}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {recipe && recipe.methods.length === 0 && <p role="status">Aucun moyen de paiement actif.</p>}
        <Button type="submit" disabled={!safeToEdit || !method}>{busy ? "Calcul en cours…" : "Calculer l’aperçu"}</Button>
        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
        {result && <p role="status">Total affecté {format.format(result.allocatedMinor)} · Non affecté {format.format(result.unallocatedMinor)}</p>}
        {canConfirm && confirmation && <Button type="button" disabled={busy} onClick={() => setConfirming(true)}>
          {uncertain ? "Vérifier le même versement" : operational ? "Confirmer le versement" : "Confirmer le versement fictif"}
        </Button>}
        {pendingKey && <div className="space-y-2">
          <p>Un versement est en attente de vérification.</p>
          <Button type="button" variant="outline" disabled={busy} onClick={() => void recover()}>Rechercher le versement</Button>
        </div>}
        {recorded && <p role="status">{operational ? "Versement enregistré" : "Versement fictif enregistré"} · {format.format(recorded.amountMinor)}</p>}
        {refreshFailed && <div role="alert">
          <p>Les soldes n’ont pas pu être relus.</p>
          <Button type="button" variant="outline" onClick={() => void refreshBalances()}>Recharger les soldes</Button>
        </div>}
      </form>
      {canConfirm && confirming && confirmation && <ConfirmModal open manageFocus loading={busy}
        title={uncertain ? "Vérifier le versement" : operational ? "Enregistrer ce versement ?" : "Enregistrer ce versement fictif ?"}
        message={format.format(confirmation.amountMinor) + " · " + confirmation.date + " · " + confirmation.method +
          (confirmation.reference ? " · Référence " + confirmation.reference : "")}
        confirmLabel={uncertain ? "Vérifier" : "Confirmer"}
        onClose={() => setConfirming(false)} onConfirm={confirm} />}
    </Container>
  );
}
