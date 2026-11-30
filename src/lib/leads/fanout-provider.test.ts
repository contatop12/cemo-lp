// @vitest-environment node
import { createFanOutProvider } from './fanout-provider';
import type { LeadProvider, ProviderResult } from './provider';
import type { LeadRecord } from './types';

const lead = { id: 'lead-1', name: 'Maria da Silva', whatsapp: '5511947016162' } as LeadRecord;

function fake(name: string, result: ProviderResult | Error) {
  const received: LeadRecord[] = [];
  const provider: LeadProvider = {
    name,
    async submit(l) {
      received.push(l);
      if (result instanceof Error) throw result;
      return result;
    },
  };
  return { provider, received };
}

afterEach(() => vi.restoreAllMocks());

function spyConsole() {
  return (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
}

describe('createFanOutProvider', () => {
  it('manda o mesmo lead para todos os destinos', async () => {
    const a = fake('webhook:planilha', { ok: true });
    const b = fake('webhook:aviso', { ok: true });
    expect(await createFanOutProvider([a.provider, b.provider]).submit(lead)).toEqual({ ok: true });
    expect(a.received).toEqual([lead]);
    expect(b.received).toEqual([lead]);
  });

  it('basta um aceitar: o outro falhar (ou lançar) não perde o lead; o log só tem o nome do destino', async () => {
    const spies = spyConsole();
    const ok = fake('webhook:aviso', { ok: true });
    const falha = fake('webhook:planilha', { ok: false, retryable: true });
    expect(await createFanOutProvider([falha.provider, ok.provider]).submit(lead)).toEqual({ ok: true });
    const lanca = fake('webhook:planilha', new Error('Maria 947016162'));
    expect(await createFanOutProvider([lanca.provider, ok.provider]).submit(lead)).toEqual({ ok: true });
    const logs = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    expect(logs).toContain('webhook:planilha');
    expect(logs).not.toMatch(/Maria|947016162/);
  });

  it('todos falham → falha (retryable se algum for)', async () => {
    spyConsole();
    const a = fake('a', { ok: false, retryable: false });
    const b = fake('b', { ok: false, retryable: true });
    expect(await createFanOutProvider([a.provider, b.provider]).submit(lead)).toEqual({ ok: false, retryable: true });
    expect(await createFanOutProvider([a.provider]).submit(lead)).toEqual({ ok: false, retryable: false });
  });

  it('nome reúne os destinos', () => {
    expect(createFanOutProvider([fake('a', { ok: true }).provider, fake('b', { ok: true }).provider]).name).toBe('fanout(a,b)');
  });
});
