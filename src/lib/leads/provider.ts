import type { SiteEnv } from '@/lib/env';
import { createDevProvider } from './dev-provider';
import { createFanOutProvider } from './fanout-provider';
import type { LeadRecord } from './types';
import { createWebhookProvider } from './webhook-provider';

export type ProviderResult = { ok: true } | { ok: false; retryable: boolean };

// Destino dos leads desacoplado de fornecedor (CRM, webhook, automação, e-mail, banco).
export interface LeadProvider {
  readonly name: string;
  submit(lead: LeadRecord): Promise<ProviderResult>;
}

// Sem webhook => null (o formulário falha fechado e oferece o WhatsApp), exceto fora de produção com
// opt-in explícito para o provider de memória (next dev ou LEAD_PROVIDER=dev).
export function resolveLeadProvider(env: {
  siteEnv: SiteEnv;
  leadWebhookUrl?: string;
  leadWebhookSecret?: string;
  leadNotifyWebhookUrl?: string;
  leadNotifyWebhookSecret?: string;
  allowDevProvider?: boolean;
}): LeadProvider | null {
  // Dois webhooks (LEAD_WEBHOOK_URL e LEAD_NOTIFY_WEBHOOK_URL) recebem o mesmo lead em paralelo.
  const webhooks: LeadProvider[] = [];
  if (env.leadWebhookUrl) webhooks.push(createWebhookProvider({ url: env.leadWebhookUrl, secret: env.leadWebhookSecret }));
  if (env.leadNotifyWebhookUrl) {
    webhooks.push(
      createWebhookProvider({ name: 'webhook:aviso', url: env.leadNotifyWebhookUrl, secret: env.leadNotifyWebhookSecret }),
    );
  }
  if (webhooks.length === 1) return webhooks[0] ?? null;
  if (webhooks.length > 1) return createFanOutProvider(webhooks);
  if (env.siteEnv !== 'production' && env.allowDevProvider === true) return createDevProvider();
  return null;
}
