// @vitest-environment node
import type { OpeningHoursSpec } from '@/content/types';
import { getClinicStatus } from './hours';

const HOURS: OpeningHoursSpec[] = [
  { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '08:00', closes: '18:00' },
  { days: ['Friday'], opens: '08:00', closes: '17:00' },
  { days: ['Saturday'], opens: '08:00', closes: '12:00' },
];
const schedule = {
  hours: HOURS,
  closures: {
    title: 'Recesso',
    dates: ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'],
  },
};

// Datas em horário de Brasília (UTC-3). 2026-10-19 é segunda-feira.
const at = (iso: string) => new Date(`${iso}-03:00`);

describe('getClinicStatus: expediente semanal (America/Sao_Paulo)', () => {
  it.each([
    ['segunda 07:59', '2026-10-19T07:59:00', 'closed'],
    ['segunda 08:00', '2026-10-19T08:00:00', 'open'],
    ['quinta 17:59', '2026-10-22T17:59:00', 'open'],
    ['quinta 18:00', '2026-10-22T18:00:00', 'closed'],
    ['sexta 16:59', '2026-10-23T16:59:00', 'open'],
    ['sexta 17:00 (fechamento exclusivo)', '2026-10-23T17:00:00', 'closed'],
    ['sábado 08:00', '2026-10-24T08:00:00', 'open'],
    ['sábado 11:59', '2026-10-24T11:59:00', 'open'],
    ['sábado 12:00', '2026-10-24T12:00:00', 'closed'],
    ['domingo 10:00', '2026-10-25T10:00:00', 'closed'],
  ])('%s → %s', (_label, iso, kind) => {
    expect(getClinicStatus(schedule, at(iso))).toEqual({ kind });
  });

  it('independe do fuso da máquina (meia-noite UTC de sábado ainda é sexta 21h em SP)', () => {
    expect(getClinicStatus(schedule, new Date('2026-10-24T00:30:00Z'))).toEqual({ kind: 'closed' });
  });
});

describe('getClinicStatus: recesso', () => {
  it.each([
    ['23/12 17:59, último expediente', '2026-12-23T17:59:00', { kind: 'open' }],
    ['23/12 23:59', '2026-12-23T23:59:59', { kind: 'closed' }],
    ['24/12 00:00', '2026-12-24T00:00:00', { kind: 'recess', returnsOn: '28/12' }],
    ['24/12 10:00, quinta em horário comercial', '2026-12-24T10:00:00', { kind: 'recess', returnsOn: '28/12' }],
    ['27/12 23:59', '2026-12-27T23:59:59', { kind: 'recess', returnsOn: '28/12' }],
    ['28/12 07:59', '2026-12-28T07:59:00', { kind: 'closed' }],
    ['28/12 08:00', '2026-12-28T08:00:00', { kind: 'open' }],
    ['30/12 17:59', '2026-12-30T17:59:00', { kind: 'open' }],
    ['31/12 00:00', '2026-12-31T00:00:00', { kind: 'recess', returnsOn: '04/01' }],
    ['31/12 23:59, virada do ano', '2026-12-31T23:59:59', { kind: 'recess', returnsOn: '04/01' }],
    ['01/01 00:00', '2027-01-01T00:00:00', { kind: 'recess', returnsOn: '04/01' }],
    ['02/01 09:00, sábado em horário comercial', '2027-01-02T09:00:00', { kind: 'recess', returnsOn: '04/01' }],
    ['03/01 23:59', '2027-01-03T23:59:59', { kind: 'recess', returnsOn: '04/01' }],
    ['04/01 00:00', '2027-01-04T00:00:00', { kind: 'closed' }],
    ['04/01 08:00', '2027-01-04T08:00:00', { kind: 'open' }],
  ])('%s', (_label, iso, expected) => {
    expect(getClinicStatus(schedule, at(iso))).toEqual(expected);
  });
});
