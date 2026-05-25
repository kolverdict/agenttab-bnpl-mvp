import { describe, it, expect } from 'vitest'
import { evaluateCreditDecision, CreditCheckInput } from '@/lib/credit-engine'

function makeInput(overrides: Partial<CreditCheckInput> = {}): CreditCheckInput {
  return {
    user: { id: 'user-1', status: 'active' },
    creditAccount: {
      status: 'active',
      creditLimitUsdc: 500,
      outstandingBalanceUsdc: 100,
      availableCreditUsdc: 400,
    },
    transaction: {
      amountUsdc: 50,
      merchantId: 'merchant-1',
      idempotencyKey: 'key-1',
    },
    dailySpend: 20,
    monthlySpend: 200,
    dailyLimit: 100,
    monthlyLimit: 1000,
    hasOverdueInvoice: false,
    isDuplicate: false,
    merchantStatus: 'active',
    ...overrides,
  }
}

describe('evaluateCreditDecision', () => {
  it('rejects when user is not active', () => {
    const input = makeInput({ user: { id: 'user-1', status: 'suspended' } })
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('not active')
  })

  it('rejects when credit account is frozen', () => {
    const input = makeInput()
    input.creditAccount.status = 'frozen'
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('not active')
  })

  it('rejects duplicate transaction', () => {
    const input = makeInput({ isDuplicate: true })
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Duplicate')
  })

  it('rejects when there is an overdue invoice', () => {
    const input = makeInput({ hasOverdueInvoice: true })
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('overdue')
  })

  it('rejects when merchant is not active', () => {
    const input = makeInput({ merchantStatus: 'suspended' })
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Merchant')
  })

  it('rejects when insufficient credit', () => {
    const input = makeInput()
    input.creditAccount.outstandingBalanceUsdc = 470
    input.transaction.amountUsdc = 50
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Insufficient credit')
  })

  it('rejects when daily limit exceeded', () => {
    const input = makeInput({ dailySpend: 60 })
    input.transaction.amountUsdc = 50
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Daily')
  })

  it('rejects when monthly limit exceeded', () => {
    const input = makeInput({ monthlySpend: 970 })
    input.transaction.amountUsdc = 50
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(false)
    expect(result.reason).toContain('Monthly')
  })

  it('approves when all checks pass', () => {
    const input = makeInput()
    const result = evaluateCreditDecision(input)
    expect(result.approved).toBe(true)
    expect(result.reason).toBeUndefined()
  })
})
