"use client";

import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { useEffect, useRef, useState } from "react";
import FormModal from "@/components/ui/forms/FormModal";
import type { DynamicFormField, FormErrors, FormValues } from "@/components/ui/forms/DynamicForm";
import { useToast } from "@/components/ui/toast/ToastProvider";
import { createMember, memberCreationDefaults, memberMutationError, updateMember, type DirectoryMember, type MemberDetail } from "@/lib/api/members";

const personalFields: DynamicFormField[] = [
  { type: "input", name: "firstName", label: "Prénom", required: true, autoComplete: "given-name" },
  { type: "input", name: "lastName", label: "Nom", required: true, autoComplete: "family-name" },
  { type: "input", inputType: "email", name: "email", label: "Email", autoComplete: "email" },
  { type: "input", inputType: "tel", name: "phone", label: "Téléphone", autoComplete: "tel-national",
    helperText: "Numéro sénégalais à 9 chiffres, sans indicatif." },
  { type: "textarea", name: "address", label: "Adresse", rows: 2, maxLength: 300 },
  { type: "radio", name: "gender", label: "Sexe", orientation: "horizontal", options: [
    { value: "", label: "Non renseigné" }, { value: "FEMALE", label: "Femme" }, { value: "MALE", label: "Homme" },
  ] },
];
const createFields: DynamicFormField[] = [
  ...personalFields.filter(field => field.name !== "gender"),
  { type: "input", name: "contributionStartDate", label: "Date effective de début des cotisations", inputType: "date", required: true },
  { type: "input", name: "joinedOn", label: "Date réelle d’adhésion", inputType: "date" },
  { type: "input", name: "username", label: "Nom d’utilisateur", disabled: true,
    helperText: "Identifiant réservé automatiquement à l’enregistrement. L’accès nécessite ensuite une invitation." },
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
    contributionStartDate: "", joinedOn: "", gender: personal?.gender ?? "", username: "Généré à l’enregistrement", code: "Généré à l’enregistrement",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<{ message: string; calendar: boolean }>();
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const toast = useToast();
  const dateEdited = useRef(false);

  useEffect(() => {
    if (member) return;
    const controller = new AbortController();
    void memberCreationDefaults(organizationId, controller.signal).then(defaults => {
      if (controller.signal.aborted) return;
      if (defaults.contributionStartDate && !dateEdited.current) {
        setValues(current => ({ ...current, contributionStartDate: defaults.contributionStartDate! }));
      }
      if (!defaults.timeZone) {
        setSubmitError({ message: "Sans fuseau configuré, la date saisie reste en attente de validation calendaire.", calendar: true });
      }
    }).catch(error => {
      if (!controller.signal.aborted) setSubmitError({ message: memberMutationError(error), calendar: false });
    });
    return () => controller.abort();
  }, [member, organizationId]);

  async function save() {
    if (pending.current) return;
    const firstName = String(values.firstName).trim();
    const lastName = String(values.lastName).trim();
    const email = String(values.email).trim().toLowerCase();
    const phone = String(values.phone).trim();
    const address = String(values.address).trim();
    const gender = values.gender === "MALE" || values.gender === "FEMALE" ? values.gender : null;
    const phoneChanged = phone !== (personal?.phone ?? "");
    const addressChanged = address !== (personal?.address ?? "");
    const problems: FormErrors = {};
    if (!firstName || firstName.length > 100) problems.firstName = "Saisissez un prénom de 1 à 100 caractères.";
    if (!lastName || lastName.length > 100) problems.lastName = "Saisissez un nom de 1 à 100 caractères.";
    if (member && personal?.email && !email) problems.email = "Conservez l’adresse existante ou saisissez une nouvelle adresse.";
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) problems.email = "Saisissez une adresse email valide.";
    if (phoneChanged && phone && !/^(70|75|76|77|78)\d{7}$/.test(phone)) problems.phone = "Saisissez un numéro sénégalais valide à 9 chiffres.";
    if (addressChanged && address.length > 300) problems.address = "L’adresse est limitée à 300 caractères.";
    const joinedOn = String(values.joinedOn);
    const contributionStartDate = String(values.contributionStartDate);
    if (!member && !contributionStartDate) problems.contributionStartDate = "Renseignez la date de début des cotisations.";
    setErrors(problems);
    setSubmitError(undefined);
    if (Object.keys(problems).length) return;

    pending.current = true;
    setSaving(true);
    try {
      if (props.member) {
        const saved = await updateMember(organizationId, props.member.id, {
          firstName, lastName, ...(email && email !== personal?.email && { email }),
          ...(phoneChanged && { phone: phone || null }),
          ...(addressChanged && { address: address || null }),
          ...(gender !== (personal?.gender ?? null) && { gender }),
        });
        toast.success("Fiche membre mise à jour.");
        props.onSaved(saved);
      } else {
        const saved = await createMember(organizationId, {
          firstName, lastName, contributionStartDate, ...(email && { email }), ...(joinedOn && { joinedOn }), ...(phone && { phone }),
          ...(address && { address }), ...(gender && { gender }),
        });
        toast.success("Membre ajouté. Nom d’utilisateur : " + saved.username);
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
      if (name === "contributionStartDate") dateEdited.current = true;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
      setSubmitError(undefined);
    }} />;
}
