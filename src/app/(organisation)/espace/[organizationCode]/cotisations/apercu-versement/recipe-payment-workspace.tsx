"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import { findWorkspace } from "@/lib/auth/workspaces";
import { apiClient } from "@/lib/api/client";
import PaymentPreviewDemo, { type RecipePreview } from "@/app/demo/versements/payment-preview-demo";

import PaymentHistoryPanel from "@/features/contribution-payments/PaymentHistoryPanel";

type Scenario = { id: string; name: string; scenario?: string };

function MemberPreview({ base, memberId, canConfirm, canReadHistory, onSubmissionLock }: {
  base: string; memberId: string; canConfirm: boolean; canReadHistory: boolean; onSubmissionLock: (locked: boolean) => void;
}) {
  const [data, setData] = useState<RecipePreview>();
  const [error, setError] = useState("");
  const [historyRevision, setHistoryRevision] = useState(0);
  const historyEndpoint = base + "/members/" + encodeURIComponent(memberId) + "/contributions/payments";
  const endpoint = historyEndpoint + "/preview";
  async function reload(signal?: AbortSignal) {
    setHistoryRevision(value => value + 1);
    const current = await apiClient<Omit<RecipePreview, "endpoint">>(endpoint, { signal });
    if (!signal?.aborted) setData({ ...current, endpoint });
  }
  useEffect(() => {
    const controller = new AbortController();
    void apiClient<Omit<RecipePreview, "endpoint">>(endpoint, { signal: controller.signal }).then(
      value => { if (!controller.signal.aborted) setData({ ...value, endpoint }); },
      failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Aperçu indisponible."); },
    );
    return () => controller.abort();
  }, [endpoint]);
  if (data) return <>
    <PaymentPreviewDemo recipe={data} canConfirm={canConfirm} reload={reload} onSubmissionLock={onSubmissionLock} />
    {canReadHistory && <PaymentHistoryPanel key={historyRevision} endpoint={historyEndpoint} recipe />}
  </>;
  if (error) return <p role="alert">{error}</p>;
  return <p role="status">Chargement du membre et des obligations fictives…</p>;
}

function Preview({ organizationId, canConfirm, canReadHistory }: { organizationId: string; canConfirm: boolean; canReadHistory: boolean }) {
  const [members, setMembers] = useState<Scenario[]>();
  const [selected, setSelected] = useState<string>();
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const base = "/organizations/" + encodeURIComponent(organizationId);
  useEffect(() => {
    const controller = new AbortController();
    void apiClient<{ items: Scenario[] }>(base + "/recipe/payment-member", { signal: controller.signal }).then(
      value => { if (!controller.signal.aborted) setMembers(value.items); },
      failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Membres indisponibles."); },
    );
    return () => controller.abort();
  }, [base]);
  const id = selected ?? members?.[0]?.id;
  if (error) return <p role="alert">{error}</p>;
  if (!members || !id) return <p role="status">Chargement des scénarios fictifs…</p>;
  return <>
    <label className="mx-auto block max-w-4xl px-4 pt-4">Jeu de recette
      <select value={id} disabled={locked} onChange={event => setSelected(event.target.value)} className="ml-3 rounded-lg border border-ikbs-border bg-background p-2">
        {members.map(item => <option key={item.id} value={item.id}>{item.name}{item.scenario && " · " + item.scenario}</option>)}
      </select>
    </label>
    <MemberPreview key={id} base={base} memberId={id} canConfirm={canConfirm} canReadHistory={canReadHistory} onSubmissionLock={setLocked} />
  </>;
}

export default function RecipePaymentWorkspace({ code }: { code: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace?.permissions.includes("contributions.payments.preview")) return <WorkspaceUnavailable kind="local" />;
  const canConfirm = workspace.permissions.includes("contributions.payments.create");
  const canReadHistory = workspace.permissions.includes("contributions.payments.read");
  return <Preview key={profile.user.id + ":" + workspace.id + ":" + canConfirm + ":" + canReadHistory} organizationId={workspace.id} canConfirm={canConfirm} canReadHistory={canReadHistory} />;
}
