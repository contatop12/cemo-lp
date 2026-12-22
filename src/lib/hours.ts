import type { ClosureNoticeSpec, DayOfWeek, OpeningHoursSpec } from '@/content/types';
import { CLINIC_TIME_ZONE, currentClosure, formatDayMonth, todayInSaoPaulo } from './closures';

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: CLINIC_TIME_ZONE,
  weekday: 'long',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function toMinutes(hhmm: string): number {
  const [h = '0', m = '0'] = hhmm.split(':');
  return Number(h) * 60 + Number(m);
}

// Expediente semanal, em horário de Brasília independente do fuso da máquina; `closes` é exclusivo.
function isWithinWeeklyHours(hours: OpeningHoursSpec[], now: Date): boolean {
  const parts = formatter.formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value as DayOfWeek | undefined;
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '0';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '0';
  if (!weekday) return false;
  const current = Number(hour) * 60 + Number(minute);
  return hours.some(
    (spec) => spec.days.includes(weekday) && current >= toMinutes(spec.opens) && current < toMinutes(spec.closes),
  );
}

/** O que define se a clínica está aberta: expediente semanal + fechamentos extraordinários (SiteSettings). */
export interface ClinicSchedule {
  hours: OpeningHoursSpec[];
  closures: ClosureNoticeSpec;
}

export type ClinicStatus =
  | { kind: 'open' }
  /** Fora do expediente normal (noite, fim de semana). */
  | { kind: 'closed' }
  /** Recesso/feriado cadastrado. `returnsOn`: "28/12". */
  | { kind: 'recess'; returnsOn: string | null };

/** Única resposta do site para "a clínica está aberta?": todo indicador de funcionamento deve usar esta função. */
export function getClinicStatus({ hours, closures }: ClinicSchedule, now: Date): ClinicStatus {
  const closure = currentClosure(closures.dates, hours, todayInSaoPaulo(now));
  if (closure) return { kind: 'recess', returnsOn: closure.reopens ? formatDayMonth(closure.reopens) : null };
  return { kind: isWithinWeeklyHours(hours, now) ? 'open' : 'closed' };
}
