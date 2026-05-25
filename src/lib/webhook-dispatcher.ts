import { createHmac } from 'crypto'

export type WebhookEvent = 'payment.received' | 'payment.failed' | 'refund.created'

export interface WebhookPayload {
  event: WebhookEvent
  timestamp: string
  data: Record<string, unknown>
}

export function signPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex')
}

export async function dispatchWebhook(
  webhookUrl: string,
  webhookSecret: string,
  event: WebhookEvent,
  data: Record<string, unknown>
): Promise<boolean> {
  try {
    const payload: WebhookPayload = {
      event,
      timestamp: new Date().toISOString(),
      data,
    }
    const body = JSON.stringify(payload)
    const signature = signPayload(body, webhookSecret)

    await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': signature,
      },
      body,
      signal: AbortSignal.timeout(5000),
    })
    return true
  } catch {
    console.error('Webhook dispatch failed:', webhookUrl)
    return false
  }
}
