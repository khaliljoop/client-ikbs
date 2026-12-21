"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/auth/SessionProvider";
import { WorkspaceUnavailable } from "@/components/auth/WorkspaceAccess";
import { findWorkspace } from "@/lib/auth/workspaces";
import { apiClient } from "@/lib/api/client";
import PaymentPreviewDemo, { type RecipePreview } from "@/app/demo/versements/payment-preview-demo";

function Preview({ organizationId }: { organizationId: string }) {
  const [result, setResult] = useState<{ recipe?: RecipePreview; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const base = "/organizations/" + encodeURIComponent(organizationId);
    async function load() {
      try {
        const member = await apiClient<{ id: string }>(base + "/recipe/payment-member", { signal: controller.signal });
        const endpoint = base + "/members/" + encodeURIComponent(member.id) + "/contributions/payments/preview";
        const data = await apiClient<Omit<RecipePreview, "endpoint">>(endpoint, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ recipe: { ...data, endpoint } });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ error: error instanceof Error ? error.message : "L’aperçu est indisponible." });
      }
    }
    void load();
    return () => controller.abort();
  }, [organizationId]);
  if (result?.recipe) return <PaymentPreviewDemo recipe={result.recipe} />;
  if (result?.error) return <p role="alert">{result.error}</p>;
  return <p role="status">Chargement du membre et des obligations fictives…</p>;
}

export default function RecipePaymentWorkspace({ code }: { code: string }) {
  const { profile } = useSession();
  const workspace = findWorkspace(profile, code);
  if (!workspace?.permissions.includes("contributions.payments.preview")) return <WorkspaceUnavailable kind="local" />;
  return <Preview key={profile.user.id + ":" + workspace.id} organizationId={workspace.id} />;
}
