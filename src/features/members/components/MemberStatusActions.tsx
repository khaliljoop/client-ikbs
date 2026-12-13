"use client";

import { useRef, useState } from "react";
import Modal from "@/components/ui/modal/Modal";
import ConfirmModal from "@/components/ui/modal/ConfirmModal";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { ApiError } from "@/lib/api/client";
import { changeMemberStatus, memberMutationError, type DirectoryMember,
  type NextMemberStatus } from "@/lib/api/members";

export default function MemberStatusActions({ organizationId, member, onSaved, onRefresh }: {
  organizationId: string;
  member: DirectoryMember;
  onSaved: ()  => void;
  onRefresh: () => void;
}) {
  const [confirm, setConfirm] = useState<"INACTIVE" | "ARCHIVED">();
  const [suspending, setSuspending] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const toast = useToast();
  if (member.status === "ARCHIVED") return null;

  async function save(status: NextMemberStatus, note?: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await changeMemberStatus(organizationId, member, status, note);
      setSuspending(false);
      setReason("");
      setConfirm(undefined);
      toast.success(status === "ARCHIVED" ? "Fiche archivée." :
        status === "INACTIVE" ? "Fiche désactivée." : status === "SUSPENDED" ? "Membre suspendu." : "Fiche active.");
      onSaved();
    } catch (error) {
      setConfirm(undefined);
      if (error instanceof ApiError && error.status === 409) {
        toast.error("Le statut a changé ou cette transition est indisponible. La fiche a été actualisée.");
        onRefresh();
      } else {
        toast.error(memberMutationError(error));
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const button = "rounded-lg border border-ikbs-border px-3 py-1.5 text-sm font-medium hover:bg-ikbs-primary/5 disabled:opacity-50";
  const archive = confirm === "ARCHIVED";
  return <div className="flex flex-wrap gap-2">
    {member.status === "ACTIVE"
      ? <button type="button" className={button} disabled={busy} onClick={() => setConfirm("INACTIVE")}>Désactiver</button>
      : <button type="button" className={button} disabled={busy} onClick={() => void save("ACTIVE")}>
          Réactiver
        </button>}
    {member.status === "ACTIVE" && <button type="button" className={button} disabled={busy}
      onClick={() => { setReason(""); setSuspending(true); }}>Suspendre</button>}
    <button type="button" className={button} disabled={busy} onClick={() => setConfirm("ARCHIVED")}>Archiver</button>
    {suspending && <Modal open title="Suspendre le membre" onClose={() => { if (!busy) setSuspending(false); }}>
      <form className="space-y-4" onSubmit={event => {
        event.preventDefault();
        if (reason.trim()) void save("SUSPENDED", reason.trim());
      }}>
        <p className="text-sm text-ikbs-muted">Les participations seront sans effet pendant la suspension.</p>
        <label className="grid gap-1 text-sm font-medium">Motif <span aria-hidden="true">*</span>
          <textarea required maxLength={300} value={reason} disabled={busy} onChange={event => setReason(event.target.value)}
            className="rounded-lg border border-ikbs-border bg-ikbs-card p-2" />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className={button} disabled={busy} onClick={() => setSuspending(false)}>Annuler</button>
          <button type="submit" className={button} disabled={busy || !reason.trim()}>Confirmer la suspension</button>
        </div>
      </form>
    </Modal>}
    {confirm && <ConfirmModal open danger loading={busy}
      title={archive ? "Archiver la fiche" : "Désactiver la fiche"}
      message={archive
        ? "La fiche sera conservée dans les archives. Elle ne pourra plus être modifiée ni réactivée."
        : "La fiche restera dans le registre et pourra être réactivée. Les accès au compte sont conservés."}
      confirmLabel={archive ? "Confirmer l’archivage" : "Confirmer la désactivation"}
      onClose={() => setConfirm(undefined)} onConfirm={() => save(confirm)} />}
  </div>;
}
