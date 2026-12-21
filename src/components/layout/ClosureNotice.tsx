'use client';

import { useSyncExternalStore } from 'react';
import type { ClosureNoticeSpec, OpeningHoursSpec } from '@/content/types';
import { closureMessage, todayInSaoPaulo } from '@/lib/closures';

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

// Faixa no topo de todas as páginas. O HTML estático sai com o texto do dia do build (sem salto de layout) e,
// no navegador, o texto é recalculado para o dia de hoje: datas passadas somem e, depois da última, a faixa sai.
export function ClosureNotice({
  closures,
  hours,
  buildDate,
}: {
  closures: ClosureNoticeSpec;
  hours: OpeningHoursSpec[];
  buildDate: string;
}) {
  const today = useSyncExternalStore(subscribe, () => todayInSaoPaulo(new Date()), () => buildDate);
  const message = closureMessage(closures.dates, hours, today);
  if (!message) return null;

  return (
    <section aria-label={closures.title} data-closure-notice="" className="border-b border-aviso/30 bg-aviso/10 text-tinta">
      <div className="mx-auto flex max-w-wide items-start gap-3 px-[var(--gutter)] py-3 text-small sm:items-center">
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
          className="mt-0.5 size-5 shrink-0 text-aviso sm:mt-0"
        >
          <rect x="3" y="4.5" width="18" height="17" rx="2" />
          <path d="M16 2.5v4M8 2.5v4M3 10h18M10 14l4 4M14 14l-4 4" />
        </svg>
        <p className="text-pretty">
          <strong className="font-bold text-aviso">{closures.title}.</strong> {message}
        </p>
      </div>
    </section>
  );
}
