import { describe, it, expect } from 'vitest'
import { evaluatePolicy, PolicyCheckInput } from '@/lib/policy-engine'

function makeInput(overrides: Partial<PolicyCheckInput> = {}): PolicyCheckInput {
  return {
    agent: { id: 'agent-1', status: 'active', bnplEnabled: true },
    policy: {
      dailyLimitUsdc: 100,
      monthlyLimitUsdc: 1000,
      singleTxLimitUsdc: 50,
      humanApprovalAboveUsdc: 25,
      allowedNetworks: '[]',
      allowedTokens: '[]',
      allowedMerchants: '[]',
      blockedMerchants: '[]',
      autoPayEnabled: true,
    },
    transaction: {
      amountUsdc: 10,
      network: 'base',
      token: 'USDC',
      merchantId: 'merchant-1',
    },
    dailySpendSoFar: 0,
    monthlySpendSoFar: 0,
    ...overrides,
  }
}

describe('evaluatePolicy', () => {
  it('rejects when agent is paused', () => {
    const input = makeInput({ agent: { id: 'agent-1', status: 'paused', bnplEnabled: true } })
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('paused')
  })

  it('rejects when agent is frozen', () => {
    const input = makeInput({ agent: { id: 'agent-1', status: 'frozen', bnplEnabled: true } })
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('frozen')
  })

  it('rejects when BNPL is disabled', () => {
    const input = makeInput({ agent: { id: 'agent-1', status: 'active', bnplEnabled: false } })
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('BNPL')
  })

  it('rejects when merchant is blocked', () => {
    const input = makeInput()
    input.policy.blockedMerchants = JSON.stringify(['merchant-1'])
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('blocked')
  })

  it('rejects when amount exceeds single transaction limit', () => {
    const input = makeInput()
    input.transaction.amountUsdc = 60
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('single transaction limit')
  })

  it('rejects when daily limit would be exceeded', () => {
    const input = makeInput({ dailySpendSoFar: 95 })
    input.transaction.amountUsdc = 10
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Daily')
  })

  it('rejects when monthly limit would be exceeded', () => {
    const input = makeInput({ monthlySpendSoFar: 995 })
    input.transaction.amountUsdc = 10
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Monthly')
  })

  it('requires approval when amount exceeds human approval threshold', () => {
    const input = makeInput()
    input.transaction.amountUsdc = 30
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(true)
    expect(result.requiresApproval).toBe(true)
  })

  it('approves when all checks pass', () => {
    const input = makeInput()
    input.transaction.amountUsdc = 10
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(true)
    expect(result.requiresApproval).toBeUndefined()
  })

  it('rejects when network is not in allowed networks', () => {
    const input = makeInput()
    input.policy.allowedNetworks = JSON.stringify(['ethereum'])
    input.transaction.network = 'base'
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Network')
  })

  it('allows when network is in allowed networks', () => {
    const input = makeInput()
    input.policy.allowedNetworks = JSON.stringify(['base', 'ethereum'])
    input.transaction.network = 'base'
    input.transaction.amountUsdc = 5
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(true)
  })

  it('rejects when token is not in allowed tokens', () => {
    const input = makeInput()
    input.policy.allowedTokens = JSON.stringify(['ETH'])
    input.transaction.token = 'USDC'
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Token')
  })

  it('allows when token is in allowed tokens', () => {
    const input = makeInput()
    input.policy.allowedTokens = JSON.stringify(['USDC', 'ETH'])
    input.transaction.token = 'USDC'
    input.transaction.amountUsdc = 5
    const result = evaluatePolicy(input)
    expect(result.approved).toBe(true)
  })
})
