"use client";

import { useState, type FormEvent } from "react";
import { apiClient } from "@/lib/api/client";
import Button from "@/components/ui/Button";

const demoObligations = [
  { id: "30000000-0000-4000-8000-000000000001", label: "Cotisation novembre", dueDate: "30/11/2026", balance: 1500 },
  { id: "30000000-0000-4000-8000-000000000002", label: "Cotisation décembre", dueDate: "31/12/2026", balance: 1000 },
];
const format = new Intl.NumberFormat("fr", { style: "currency", currency: "XOF" });
const field = "w-full rounded-lg border border-current/20 bg-transparent px-3 py-2";
type Proposal = {
  allocatedMinor: number;
  unallocatedMinor: number;
  allocations: { obligationId: string; amountMinor: number; beforeMinor: number; afterMinor: number }[];
};

export type RecipePreview = {
  endpoint: string;
  member: { id: string; name: string };
  obligations: { id: string; label: string; dueDate: string; balanceMinor: number }[];
  methods: { id: string; name: string; referenceRequired: boolean }[];
};

export default function PaymentPreviewDemo({ recipe }: { recipe?: RecipePreview }) {
  const obligations = recipe ? recipe.obligations.map(item => ({ ...item, balance: item.balanceMinor })) : demoObligations;
  const [method, setMethod] = useState(recipe?.methods[0]?.id ?? "cash");
  const needsReference = recipe?.methods.some(item => item.id === method && item.referenceRequired);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Proposal>();
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const body = {
      currencyCode: "XOF", amountMinor: Number(form.get("amount")), paymentDate: form.get("date"),
      paymentMethodId: form.get("method"),
      ...(needsReference && { reference: form.get("reference") }),
      ...(manual ? { mode: "MANUAL", allocations: obligations.map(({ id }) => ({
        obligationId: id, amountMinor: Number(form.get(id)),
      })).filter(({ amountMinor }) => amountMinor > 0) } : { mode: "AUTO" }),
    };
    setResult(undefined);
    setError("");
    setBusy(true);
    try {
      if (recipe) {
        setResult(await apiClient<Proposal>(recipe.endpoint, { method: "POST", body: JSON.stringify(body) }));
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
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Aperçu de versement</h1>
        <p>Démonstration sur données fictives. Aucun solde n’est réservé et aucun versement n’est enregistré.</p>
        <p className="font-medium">{recipe?.member.name ?? "Membre Démonstration · MBR-DEMO-001"}</p>
      </header>
      <form onSubmit={submit} onChange={() => { setResult(undefined); setError(""); }} className="space-y-6">
        <fieldset disabled={busy} className="grid gap-4 rounded-xl border border-current/15 p-4 sm:grid-cols-2">
          <legend className="px-2 font-semibold">Versement envisagé</legend>
          <label className="space-y-1"><span>Montant en F CFA</span>
            <input className={field} type="number" name="amount" min="1" max={Number.MAX_SAFE_INTEGER} step="1" defaultValue="1800" required />
          </label>
          <label className="space-y-1"><span>Date réelle envisagée</span>
            <input className={field} type="date" name="date" defaultValue="2026-12-21" required />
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
                <td className="whitespace-nowrap p-3">{format.format(allocation?.beforeMinor ?? item.balance)}</td>
                <td className="p-3">
                  {manual && <input className={`${field} min-w-24`} aria-label={`Montant pour ${item.label}`}
                    name={item.id} type="number" min="0" step="1" max={item.balance} defaultValue="0" disabled={busy} />}
                  {result && <span className="block whitespace-nowrap">{format.format(allocation?.amountMinor ?? 0)}</span>}
                  {!manual && !result && "—"}
                </td>
                <td className="whitespace-nowrap p-3">{result ? format.format(allocation?.afterMinor ?? item.balance) : "—"}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {recipe && recipe.methods.length === 0 && <p role="status">Aucun moyen de paiement actif.</p>}
        <Button type="submit" disabled={busy || !method}>{busy ? "Calcul en cours…" : "Calculer l’aperçu"}</Button>
        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
        {result && <p role="status">Total affecté {format.format(result.allocatedMinor)} · Non affecté {format.format(result.unallocatedMinor)}</p>}
      </form>
    </main>
  );
}
