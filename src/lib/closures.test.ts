// @vitest-environment node
import { siteSettings } from '@/content/fixtures/site-settings';
import type { OpeningHoursSpec } from '@/content/types';
import { closurePhases, closureRanges, currentClosure, todayInSaoPaulo } from './closures';

const HOURS: OpeningHoursSpec[] = [
  { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '08:00', closes: '18:00' },
  { days: ['Friday'], opens: '08:00', closes: '17:00' },
  { days: ['Saturday'], opens: '08:00', closes: '12:00' },
];
// Recesso 2026/2027: 24–27/12 e 31/12–3/1 (27/12 e 3/1 são domingos).
const DATES = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];

const phaseOn = (today: string, dates = DATES) => closurePhases(dates, HOURS).find((p) => p.until >= today) ?? null;
const textOn = (today: string, dates = DATES) => phaseOn(today, dates)?.segments.map((s) => s.text).join('').replaceAll('\u00a0', ' ') ?? null;
const strongOn = (today: string) => phaseOn(today)?.segments.filter((s) => s.strong).map((s) => s.text);

const BEFORE = 'estaremos fechados de 24 a 27/12 e de 31/12 a 03/01. Atendimento normal de 28 a 30/12 e a partir de 04/01.';
const FIRST = 'estamos fechados até 27/12. Atenderemos normalmente de 28 a 30/12 e teremos novo recesso de 31/12 a 03/01.';
const BETWEEN = 'estaremos fechados de 31/12 a 03/01. Retornaremos ao atendimento normal em 04/01.';
const SECOND = 'estamos fechados. Retornaremos ao atendimento normal na segunda-feira, 04/01.';

describe('closureRanges', () => {
  it('agrupa dias corridos e calcula a reabertura', () => {
    expect(closureRanges(DATES, HOURS)).toEqual([
      { start: '2026-12-24', end: '2026-12-27', reopens: '2026-12-28' },
      { start: '2026-12-31', end: '2027-01-03', reopens: '2027-01-04' },
    ]);
  });

  it('currentClosure só dentro dos períodos', () => {
    expect(currentClosure(DATES, HOURS, '2026-12-23')).toBeNull();
    expect(currentClosure(DATES, HOURS, '2026-12-24')?.reopens).toBe('2026-12-28');
    expect(currentClosure(DATES, HOURS, '2026-12-28')).toBeNull();
    expect(currentClosure(DATES, HOURS, '2027-01-01')?.reopens).toBe('2027-01-04');
    expect(currentClosure(DATES, HOURS, '2027-01-04')).toBeNull();
  });
});

describe('texto do aviso, dia a dia', () => {
  it.each([
    ['2026-12-22', BEFORE],
    ['2026-12-23', BEFORE],
    ['2026-12-24', FIRST],
    ['2026-12-25', FIRST],
    ['2026-12-26', FIRST],
    ['2026-12-27', FIRST],
    ['2026-12-28', BETWEEN],
    ['2026-12-29', BETWEEN],
    ['2026-12-30', BETWEEN],
    ['2026-12-31', SECOND],
    ['2027-01-01', SECOND],
    ['2027-01-02', SECOND],
    ['2027-01-03', SECOND],
    ['2027-01-04', null],
    ['2027-12-24', null],
  ])('%s', (today, expected) => {
    expect(textOn(today)).toBe(expected);
  });

  it('negrito só nos períodos de fechamento', () => {
    expect(strongOn('2026-12-22')).toEqual(['de 24 a 27/12', 'de 31/12 a 03/01']);
    expect(strongOn('2026-12-24')).toEqual(['até 27/12', 'de 31/12 a 03/01']);
    expect(strongOn('2026-12-28')).toEqual(['de 31/12 a 03/01']);
  });

  it('toda data fica em trecho que não quebra de linha', () => {
    for (const p of closurePhases(DATES, HOURS)) for (const s of p.segments) if (/\d/.test(s.text)) expect(s.keep).toBe(true);
  });
});

describe('próximos feriados com a mesma regra', () => {
  it('dia único', () => {
    expect(textOn('2027-04-01', ['2027-04-21'])).toBe('estaremos fechados em 21/04. Retornaremos ao atendimento normal em 22/04.');
    expect(textOn('2027-04-21', ['2027-04-21'])).toBe('estamos fechados. Retornaremos ao atendimento normal na quinta-feira, 22/04.');
  });

  it('sem datas, sem aviso', () => {
    expect(closurePhases([], HOURS)).toEqual([]);
  });
});

describe('fuso da clínica', () => {
  it.each([
    ['2026-12-24T02:59:59Z', '2026-12-23'],
    ['2026-12-24T03:00:00Z', '2026-12-24'],
    ['2027-01-01T02:59:59Z', '2026-12-31'],
    ['2027-01-01T03:00:00Z', '2027-01-01'],
    ['2027-01-04T02:59:59Z', '2027-01-03'],
    ['2027-01-04T03:00:00Z', '2027-01-04'],
  ])('%s → %s', (utc, day) => {
    expect(todayInSaoPaulo(new Date(utc))).toBe(day);
  });
});

describe('datas cadastradas', () => {
  it('estão no formato AAAA-MM-DD', () => {
    for (const d of siteSettings.closures.dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
