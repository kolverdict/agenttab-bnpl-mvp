export type { AgentTabConfig, PaymentRequirement, AgentTabResponse } from './types'

import crypto from 'crypto'
import type { AgentTabConfig, PaymentRequirement } from './types'

const DEFAULT_TIMEOUT = 30000
const MAX_RETRIES = 3

export class AgentTabClient {
  private config: AgentTabConfig

  constructor(config: AgentTabConfig) {
    if (!config.apiKey) throw new Error('apiKey is required')
    if (!config.agentId) throw new Error('agentId is required')
    if (!config.baseUrl) throw new Error('baseUrl is required')
    this.config = config
  }

  async fetch(url: string, options?: RequestInit): Promise<Response> {
    const timeout = this.config.timeout || DEFAULT_TIMEOUT
    let lastError: Error | null = null
    const idempotencyKey = `${url}-${Date.now()}-${crypto.randomUUID()}`

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        // Make the original request
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), timeout)

        const originalResponse = await globalThis.fetch(url, {
          ...options,
          signal: controller.signal,
        })

        clearTimeout(timer)

        // If not 402, return directly
        if (originalResponse.status !== 402) {
          return originalResponse
        }

        // Parse payment requirement from response body
        const paymentRequirement: PaymentRequirement = await originalResponse.json()

        // Call AgentTab backend to handle payment
        const handleController = new AbortController()
        const handleTimer = setTimeout(() => handleController.abort(), timeout)

        const handleResponse = await globalThis.fetch(
          `${this.config.baseUrl}/api/x402/handle-payment-required`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${this.config.apiKey}`,
            },
            body: JSON.stringify({
              agentId: this.config.agentId,
              merchantId: paymentRequirement.receiver,
              amountUsdc: parseFloat(paymentRequirement.price),
              network: paymentRequirement.network || 'base',
              token: paymentRequirement.currency || 'USDC',
              idempotencyKey,
              paymentRequirementHash: JSON.stringify(paymentRequirement),
              resourceRequestHash: url,
            }),
            signal: handleController.signal,
          }
        )

        clearTimeout(handleTimer)

        if (!handleResponse.ok) {
          const errorData = await handleResponse.json().catch(() => ({}))
          throw new Error(
            `Payment handling failed: ${(errorData as Record<string, string>).error || handleResponse.statusText}`
          )
        }

        const handleResult = await handleResponse.json()

        if (!handleResult.approved) {
          throw new Error(`Payment not approved: ${handleResult.reason || 'unknown'}`)
        }

        // Retry original request with payment proof
        const retryController = new AbortController()
        const retryTimer = setTimeout(() => retryController.abort(), timeout)

        const retryResponse = await globalThis.fetch(url, {
          ...options,
          headers: {
            ...(options?.headers || {}),
            'x-payment': JSON.stringify({
              transactionId: handleResult.transactionId,
              approved: true,
            }),
          },
          signal: retryController.signal,
        })

        clearTimeout(retryTimer)
        return retryResponse
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error))
        // Only retry on transient failures (network, timeout)
        if (
          lastError.name === 'AbortError' ||
          lastError.message.includes('fetch failed') ||
          lastError.message.includes('network')
        ) {
          continue
        }
        throw lastError
      }
    }

    throw lastError || new Error('Max retries exceeded')
  }
}
