'use client';

import { useSyncExternalStore } from 'react';

// Reavalia a cada minuto e quando a aba volta a ficar visível (celular desbloqueado, aba esquecida aberta).
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

const currentMinute = () => Math.floor(Date.now() / 60_000);

/** Hora atual com precisão de minuto; `null` no servidor e na hidratação (o HTML é estático, gerado no build). */
export function useCurrentMinute(): Date | null {
  const minute = useSyncExternalStore(subscribe, currentMinute, () => null);
  return minute === null ? null : new Date(minute * 60_000);
}
