// @vitest-environment node
import { summarizeLead } from './summary';
import type { LeadSubmission } from './types';

function lead(attribution: Partial<LeadSubmission['attribution']> = {}, interest: LeadSubmission['interest'] = 'cornea'): LeadSubmission {
  return {
    name: 'Maria da Silva',
    whatsapp: '5511947016162',
    interest,
    attribution: { landingPage: '/', conversionPage: '', referrer: '', timestamp: '', ...attribution },
  };
}

const SITE = 'oftalmologiacemo.com.br';

describe('summarizeLead', () => {
  it('interesse por extenso, com a mesma lista do formulário', () => {
    expect(summarizeLead(lead({}, 'cornea'), SITE).interestLabel).toBe('Córnea / Ceratocone');
    expect(summarizeLead(lead({}, 'consulta'), SITE).interestLabel).toBe('Consulta oftalmológica');
  });

  it('página: a da conversão, senão a de entrada', () => {
    expect(summarizeLead(lead({ conversionPage: '/especialidades/cornea/' }), SITE).page).toBe('/especialidades/cornea/');
    expect(summarizeLead(lead({ landingPage: '/contato/' }), SITE).page).toBe('/contato/');
  });

  it.each([
    [{ gclid: 'abc' }, 'Google Ads'],
    [{ gbraid: 'abc' }, 'Google Ads'],
    [{ utm_source: 'google', utm_medium: 'cpc' }, 'Google Ads'],
    [{ utm_source: 'facebook', utm_medium: 'paid' }, 'Meta Ads'],
    [{ utm_source: 'instagram', utm_medium: 'social' }, 'Instagram/Facebook'],
    [{ utm_source: 'chatgpt.com' }, 'chatgpt.com'],
    [{ referrer: 'https://www.google.com/' }, 'Google (busca orgânica)'],
    [{ referrer: 'https://www.bing.com/search?q=x' }, 'Busca orgânica (bing.com)'],
    [{ referrer: 'https://l.instagram.com/' }, 'Instagram/Facebook'],
    [{ referrer: 'https://taplink.cc/cemo' }, 'taplink.cc'],
    [{ referrer: 'https://oftalmologiacemo.com.br/contato/' }, 'Direto'],
    [{ referrer: 'https://www.oftalmologiacemo.com.br/' }, 'Direto'],
    [{}, 'Direto'],
  ] as const)('origem %j → %s', (attribution, origin) => {
    expect(summarizeLead(lead(attribution), SITE).origin).toBe(origin);
  });

  it('referrer inválido não quebra', () => {
    expect(summarizeLead(lead({ referrer: 'não é url' }), SITE).origin).toBe('Direto');
  });
});
