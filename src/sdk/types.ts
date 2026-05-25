export interface AgentTabConfig {
  apiKey: string
  agentId: string
  baseUrl: string
  timeout?: number
}

export interface PaymentRequirement {
  price: string
  currency: string
  network: string
  receiver: string
  description: string
  bnplAccepted?: boolean
}

export interface AgentTabResponse {
  ok: boolean
  status: number
  data?: unknown
  error?: string
}
