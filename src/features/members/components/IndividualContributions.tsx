"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import { getCurrentCategory } from "@/lib/api/member-categories";
import { contributionFrequencies, financialStatusLabels, registryDetail, registryError, registryPage, registrySummary,
  type ContributionDetail, type ContributionRow, type RegistryPage, type RegistrySummary } from "@/lib/api/individual-contributions";

const button = "rounded-lg border border-ikbs-border px-3 py-2 disabled:opacity-50";
const input = "rounded-lg border border-ikbs-border bg-ikbs-card px-3 py-2";
const views = { obligations: "Cotisations obligatoires", priced: "Cotisations facultatives tarifées", free: "Cotisations à montant libre" };
type View = keyof typeof views;
const kindLabel = { OBLIGATION: "Obligation", FIXED_OFFER: "Proposition à tarif fixe", CATEGORY_OFFER: "Proposition par catégorie", FREE_AVAILABILITY: "Disponibilité à montant libre" };
const date = (value: string) => value.split("-").reverse().join("/");
const money = (minor: number, currency: string) => {
  const format = new Intl.NumberFormat("fr", { style: "currency", currency, currencyDisplay: "code" });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 0;
  const divisor = BigInt(10) ** BigInt(digits);
  const amount = BigInt(minor);
  const fraction = (amount % divisor).toString().padStart(digits, "0");
  return format.formatToParts(amount / divisor).map(part => part.type === "fraction" ? fraction : part.value).join("");
};

function Detail({ org, member, id, dismiss }: { org: string; member: string; id: string; dismiss: () => void }) {
  const [result, setResult] = useState<ContributionDetail | string>();
  useEffect(() => {
    const request = new AbortController();
    void registryDetail(org, member, id, request.signal).then(
      detail => { if (!request.signal.aborted) setResult(detail); },
      error => { if (!request.signal.aborted) setResult(registryError(error)); },
    );
    return () => request.abort();
  }, [org, member, id]);
  return <Modal open manageFocus title="Détail de l’obligation" onClose={dismiss}>
    {!result ? <p role="status">Chargement du détail…</p> : typeof result === "string" ? <p role="alert">{result}</p> :
      <dl className="grid gap-3 sm:grid-cols-2">
        {[
          ["Cotisation", result.label], ["Type", result.typeLabel], ["Nature", kindLabel[result.kind]],
          ["Périodicité", contributionFrequencies[result.frequency]],
          ["Période nominale", `${date(result.nominalPeriod.startDate)} – ${date(result.nominalPeriod.endDateExclusive)} (fin exclue)`],
          ["Période effective", `${date(result.effectivePeriod.startDate)} – ${date(result.effectivePeriod.endDateExclusive)} (fin exclue)`],
          ["Échéance", date(result.dueDate)], ["Fuseau de référence", result.timeZone],
          ["Montant historique", "amountMinor" in result ? money(result.amountMinor, result.currency) : "Montant libre"],
          ...(result.financial ? [
            ["Montant réglé", money(result.financial.paidAmountMinor, result.currency)],
            ["Solde restant", money(result.financial.remainingAmountMinor, result.currency)],
            ["État financier", financialStatusLabels[result.financial.financialStatus]],
          ] : []),
          ["Tarification", result.pricingMode === "BY_CATEGORY" ? "Par catégorie" : "Tarif fixe"],
          ...(result.historicalCategory ? [["Catégorie historique", result.historicalCategory.label]] : []),
          ["Date d’enregistrement", new Date(result.origin.materializedAt).toLocaleString("fr")],
        ].map(([label, value]) => <div key={label}><dt className="font-medium">{label}</dt><dd>{value}</dd></div>)}
      </dl>}
  </Modal>;
}

function SummaryCards({ summary, obligationsOnly }: { summary: RegistrySummary; obligationsOnly: boolean }) {
  const totals = summary.aggregatesByCurrency;
  return <div className={obligationsOnly ? "grid gap-3" : "grid gap-3 sm:grid-cols-3"}>
    <section className="rounded-lg border border-ikbs-border p-3">
      <h3 className="font-semibold">Obligations</h3>
      {totals.length ? totals.map(({ currency, mandatory }) => <p key={currency}>{mandatory.count} · {money(mandatory.amountMinor, currency)}
        {mandatory.paidAmountMinor !== undefined && <><br />Réglé {money(mandatory.paidAmountMinor, currency)}</>}
        {mandatory.remainingAmountMinor !== undefined && <><br />Reste {money(mandatory.remainingAmountMinor, currency)}</>}</p>) : <p>0 obligation</p>}
    </section>
    {!obligationsOnly && <><section className="rounded-lg border border-ikbs-border p-3">
      <h3 className="font-semibold">Propositions tarifées</h3>
      {totals.length ? totals.map(({ currency, optional }) => <p key={currency}>{optional.pricedCount} · {money(optional.proposedAmountMinor, currency)}</p>) : <p>0 proposition</p>}
    </section>
    <section className="rounded-lg border border-ikbs-border p-3">
      <h3 className="font-semibold">Disponibilités à montant libre</h3>
      {totals.length ? totals.map(({ currency, optional }) => <p key={currency}>{optional.freeCount} · {currency}</p>) : <p>0 disponibilité</p>}
    </section></>}
  </div>;
}

export default function IndividualContributions({ org, member, canReadCategory, obligationsOnly = false }: { org: string; member: string; canReadCategory: boolean; obligationsOnly?: boolean }) {
  const [filters, setFilters] = useState("");
  const [view, setView] = useState<View>("obligations");
  const [offer, setOffer] = useState<"FIXED_OFFER" | "CATEGORY_OFFER">("FIXED_OFFER");
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [detail, setDetail] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState<string>();
  const [options, setOptions] = useState<RegistrySummary["filterOptions"]>();
  const [summary, setSummary] = useState<{ key: string; value: RegistrySummary | string }>();
  const [page, setPage] = useState<{ key: string; value: RegistryPage | string }>();
  const cursor = cursors.at(-1);
  const summaryKey = JSON.stringify([filters, attempt]);
  const pageKey = JSON.stringify([summaryKey, view, offer, cursor]);
  const currentSummary = summary?.key === summaryKey ? summary.value : undefined;
  const currentPage = page?.key === pageKey ? page.value : undefined;

  useEffect(() => {
    const request = new AbortController();
    if (canReadCategory) void getCurrentCategory(org, member, request.signal).then(result => {
      if (!request.signal.aborted) setCategory(result.assignment?.categoryName);
    }).catch(() => undefined);
    return () => request.abort();
  }, [org, member, canReadCategory]);

  useEffect(() => {
    const request = new AbortController();
    void registrySummary(org, member, filters, request.signal).then(value => {
      if (request.signal.aborted) return;
      setSummary({ key: summaryKey, value });
      if (!filters) setOptions(value.filterOptions);
    }, error => {
      if (!request.signal.aborted) setSummary({ key: summaryKey, value: registryError(error) });
    });
    return () => request.abort();
  }, [org, member, filters, summaryKey]);

  useEffect(() => {
    const request = new AbortController();
    const query = new URLSearchParams(filters);
    if (cursor) query.set("cursor", cursor);
    if (view !== "obligations") query.set("kind", view === "free" ? "FREE_AVAILABILITY" : offer);
    void registryPage(org, member, view === "obligations" ? "obligations" : "optional", query.toString(), request.signal).then(
      value => { if (!request.signal.aborted) setPage({ key: pageKey, value }); },
      error => { if (!request.signal.aborted) setPage({ key: pageKey, value: registryError(error) }); },
    );
    return () => request.abort();
  }, [org, member, filters, cursor, offer, view, pageKey]);

  function resetPage() {
    setCursors([null]);
    setDetail(undefined);
  }

  return <section className="space-y-4 rounded-xl border border-ikbs-border bg-ikbs-card p-4">
    <h2 className="text-lg font-semibold">Cotisations du membre</h2>
    {typeof currentSummary === "object" && <div className="text-sm">
      <p>Début des cotisations {currentSummary.contributionStart ? date(currentSummary.contributionStart.date) +
        (currentSummary.contributionStart.timeZone ? "" : " · En attente de validation") : "Non renseigné"}</p>
      {canReadCategory && category && <p>Catégorie actuelle {category}</p>}
    </div>}
    <form className="grid gap-3 sm:grid-cols-3" onSubmit={event => {
      event.preventDefault();
      const next = new URLSearchParams();
      for (const [key, value] of new FormData(event.currentTarget)) if (typeof value === "string" && value) next.set(key, value);
      setFilters(next.toString());
      resetPage();
    }} onReset={() => { setFilters(""); resetPage(); }}>
      <label className="grid gap-1">Année<input className={input} name="year" type="number" min={1900} max={9998} /></label>
      <label className="grid gap-1">Type de cotisation<select className={input} name="typeId"><option value="">Tous les types</option>
        {(options?.types ?? []).map(value => <option key={value.id} value={value.id}>{value.label}</option>)}</select></label>
      <label className="grid gap-1">Configuration<select className={input} name="configurationId"><option value="">Toutes les configurations</option>
        {(options?.configurations ?? []).map(value => <option key={value.id} value={value.id}>{value.label}</option>)}</select></label>
      <label className="grid gap-1">Périodicité<select className={input} name="frequency"><option value="">Toutes les périodicités</option>
        {Object.entries(contributionFrequencies).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="grid gap-1">État<select className={input} name="businessState"><option value="">Tous les états</option><option value="ACTIVE">Actif</option></select></label>
      {[
        ["periodFrom", "Début de période à partir du"], ["periodToExclusive", "Début de période avant le"],
        ["dueFrom", "Échéance à partir du"], ["dueToExclusive", "Échéance avant le"],
      ].map(([name, label]) => <label key={name} className="grid gap-1">{label}<input className={input} type="date" name={name} /></label>)}
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <button className={button} type="submit">Appliquer les filtres</button>
        <button className={button} type="reset">Réinitialiser</button>
      </div>
    </form>
    {typeof currentSummary === "object" && <SummaryCards summary={currentSummary} obligationsOnly={obligationsOnly} />}
    {!obligationsOnly && <div role="group" aria-label="Nature des cotisations" className="flex flex-wrap gap-2">
      {Object.entries(views).map(([key, label]) => <button key={key} type="button" className={button + (view === key ? " font-semibold bg-ikbs-primary/10" : "")}
        aria-pressed={view === key} onClick={() => { setView(key as View); resetPage(); }}>{label}</button>)}
    </div>}
    {view === "priced" && <label className="flex flex-wrap items-center gap-2">Tarification
      <select className={input} value={offer} onChange={event => { setOffer(event.target.value as typeof offer); resetPage(); }}>
        <option value="FIXED_OFFER">Tarif fixe</option><option value="CATEGORY_OFFER">Par catégorie</option>
      </select>
    </label>}
    {(!currentSummary || !currentPage) && <p role="status">Chargement des cotisations…</p>}
    {[currentSummary, currentPage].find(value => typeof value === "string") && <div className="space-y-2">
      <p role="alert">{typeof currentSummary === "string" ? currentSummary : typeof currentPage === "string" ? currentPage : ""}</p>
      <button className={button} type="button" onClick={() => { resetPage(); setAttempt(value => value + 1); }}>Réessayer</button>
    </div>}
    {(obligationsOnly || typeof currentSummary === "object") && typeof currentPage === "object" && (currentPage.items.length > 0 ? <>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr>{["Cotisation", "Type", "Périodicité", "Période", "Montant initial", "Échéance", ...(view === "obligations" ? ["Réglé", "Reste à payer", "Statut financier"] : ["État"])].map(label =>
          <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
        <tbody>{currentPage.items.map((row: ContributionRow) => <tr key={row.id} className="border-t border-ikbs-border">
          <td className="p-2">{row.kind === "OBLIGATION" ? <button type="button" className="text-left font-medium underline" onClick={() => setDetail(row.id)}>{row.label}</button> : row.label}</td>
          <td className="p-2">{row.typeLabel}</td><td className="p-2">{contributionFrequencies[row.frequency]}</td>
          <td className="p-2">{date(row.effectivePeriod.startDate)} – {date(row.effectivePeriod.endDateExclusive)} (fin exclue)</td>
          <td className="p-2">{"amountMinor" in row ? money(row.amountMinor, row.currency) : "Montant libre · " + row.currency}</td>
          <td className="p-2">{date(row.dueDate)}</td>
          {view === "obligations" ? <>
            <td className="p-2">{row.financial ? money(row.financial.paidAmountMinor, row.currency) : "—"}</td>
            <td className="p-2">{row.financial ? money(row.financial.remainingAmountMinor, row.currency) : "—"}</td>
            <td className="p-2">{row.financial ? financialStatusLabels[row.financial.financialStatus] : "Solde indisponible"}</td>
          </> : <td className="p-2">Actif</td>}
        </tr>)}</tbody>
      </table></div>
      <nav aria-label="Pagination des cotisations" className="flex items-center gap-3">
        <button className={button} type="button" disabled={cursors.length === 1} onClick={() => setCursors(values => values.slice(0, -1))}>Précédent</button>
        <span>Page {cursors.length}</span>
        <button className={button} type="button" disabled={!currentPage.nextCursor} onClick={() => {
          const next = currentPage.nextCursor;
          if (next) setCursors(values => values.at(-1) === cursor ? [...values, next] : values);
        }}>Suivant</button>
      </nav>
    </> : <p>{typeof currentSummary === "object" && currentSummary.hasEntries ? "Aucun résultat pour les filtres et la nature sélectionnés."
      : obligationsOnly ? "Aucune obligation trouvée pour ce membre avec les filtres actuels." : "Aucune cotisation individuelle n’a encore été enregistrée pour ce membre."}</p>)}
    {detail && <Detail key={detail} org={org} member={member} id={detail} dismiss={() => setDetail(undefined)} />}
  </section>;
}
