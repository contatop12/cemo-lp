import type { DayOfWeek, OpeningHoursSpec } from '@/content/types';

// Fechamentos extraordinários (feriados, recesso). Tudo em datas 'AAAA-MM-DD' no fuso da clínica;
// a aritmética usa meio-dia UTC para não depender do fuso da máquina nem de horário de verão.

const WEEKDAYS: DayOfWeek[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MONTHS_PT = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** Data de hoje (AAAA-MM-DD) em horário de Brasília. */
export function todayInSaoPaulo(now: Date): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

const toDate = (iso: string) => new Date(`${iso}T12:00:00Z`);

function addDays(iso: string, days: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function opensOn(iso: string, hours: OpeningHoursSpec[], closed: Set<string>): boolean {
  if (closed.has(iso)) return false;
  const weekday = WEEKDAYS[toDate(iso).getUTCDay()];
  return hours.some((h) => weekday !== undefined && h.days.includes(weekday));
}

function nextOpenDay(after: string, hours: OpeningHoursSpec[], closed: Set<string>): string | null {
  for (let i = 1; i <= 31; i++) {
    const day = addDays(after, i);
    if (opensOn(day, hours, closed)) return day;
  }
  return null;
}

function previousOpenDay(before: string, notBefore: string, hours: OpeningHoursSpec[], closed: Set<string>): string | null {
  for (let day = addDays(before, -1); day >= notBefore; day = addDays(day, -1)) {
    if (opensOn(day, hours, closed)) return day;
  }
  return null;
}

export interface ClosureRange {
  start: string;
  end: string;
  /** Primeiro dia de atendimento depois do período. */
  reopens: string | null;
}

/** Agrupa as datas em períodos de dias corridos. */
export function closureRanges(dates: string[], hours: OpeningHoursSpec[]): ClosureRange[] {
  const closed = new Set(dates);
  const sorted = [...closed].sort();
  const ranges: ClosureRange[] = [];
  for (const day of sorted) {
    const last = ranges.at(-1);
    if (last && addDays(last.end, 1) === day) last.end = day;
    else ranges.push({ start: day, end: day, reopens: null });
  }
  for (const r of ranges) r.reopens = nextOpenDay(r.end, hours, closed);
  return ranges;
}

export function isClosedOn(dates: string[], today: string): boolean {
  return dates.includes(today);
}

function dayMonth(iso: string): { day: number; month: string } {
  const d = toDate(iso);
  return { day: d.getUTCDate(), month: MONTHS_PT[d.getUTCMonth()] ?? '' };
}

function formatDay(iso: string): string {
  const { day, month } = dayMonth(iso);
  return `${day} de ${month}`;
}

/** "na segunda-feira, 28 de dezembro" / "no sábado, 2 de janeiro". */
function onWeekdayDay(iso: string): string {
  const weekday = toDate(iso).getUTCDay();
  const article = weekday === 0 || weekday === 6 ? 'no' : 'na';
  return `${article} ${WEEKDAYS_PT[weekday]}, ${formatDay(iso)}`;
}

function formatWeekdayDay(iso: string): string {
  return `${WEEKDAYS_PT[toDate(iso).getUTCDay()]}, ${formatDay(iso)}`;
}

/** "de 24 a 27 de dezembro", "de 31 de dezembro a 3 de janeiro" ou "no dia 25 de dezembro". */
function formatSpan(start: string, end: string): string {
  if (start === end) return `no dia ${formatDay(start)}`;
  const a = dayMonth(start);
  const b = dayMonth(end);
  return a.month === b.month ? `de ${a.day} a ${b.day} de ${b.month}` : `de ${formatDay(start)} a ${formatDay(end)}`;
}

function joinPt(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
}

/**
 * Texto do aviso para o dia `today`, só com o que ainda vai acontecer (períodos já encerrados somem).
 * `null` quando não há mais fechamento pela frente: o aviso sai do ar.
 */
export function closureMessage(dates: string[], hours: OpeningHoursSpec[], today: string): string | null {
  const closed = new Set(dates);
  const ranges = closureRanges(dates, hours).filter((r) => r.end >= today);
  const first = ranges[0];
  if (!first) return null;

  const sentences: string[] = [];
  const current = first.start <= today ? first : null;
  const upcoming = current ? ranges.slice(1) : ranges;

  if (current) {
    sentences.push(current.end === today ? 'Hoje não há atendimento.' : `Não há atendimento até ${formatWeekdayDay(current.end)}.`);
    if (current.reopens) sentences.push(`Voltamos a atender ${onWeekdayDay(current.reopens)}.`);
    if (upcoming.length > 0) {
      sentences.push(`Também não haverá atendimento ${joinPt(upcoming.map((r) => formatSpan(r.start, r.end)))}.`);
    }
    return sentences.join(' ');
  }

  sentences.push(`Não haverá atendimento ${joinPt(upcoming.map((r) => formatSpan(r.start, r.end)))}.`);
  // Dias de atendimento normal entre um período e outro, para ninguém achar que o recesso é contínuo.
  const openSpans: string[] = [];
  upcoming.slice(0, -1).forEach((r, i) => {
    const next = upcoming[i + 1];
    if (!r.reopens || !next || r.reopens >= next.start) return;
    const lastOpen = previousOpenDay(next.start, r.reopens, hours, closed) ?? r.reopens;
    openSpans.push(formatSpan(r.reopens, lastOpen));
  });
  const reopens = upcoming.at(-1)?.reopens;
  if (openSpans.length > 0) {
    if (reopens) openSpans.push(`a partir ${onWeekdayDay(reopens).replace(/^n/, 'd')}`);
    sentences.push(`Atendimento normal ${joinPt(openSpans)}.`);
  } else if (reopens) {
    sentences.push(`Voltamos a atender ${onWeekdayDay(reopens)}.`);
  }
  return sentences.join(' ');
}
