"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/modal/Modal";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { assignCategory, getCurrentCategory, getMemberCategory, removeCategory } from "@/lib/api/member-categories";
import { getMember } from "@/lib/api/members";
import type { CurrentCategory, MemberCategory } from "@/types/member-categories";
import type { MemberDetail as MemberRecord } from "@/lib/api/members";
import CategoryPicker from "./CategoryPicker";
import MemberCategoryAssignmentHistory from "./MemberCategoryAssignmentHistory";
import { calendarUnavailable, categoryError, mustReloadAssignment } from "./presentation";

type Action = "assign" | "remove";
type Props = { org: string; member: MemberRecord; canAssign: boolean; settingsHref?: string };
type Problem = { message: string; calendar?: boolean };

function ProblemMessage({ problem, settingsHref }: { problem: Problem; settingsHref?: string }) {
  return <div className="space-y-2">
    <p role="alert">{problem.message}</p>
    {problem.calendar && settingsHref && <Link className="text-ikbs-primary underline" href={settingsHref}>Paramètres de l’organisation</Link>}
  </div>;
}

function AssignmentDialog({ org, member, initial, action, settingsHref, onClose, onSaved }: Omit<Props, "canAssign"> & {
  initial: CurrentCategory; action: Action; onClose: () => void; onSaved: (message: string) => void;
}) {
  const [current, setCurrent] = useState(initial);
  const [status, setStatus] = useState(member.status);
  const [selected, setSelected] = useState<MemberCategory>();
  const [problem, setProblem] = useState<Problem>();
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const scope = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    scope.current = controller;
    return () => controller.abort();
  }, []);

  const remove = action === "remove";
  const assignment = current.assignment;
  const canSubmit = status !== "ARCHIVED" && (remove ? !!assignment :
    status === "ACTIVE" && selected?.status === "ACTIVE" && selected.id !== assignment?.categoryId);
  const title = remove ? "Retirer la catégorie" : assignment ? "Remplacer la catégorie" : "Affecter une catégorie";

  async function run(reload: boolean) {
    const signal = scope.current?.signal;
    if (!signal || pending.current || (!reload && (stale || !canSubmit))) return;
    pending.current = true;
    setBusy(true);
    setProblem(undefined);
    try {
      if (reload) {
        const [fresh, freshMember, freshChoice] = await Promise.all([
          getCurrentCategory(org, member.id, signal), getMember(org, member.id, signal),
          selected ? getMemberCategory(org, selected.id, signal) : undefined,
        ]);
        if (!signal.aborted) {
          setCurrent(fresh);
          setStatus(freshMember.status);
          setSelected(freshChoice);
          setStale(false);
        }
      } else {
        if (remove) await removeCategory(org, member.id, current.version, signal);
        else if (selected) await assignCategory(org, member.id, selected.id, current.version, signal);
        if (!signal.aborted) onSaved(remove ? "Catégorie retirée avec succès." :
          assignment ? "Catégorie remplacée avec succès." : "Catégorie affectée avec succès.");
      }
    } catch (error) {
      if (signal.aborted) return;
      setProblem({ message: categoryError(error), calendar: calendarUnavailable(error) });
      if (mustReloadAssignment(error)) setStale(true);
    } finally {
      pending.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }

  return <Modal open manageFocus title={title} size="lg" closeOnOverlayClick={false}
    onClose={() => { if (!pending.current) onClose(); }}>
    <div className="space-y-4">
      <p>Catégorie actuelle · {assignment ? assignment.categoryCode + " · " + assignment.categoryName : "Aucune"}</p>
      <p className="text-sm text-ikbs-muted">{remove
        ? "Le membre conserve sa fiche et l’historique de ses affectations."
        : "La date d’effet suit le calendrier de l’organisation. L’historique est conservé."}</p>
      {!remove && status === "ACTIVE" && <CategoryPicker org={org} currentId={assignment?.categoryId} selected={selected}
        onSelect={setSelected} disabled={busy} />}
      {!remove && selected && <p className="break-words font-medium">Nouvelle catégorie · {selected.code} · {selected.name}
        {selected.status === "ARCHIVED" && " (archivée, choisissez une autre catégorie)"}</p>}
      {status !== "ACTIVE" && (!remove || status === "ARCHIVED") && <p role="status">Le statut actuel du membre empêche cette action.</p>}
      {remove && !assignment && <p role="status">Aucune catégorie affectée.</p>}
      {problem && <ProblemMessage problem={problem} settingsHref={settingsHref} />}
      {stale && <Button variant="outline" disabled={busy} onClick={() => void run(true)}>Relire la catégorie actuelle</Button>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={busy} onClick={onClose}>Annuler</Button>
        <Button disabled={!canSubmit || busy || stale} onClick={() => void run(false)}>
          {busy ? "Traitement…" : remove ? "Confirmer le retrait" : assignment ? "Confirmer le remplacement" : "Confirmer l’affectation"}
        </Button>
      </div>
    </div>
  </Modal>;
}

export default function MemberCategoryAssignmentPanel({ org, member, canAssign, settingsHref }: Props) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; current?: CurrentCategory; error?: string }>();
  const [action, setAction] = useState<Action>();
  const [saved, setSaved] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const request = new AbortController();
    void getCurrentCategory(org, member.id, request.signal).then(
      current => { if (!request.signal.aborted) { setResult({ revision, current }); setSaved(false); } },
      error => { if (!request.signal.aborted) setResult({ revision, error: categoryError(error) }); },
    );
    return () => request.abort();
  }, [org, member.id, revision]);

  const current = result?.revision === revision ? result : undefined;
  const assignment = current?.current?.assignment;
  const canMutate = canAssign && member.status !== "ARCHIVED";
  function afterMutation(message: string) {
    setAction(undefined);
    setSaved(true);
    setRevision(value => value + 1);
    showToast({ type: "success", message, duration: 7000 });
  }

  return <section className="min-w-0 space-y-4 rounded-2xl border border-ikbs-border bg-ikbs-card p-5 sm:p-6">
    <h2 className="text-lg font-semibold">Catégorie du membre</h2>
    {!canMutate && <p className="text-sm text-ikbs-muted">Mode lecture seule.</p>}
    {!current && <p role="status">Chargement de l’affectation…</p>}
    {current?.error && <>
      <p role="alert">{saved && "La modification a été enregistrée. Actualisation impossible. "}{current.error}</p>
      <Button variant="outline" onClick={() => setRevision(value => value + 1)}>Relancer la lecture</Button>
    </>}
    {current?.current && <>
      <div>
        <p className="break-words font-medium">{assignment ? assignment.categoryCode + " · " + assignment.categoryName : "Aucune catégorie affectée"}</p>
        {assignment && <p className="text-sm text-ikbs-muted">Depuis le {assignment.validFrom}</p>}
      </div>
      {canMutate && <div className="flex flex-wrap gap-2">
        {member.status === "ACTIVE" && <Button variant="outline" onClick={() => setAction("assign")}>
          {assignment ? "Remplacer la catégorie" : "Affecter une catégorie"}
        </Button>}
        {assignment && <Button variant="outline" onClick={() => setAction("remove")}>Retirer la catégorie</Button>}
      </div>}
      {action && canMutate && <AssignmentDialog org={org} member={member} initial={current.current} action={action}
        settingsHref={settingsHref} onClose={() => { setAction(undefined); setRevision(value => value + 1); }} onSaved={afterMutation} />}
    </>}
    <MemberCategoryAssignmentHistory org={org} member={member.id} current={current?.current} revision={revision} />
  </section>;
}
