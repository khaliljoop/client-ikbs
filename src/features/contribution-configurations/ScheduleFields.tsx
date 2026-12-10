"use client";

import type { DeadlineRule, DraftRules, Frequency } from "@/types/contribution-configurations";
import { fieldClass, frequencies, maxCivil, minCivil, monthLimit, supportsCalendarDay } from "./presentation";

const weekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
type Schedule = Pick<DraftRules, "required" | "frequency" | "startDate" | "endDate" | "paymentDeadlineRule">;

export default function ScheduleFields({ values, onChange, disabled, frequencyLocked = false, deadlineInvalid = false }: {
  values: Schedule; onChange: (value: Partial<Schedule>) => void; disabled: boolean; frequencyLocked?: boolean; deadlineInvalid?: boolean;
}) {
  const { required, frequency, startDate, endDate, paymentDeadlineRule: rule } = values;
  const span = monthLimit(frequency);
  function selectDeadline(kind: string) {
    const value: DeadlineRule | null = kind === "PERIOD_END" ? { kind } : kind === "DAYS_AFTER_EFFECTIVE_START" ? { kind, days: 0 } :
      kind === "CALENDAR_DAY" ? { kind, day: 1, ...(span && { monthInPeriod: 1 }) } : null;
    onChange({ paymentDeadlineRule: value });
  }
  return <fieldset disabled={disabled} className="min-w-0 space-y-4">
    <legend className="text-lg font-semibold">Périodicité et calendrier</legend>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Périodicité<select disabled={frequencyLocked} className={fieldClass} value={frequency ?? ""}
        onChange={event => onChange({ frequency: (event.target.value || null) as Frequency | null })}>
        <option value="">À définir</option>
        {Object.entries(frequencies).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Caractère<select className={fieldClass} value={required === null ? "" : String(required)}
        onChange={event => onChange({ required: event.target.value === "" ? null : event.target.value === "true" })}>
        <option value="">À définir</option><option value="true">Obligatoire</option><option value="false">Facultative</option>
      </select></label>
      <label className="grid gap-1 text-sm">Date de début<input className={fieldClass} type="date" min={minCivil} max={maxCivil} value={startDate ?? ""}
        onChange={event => onChange({ startDate: event.target.value || null })} /></label>
      <label className="grid gap-1 text-sm">Date de fin inclusive (facultative)<input className={fieldClass} type="date"
        min={startDate || minCivil} max={maxCivil} value={endDate ?? ""} onChange={event => onChange({ endDate: event.target.value || null })} /></label>
    </div>
    <p className="text-sm text-ikbs-muted">Les périodes civiles suivent le calendrier standard. La semaine commence le lundi. Une cotisation ponctuelle a une seule occurrence. Une première ou dernière période partielle reste au montant intégral, sans prorata ni rattrapage des périodes antérieures au début.</p>
    <label className="grid gap-1 text-sm">Règle de date limite<select id="configuration-deadline-rule" aria-invalid={deadlineInvalid || undefined} className={fieldClass} value={rule?.kind ?? ""} onChange={event => selectDeadline(event.target.value)}>
      <option value="">À définir</option><option value="DAYS_AFTER_EFFECTIVE_START">Jours après le début effectif</option>
      <option value="PERIOD_END">Dernier jour de la période effective</option>
      {(supportsCalendarDay(frequency) || rule?.kind === "CALENDAR_DAY") &&
        <option value="CALENDAR_DAY" disabled={!supportsCalendarDay(frequency)}>Jour calendaire</option>}
    </select></label>
    {rule?.kind === "DAYS_AFTER_EFFECTIVE_START" && <label className="grid gap-1 text-sm">Nombre de jours (0 à 3660)
      <input className={fieldClass} type="number" min="0" max="3660" step="1" value={Number.isNaN(rule.days) ? "" : rule.days}
        onChange={event => onChange({ paymentDeadlineRule: { ...rule, days: event.target.valueAsNumber } })} /></label>}
    {rule?.kind === "CALENDAR_DAY" && <div className="grid gap-2 sm:grid-cols-2">
      {span > 0 && <label className="grid gap-1 text-sm">Mois dans la période (1 à {span})
        <input type="number" min="1" max={span} step="1" className={fieldClass} value={Number.isInteger(rule.monthInPeriod) ? rule.monthInPeriod : ""}
          onChange={event => onChange({ paymentDeadlineRule: { ...rule, monthInPeriod: event.target.valueAsNumber } })} />
      </label>}
      {frequency === "WEEKLY" ? <label className="grid gap-1 text-sm">Jour de la semaine
        <select className={fieldClass} value={rule.day <= 7 ? rule.day : ""} onChange={event =>
          onChange({ paymentDeadlineRule: { kind: "CALENDAR_DAY", day: Number(event.target.value) } })}>
          <option value="">Sélectionner</option>{weekdays.map((day, index) => <option value={index + 1} key={day}>{day}</option>)}
        </select></label> : <label className="grid gap-1 text-sm">Jour du mois (1 à 31)
        <input type="number" min="1" max="31" step="1" className={fieldClass} value={Number.isNaN(rule.day) ? "" : rule.day}
          onChange={event => onChange({ paymentDeadlineRule: { kind: "CALENDAR_DAY", day: event.target.valueAsNumber,
            ...(span && { monthInPeriod: rule.monthInPeriod }) } })} /></label>}
    </div>}
    {rule?.kind === "CALENDAR_DAY" && !span && rule.monthInPeriod !== undefined &&
      <button type="button" className="text-ikbs-primary underline" onClick={() =>
        onChange({ paymentDeadlineRule: { kind: "CALENDAR_DAY", day: rule.day } })}>Retirer le mois dans la période</button>}
    <p className="text-sm text-ikbs-muted">Un jour calendaire peut être ramené au dernier jour réel du mois ou au début effectif. Une échéance peut dépasser la fin de la période. Les week-ends et jours fériés ne décalent pas automatiquement l’échéance.</p>
  </fieldset>;
}
