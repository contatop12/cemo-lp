'use client';

import type { ClosureNoticeSpec, OpeningHoursSpec } from '@/content/types';
import { closurePhases, todayInSaoPaulo } from '@/lib/closures';
import { useCurrentMinute } from '@/lib/use-current-minute';

// Faixa no topo de todas as páginas (rola junto com a página). O site é estático: o HTML do build leva os textos
// de todas as fases ainda por vir, só o do dia do build visível. ClosureNoticeScript escolhe a fase de hoje antes da
// primeira pintura e, depois da hidratação, este componente mantém o texto em dia e se remove após a última data.
export function ClosureNotice({
  closures,
  hours,
  buildDate,
}: {
  closures: ClosureNoticeSpec;
  hours: OpeningHoursSpec[];
  buildDate: string;
}) {
  const now = useCurrentMinute();
  const today = now ? todayInSaoPaulo(now) : buildDate;
  const remaining = closurePhases(closures.dates, hours).filter((p) => p.until >= today);
  if (remaining.length === 0) return null;
  const phases = now ? remaining.slice(0, 1) : remaining;

  return (
    <section
      aria-label={closures.title}
      data-closure-notice=""
      suppressHydrationWarning
      className="border-b border-aviso/30 bg-aviso/10 text-tinta"
    >
      <div className="mx-auto flex max-w-wide items-start gap-2.5 px-[var(--gutter)] py-2.5 text-small sm:gap-3 lg:items-center xl:text-ui xl:leading-normal">
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          className="mt-px size-5 shrink-0 text-aviso lg:mt-0"
        >
          <rect x="3" y="4.5" width="18" height="17" rx="2" />
          <path d="M16 2.5v4M8 2.5v4M3 10h18M10 14l4 4M14 14l-4 4" />
        </svg>
        {phases.map((phase, i) => (
          <p key={phase.until} data-until={phase.until} hidden={i > 0} suppressHydrationWarning className="min-w-0 text-balance">
            <strong className="font-bold text-aviso">{closures.title}:</strong>{' '}
            {phase.segments.map((s, j) => {
              if (s.strong) return <strong key={j} className="whitespace-nowrap font-bold">{s.text}</strong>;
              return s.keep ? <span key={j} className="whitespace-nowrap">{s.text}</span> : s.text;
            })}
          </p>
        ))}
      </div>
    </section>
  );
}
