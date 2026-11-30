import type { LeadProvider, ProviderResult } from './provider';

// Mesmo lead para vários destinos ao mesmo tempo (ex.: planilha pelo n8n e aviso no WhatsApp pela
// Pulseboard). Basta um aceitar para o visitante ver sucesso: cada destino cobre a falha do outro.
// Nunca loga o lead, só o nome do destino que falhou.
export function createFanOutProvider(providers: readonly LeadProvider[]): LeadProvider {
  return {
    name: `fanout(${providers.map((p) => p.name).join(',')})`,
    async submit(lead) {
      const results = await Promise.all(
        providers.map(async (provider): Promise<ProviderResult> => {
          try {
            return await provider.submit(lead);
          } catch {
            return { ok: false, retryable: true };
          }
        }),
      );
      results.forEach((result, i) => {
        if (!result.ok) console.warn('[lead:fanout] destino falhou', providers[i]?.name);
      });
      if (results.some((r) => r.ok)) return { ok: true };
      return { ok: false, retryable: results.some((r) => !r.ok && r.retryable) };
    },
  };
}
