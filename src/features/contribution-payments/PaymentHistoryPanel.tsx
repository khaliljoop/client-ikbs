"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";

type PaymentHistory = {
  currencyCode: string; total: number; page: number; limit: number;
  totals: { expectedMinor: number; paidMinor: number; remainingMinor: number };
  items: { id: string; paymentDate: string; amountMinor: number; methodName: string;
    allocations: { obligationId: string; allocatedMinor: number }[] }[];
};

export default function PaymentHistoryPanel({ endpoint, recipe = false }: { endpoint: string; recipe?: boolean }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ key: string; data?: PaymentHistory; failed?: true }>();
  const [retry, setRetry] = useState(0);
  const key = [endpoint, page, retry].join(":");
  useEffect(() => {
    const controller = new AbortController();
    void apiClient<PaymentHistory>(endpoint + "?" + new URLSearchParams({ page: String(page), limit: "10" }),
      { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setResult({ key, data }); },
      () => { if (!controller.signal.aborted) setResult({ key, failed: true }); },
    );
    return () => controller.abort();
  }, [endpoint, key, page]);
  const data = result?.key === key ? result.data : undefined;
  const currency = data ? new Intl.NumberFormat("fr", { style: "currency", currency: data.currencyCode }) : undefined;
  const format = (minor: number) => currency?.format(minor / 10 ** (currency.resolvedOptions().maximumFractionDigits ?? 0));
  return <section className="mx-auto my-6 max-w-4xl space-y-4 px-4" aria-label={recipe ? "Historique des versements de recette" : "Historique des versements"}>
    <h2 className="text-lg font-semibold">{recipe ? "Historique des versements de recette" : "Historique des versements"}</h2>
    {result?.key === key && result.failed
      ? <p role="alert">Historique indisponible. <button type="button" className="underline" onClick={() => setRetry(value => value + 1)}>Réessayer</button></p>
      : !data ? <p role="status">Chargement de l’historique…</p> : <>
        <dl className="grid gap-3 rounded-lg border border-ikbs-border p-3 sm:grid-cols-3">
          <div><dt>Montant attendu</dt><dd>{format(data.totals.expectedMinor)}</dd></div>
          <div><dt>Montant versé</dt><dd>{format(data.totals.paidMinor)}</dd></div>
          <div><dt>Reste à payer</dt><dd>{format(data.totals.remainingMinor)}</dd></div>
        </dl>
        {data.total === 0 ? <p>Aucun versement confirmé.</p> : <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Versements confirmés</caption>
            <thead><tr>{["Date", "Moyen", "Montant", "Affectations"].map(label =>
              <th scope="col" key={label} className="p-2">{label}</th>)}</tr></thead>
            <tbody>{data.items.map(item => <tr key={item.id} className="border-t border-ikbs-border">
              <td className="p-2"><time dateTime={item.paymentDate}>{item.paymentDate}</time></td>
              <td className="p-2">{item.methodName}</td>
              <td className="p-2">{format(item.amountMinor)}</td>
              <td className="p-2">{item.allocations.map(row => format(row.allocatedMinor)).join(" · ")}</td>
            </tr>)}</tbody>
          </table>
        </div>}
        {data.total > data.limit && <nav aria-label="Pages de l’historique" className="flex items-center gap-4">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédente</button>
          <span>Page {page} sur {Math.ceil(data.total / data.limit)}</span>
          <button type="button" disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)}>Suivante</button>
        </nav>}
      </>}
  </section>;
}
