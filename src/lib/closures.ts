import type { DayOfWeek, OpeningHoursSpec } from '@/content/types';

// Fechamentos extraordinários (feriados, recesso). Tudo em datas 'AAAA-MM-DD' no fuso da clínica;
// a aritmética usa meio-dia UTC para não depender do fuso da máquina nem de horário de verão.
// Fonte única das datas: `closures` em src/content/fixtures/site-settings.ts. Daqui saem o aviso do topo e
// (via src/lib/hours.ts) o indicador "Aberto agora".

export const CLINIC_TIME_ZONE = 'America/Sao_Paulo';

const WEEKDAYS: DayOfWeek[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** Data de hoje (AAAA-MM-DD) em horário de Brasília. */
export function todayInSaoPaulo(now: Date): string {
  return now.toLocaleDateString('en-CA', { timeZone: CLINIC_TIME_ZONE });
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

/** Período de fechamento em curso no dia `today`, se houver. */
export function currentClosure(dates: string[], hours: OpeningHoursSpec[], today: string): ClosureRange | null {
  return closureRanges(dates, hours).find((r) => r.start <= today && today <= r.end) ?? null;
}

/** "27/12" */
export function formatDayMonth(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** "24 a 27/12", "31/12 a 03/01" ou "25/12". */
function formatSpan(start: string, end: string): string {
  if (start === end) return formatDayMonth(start);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return `${sameMonth ? start.slice(8, 10) : formatDayMonth(start)} a ${formatDayMonth(end)}`;
}

/** Trecho do aviso: `strong` = período de fechamento (negrito); `keep` = não quebrar a linha no meio da data. */
export interface NoticeSegment {
  text: string;
  strong?: boolean;
  keep?: boolean;
}

export interface ClosurePhase {
  /** Último dia (inclusive) em que este texto vale. */
  until: string;
  segments: NoticeSegment[];
}

const closedSpan = (r: ClosureRange): NoticeSegment => ({
  text: r.start === r.end ? `em ${formatDayMonth(r.start)}` : `de ${formatSpan(r.start, r.end)}`,
  strong: true,
  keep: true,
});
const openSpan = (start: string, end: string): NoticeSegment => ({
  text: start === end ? `em ${formatDayMonth(start)}` : `de ${formatSpan(start, end)}`,
  keep: true,
});

/** Junta itens com vírgula e "e" (espaço rígido depois do "e": ele nunca sobra sozinho no fim da linha). */
function join(items: NoticeSegment[]): NoticeSegment[] {
  return items.flatMap((item, i) => (i === 0 ? [item] : [{ text: i === items.length - 1 ? ' e\u00a0' : ', ' }, item]));
}

/**
 * Todos os textos do aviso, em ordem: um antes de cada período e um durante. O texto do dia é o primeiro com
 * `until >= hoje`; quando não sobra nenhum, o aviso sai do ar.
 */
export function closurePhases(dates: string[], hours: OpeningHoursSpec[]): ClosurePhase[] {
  const closed = new Set(dates);
  const ranges = closureRanges(dates, hours);

  // Dias de atendimento entre o período i e o seguinte.
  const openBetween = (i: number): NoticeSegment | null => {
    const reopens = ranges[i]?.reopens;
    const next = ranges[i + 1];
    if (!reopens || !next || reopens >= next.start) return null;
    return openSpan(reopens, previousOpenDay(next.start, reopens, hours, closed) ?? reopens);
  };

  return ranges.flatMap((range, i) => {
    const later = ranges.slice(i + 1);
    const last = ranges.at(-1) ?? range;

    const before: NoticeSegment[] = [{ text: 'estaremos fechados ' }, ...join([range, ...later].map(closedSpan)), { text: '.' }];
    if (later.length === 0) {
      if (range.reopens) {
        before.push({ text: ' Retornaremos ao atendimento normal ' }, { text: `em ${formatDayMonth(range.reopens)}`, keep: true }, { text: '.' });
      }
    } else {
      const open = ranges.flatMap((_, j) => (j >= i ? (openBetween(j) ?? []) : []));
      if (last.reopens) open.push({ text: `a partir de ${formatDayMonth(last.reopens)}`, keep: true });
      if (open.length > 0) before.push({ text: ' Atendimento normal ' }, ...join(open), { text: '.' });
    }

    const during: NoticeSegment[] = [];
    if (later.length === 0) {
      during.push({ text: 'estamos fechados.' });
      if (range.reopens) {
        const weekday = WEEKDAYS_PT[toDate(range.reopens).getUTCDay()];
        const article = weekday === 'domingo' || weekday === 'sábado' ? 'no' : 'na';
        during.push(
          { text: ` Retornaremos ao atendimento normal ${article} ` },
          { text: `${weekday}, ${formatDayMonth(range.reopens)}`, keep: true },
          { text: '.' },
        );
      }
    } else {
      const open = openBetween(i);
      during.push({ text: 'estamos fechados ' }, { text: `até ${formatDayMonth(range.end)}`, strong: true, keep: true }, { text: '.' });
      during.push(
        ...(open ? [{ text: ' Atenderemos normalmente ' }, open, { text: ' e teremos novo recesso ' }] : [{ text: ' Teremos novo recesso ' }]),
        ...join(later.map(closedSpan)),
        { text: '.' },
      );
    }

    return [
      { until: addDays(range.start, -1), segments: before },
      { until: range.end, segments: during },
    ];
  });
}
