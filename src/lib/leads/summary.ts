import { leadInterests } from '@/content/fixtures/lead-interests';
import type { LeadSubmission } from './types';

// Campos legíveis que vão junto com o lead para quem só lê o nível de cima do JSON (o aviso no WhatsApp
// pela Pulseboard não lê `attribution`, que é um objeto). Nada aqui sai do que o visitante já mandou.
export interface LeadSummary {
  /** Texto da opção escolhida em "O que você está buscando?". */
  interestLabel: string;
  /** De onde o visitante veio, em uma linha: anúncio > UTM > site de onde veio > direto. */
  origin: string;
  /** Página do formulário (ou a de entrada, se a de conversão não veio). */
  page: string;
}

const PAID_MEDIUM = /(cpc|ppc|paid|pago|ads?$|display)/;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function leadOrigin(attribution: LeadSubmission['attribution'], siteHost: string): string {
  const source = (attribution.utm_source ?? '').trim();
  const sourceLower = source.toLowerCase();
  const paid = PAID_MEDIUM.test((attribution.utm_medium ?? '').trim().toLowerCase());
  const refHost = hostOf(attribution.referrer);
  const site = siteHost.toLowerCase().replace(/^www\./, '');

  if (attribution.gclid || attribution.gbraid || attribution.wbraid) return 'Google Ads';
  if (sourceLower.includes('google') && paid) return 'Google Ads';
  if (/(facebook|instagram|^fb$|^ig$|meta)/.test(sourceLower)) return paid ? 'Meta Ads' : 'Instagram/Facebook';
  if (source) return source.slice(0, 60);
  if (/(^|\.)google\./.test(refHost)) return 'Google (busca orgânica)';
  if (/(^|\.)(bing|yahoo|duckduckgo)\./.test(refHost)) return `Busca orgânica (${refHost})`;
  if (/(instagram|facebook)\./.test(refHost)) return 'Instagram/Facebook';
  if (refHost && refHost !== site && !refHost.endsWith(`.${site}`)) return refHost;
  return 'Direto';
}

export function summarizeLead(lead: LeadSubmission, siteHost: string): LeadSummary {
  const interestLabel = leadInterests.find((option) => option.id === lead.interest)?.label ?? lead.interest;
  return {
    interestLabel,
    origin: leadOrigin(lead.attribution, siteHost),
    page: lead.attribution.conversionPage || lead.attribution.landingPage || '',
  };
}
