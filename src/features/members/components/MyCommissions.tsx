"use client";

import { useEffect, useState } from "react";
import { readMyCommissions } from "@/lib/api/members";

export default function MyCommissions({ organizationId }: { organizationId: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof readMyCommissions>> | "error">();
  useEffect(() => {
    const request = new AbortController();
    void readMyCommissions(organizationId, request.signal).then(
      result => { if (!request.signal.aborted) setData(result); },
      () => { if (!request.signal.aborted) setData("error"); },
    );
    return () => request.abort();
  }, [organizationId]);
  return <section className="space-y-3 rounded-2xl border border-ikbs-border bg-ikbs-card p-5">
    <h2 className="text-lg font-semibold">Mes commissions et fonctions</h2>
    {data === "error" ? <p role="alert">Impossible de consulter vos commissions.</p> :
      data === undefined ? <p role="status">Chargement des commissions…</p> :
        data.items.length === 0 ? <p>Aucune commission de rattachement.</p> :
          <ul className="space-y-2">{data.items.map(item => <li key={item.id}>
            <p className="font-medium">{item.name}</p>
            {item.functions.length === 0 ? <p>Aucune fonction effective.</p> :
              <ul>{item.functions.map(role => <li key={role.id}>{role.name}</li>)}</ul>}
          </li>)}</ul>}
  </section>;
}
