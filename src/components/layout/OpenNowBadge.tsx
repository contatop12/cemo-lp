'use client';

import { cn } from '@/lib/cn';
import { getClinicStatus, type ClinicSchedule } from '@/lib/hours';
import { useCurrentMinute } from '@/lib/use-current-minute';

const DOT = {
  dark: { open: 'bg-verde-cemo', closed: 'bg-texto-escuro-suave', recess: 'bg-erro-claro' },
  light: { open: 'bg-verde-texto', closed: 'bg-tinta-suave', recess: 'bg-erro' },
};

// Calculado só no navegador (no servidor e na hidratação não renderiza): evita HTML divergente.
// O texto sempre diz o estado; a cor da bolinha é só reforço. `tone` = fundo em que o indicador aparece.
export function OpenNowBadge({ schedule, tone }: { schedule: ClinicSchedule; tone: 'dark' | 'light' }) {
  const now = useCurrentMinute();
  if (!now) return null;
  const status = getClinicStatus(schedule, now);
  return (
    <span data-clinic-status={status.kind} className="inline-flex items-center gap-1.5 whitespace-nowrap font-bold">
      <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', DOT[tone][status.kind])} />
      {status.kind === 'open' ? 'Aberto agora' : null}
      {status.kind === 'closed' ? 'Fechado agora' : null}
      {status.kind === 'recess' ? (status.returnsOn ? `Fechado • Retornamos em ${status.returnsOn}` : 'Fechado') : null}
    </span>
  );
}
