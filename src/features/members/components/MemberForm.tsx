"use client";

import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { useRef, useState } from "react";
import FormModal from "@/components/ui/forms/FormModal";
import type { DynamicFormField, FormErrors, FormValues } from "@/components/ui/forms/DynamicForm";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { createMember, memberMutationError, updateMember, type DirectoryMember, type MemberDetail } from "@/lib/api/members";

const personalFields: DynamicFormField[] = [
  { type: "input", name: "firstName", label: "Prénom", required: true, autoComplete: "given-name" },
  { type: "input", name: "lastName", label: "Nom", required: true, autoComplete: "family-name" },
  { type: "input", inputType: "email", name: "email", label: "Email", required: true, autoComplete: "email" },
  { type: "input", inputType: "tel", name: "phone", label: "Téléphone", autoComplete: "tel-national",
    helperText: "Numéro sénégalais à 9 chiffres, sans indicatif." },
  { type: "textarea", name: "address", label: "Adresse", rows: 2, maxLength: 300 },
  { type: "radio", name: "gender", label: "Sexe", orientation: "horizontal", options: [
    { value: "", label: "Non renseigné" }, { value: "FEMALE", label: "Femme" }, { value: "MALE", label: "Homme" },
  ] },
];
const createFields: DynamicFormField[] = [
  ...personalFields,
  { type: "input", name: "joinedOn", label: "Date réelle d’adhésion", inputType: "date", required: true },
  { type: "input", name: "username", label: "Nom d’utilisateur", required: true,
    helperText: "Identifiant de la fiche. La création ne donne aucun accès à IKBS." },
  { type: "input", name: "code", label: "Code membre", disabled: true },
];

type FormProps = {
  organizationId: string;
  settingsHref?: string;
  onClose: () => void;
} & (
  | { member?: undefined; onSaved: (saved: DirectoryMember) => void }
  | { member: MemberDetail; onSaved: (saved: MemberDetail) => void }
);

export default function MemberForm(props: FormProps) {
  const { organizationId, member, settingsHref, onClose } = props;
  const personal = member?.personal;
  const [values, setValues] = useState<FormValues>({
    firstName: member?.firstName ?? "", lastName: member?.lastName ?? "",
    email: personal?.email ?? "", phone: personal?.phone ?? "", address: personal?.address ?? "",
    joinedOn: "", gender: personal?.gender ?? "", username: "", code: "Généré à l’enregistrement",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<{ message: string; calendar: boolean }>();
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const toast = useToast();

  async function save() {
    if (pending.current) return;
    const firstName = String(values.firstName).trim();
    const lastName = String(values.lastName).trim();
    const email = String(values.email).trim().toLowerCase();
    const phone = String(values.phone).trim();
    const address = String(values.address).trim();
    const gender = values.gender === "MALE" || values.gender === "FEMALE" ? values.gender : null;
    const username = String(values.username).trim().toLowerCase();
    const phoneChanged = phone !== (personal?.phone ?? "");
    const addressChanged = address !== (personal?.address ?? "");
    const problems: FormErrors = {};
    if (!firstName || firstName.length > 100) problems.firstName = "Saisissez un prénom de 1 à 100 caractères.";
    if (!lastName || lastName.length > 100) problems.lastName = "Saisissez un nom de 1 à 100 caractères.";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.email = "Saisissez une adresse email valide.";
    if (phoneChanged && phone && !/^(70|75|76|77|78)\d{7}$/.test(phone)) problems.phone = "Saisissez un numéro sénégalais valide à 9 chiffres.";
    if (addressChanged && address.length > 300) problems.address = "L’adresse est limitée à 300 caractères.";
    if (!member && !/^[a-z0-9._-]{3,50}$/.test(username)) {
      problems.username = "Utilisez 3 à 50 lettres, chiffres, points, tirets ou underscores.";
    }
    const joinedOn = String(values.joinedOn);
    if (!member && !joinedOn) problems.joinedOn = "Renseignez la date réelle d’adhésion.";
    setErrors(problems);
    setSubmitError(undefined);
    if (Object.keys(problems).length) return;

    pending.current = true;
    setSaving(true);
    try {
      if (props.member) {
        const saved = await updateMember(organizationId, props.member.id, {
          firstName, lastName, ...(email !== personal?.email && { email }),
          ...(phoneChanged && { phone: phone || null }),
          ...(addressChanged && { address: address || null }),
          ...(gender !== (personal?.gender ?? null) && { gender }),
        });
        toast.success("Fiche membre mise à jour.");
        props.onSaved(saved);
      } else {
        const saved = await createMember(organizationId, {
          firstName, lastName, email, username, joinedOn, ...(phone && { phone }),
          ...(address && { address }), ...(gender && { gender }),
        });
        toast.success("Membre ajouté.");
        props.onSaved(saved);
      }
    } catch (error) {
      setSubmitError({ message: memberMutationError(error), calendar: error instanceof ApiError && error.code === "ORGANIZATION_CALENDAR_UNAVAILABLE" });
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <FormModal open title={member ? "Modifier le membre" : "Ajouter un membre"}
    fields={member ? personalFields : createFields} values={values} errors={errors} columns={2}
    loading={saving} submitError={submitError && <>{submitError.message}{submitError.calendar && settingsHref && <> <Link className="underline" href={settingsHref}>Ouvrir les paramètres</Link></>}</>} onSubmit={save}
    onClose={() => { if (!pending.current) onClose(); }}
    onChange={(name, value) => {
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
      setSubmitError(undefined);
    }} />;
}
