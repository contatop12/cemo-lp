// @vitest-environment node
import { siteSettings } from '@/content/fixtures/site-settings';
import type { OpeningHoursSpec } from '@/content/types';
import { closureMessage, closureRanges, todayInSaoPaulo } from './closures';
import { isOpenNow } from './hours';

const HOURS: OpeningHoursSpec[] = [
  { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '08:00', closes: '18:00' },
  { days: ['Friday'], opens: '08:00', closes: '17:00' },
  { days: ['Saturday'], opens: '08:00', closes: '12:00' },
];
// Recesso 2026/2027: 24–27/12 e 31/12–3/1 (27/12 e 3/1 são domingos).
const DATES = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];

describe('closureRanges', () => {
  it('agrupa dias corridos e calcula a reabertura', () => {
    expect(closureRanges(DATES, HOURS)).toEqual([
      { start: '2026-12-24', end: '2026-12-27', reopens: '2026-12-28' },
      { start: '2026-12-31', end: '2027-01-03', reopens: '2027-01-04' },
    ]);
  });
});

describe('closureMessage', () => {
  it('antes do recesso: os dois períodos e os dias de atendimento entre eles', () => {
    expect(closureMessage(DATES, HOURS, '2026-12-21')).toBe(
      'Não haverá atendimento de 24 a 27 de dezembro e de 31 de dezembro a 3 de janeiro. ' +
        'Atendimento normal de 28 a 30 de dezembro e a partir da segunda-feira, 4 de janeiro.',
    );
  });

  it('durante o primeiro período: até quando, quando volta e o próximo período', () => {
    expect(closureMessage(DATES, HOURS, '2026-12-25')).toBe(
      'Não há atendimento até domingo, 27 de dezembro. Voltamos a atender na segunda-feira, 28 de dezembro. ' +
        'Também não haverá atendimento de 31 de dezembro a 3 de janeiro.',
    );
  });

  it('depois de 27/12: só o que falta', () => {
    const msg = closureMessage(DATES, HOURS, '2026-12-28');
    expect(msg).toBe('Não haverá atendimento de 31 de dezembro a 3 de janeiro. Voltamos a atender na segunda-feira, 4 de janeiro.');
    expect(msg).not.toMatch(/24|27/);
  });

  it('no último dia', () => {
    expect(closureMessage(DATES, HOURS, '2027-01-03')).toBe('Hoje não há atendimento. Voltamos a atender na segunda-feira, 4 de janeiro.');
  });

  it('depois da última data o aviso sai do ar', () => {
    expect(closureMessage(DATES, HOURS, '2027-01-04')).toBeNull();
    expect(closureMessage([], HOURS, '2026-12-21')).toBeNull();
  });

  it('dia único', () => {
    expect(closureMessage(['2027-04-21'], HOURS, '2027-04-01')).toBe(
      'Não haverá atendimento no dia 21 de abril. Voltamos a atender na quinta-feira, 22 de abril.',
    );
  });
});

describe('fuso da clínica', () => {
  it('meia-noite UTC de 24/12 ainda é 23/12 em São Paulo', () => {
    expect(todayInSaoPaulo(new Date('2026-12-24T01:00:00Z'))).toBe('2026-12-23');
  });

  it('"aberto agora" respeita os fechamentos', () => {
    const thursday10h = new Date('2026-12-24T10:00:00-03:00');
    expect(isOpenNow(HOURS, thursday10h)).toBe(true);
    expect(isOpenNow(HOURS, thursday10h, DATES)).toBe(false);
    expect(isOpenNow(HOURS, new Date('2026-12-28T10:00:00-03:00'), DATES)).toBe(true);
  });
});

describe('datas cadastradas', () => {
  it('estão no formato AAAA-MM-DD', () => {
    for (const d of siteSettings.closures.dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
