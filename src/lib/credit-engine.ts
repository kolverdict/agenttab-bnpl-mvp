export interface CreditCheckInput {
  user: { id: string; status: string }
  creditAccount: {
    status: string
    creditLimitUsdc: number
    outstandingBalanceUsdc: number
    availableCreditUsdc: number
  }
  transaction: {
    amountUsdc: number
    merchantId: string
    idempotencyKey: string
  }
  dailySpend: number
  monthlySpend: number
  dailyLimit: number
  monthlyLimit: number
  hasOverdueInvoice: boolean
  isDuplicate: boolean
  merchantStatus: string
}

export interface CreditResult {
  approved: boolean
  reason?: string
}

export function evaluateCreditDecision(input: CreditCheckInput): CreditResult {
  const { user, creditAccount, transaction, dailySpend, monthlySpend, dailyLimit, monthlyLimit, hasOverdueInvoice, isDuplicate, merchantStatus } = input

  // 1. User status != 'active'
  if (user.status !== 'active') {
    return { approved: false, reason: 'User account is not active' }
  }

  // 2. Credit account status != 'active'
  if (creditAccount.status !== 'active') {
    return { approved: false, reason: 'Credit account is not active' }
  }

  // 3. isDuplicate
  if (isDuplicate) {
    return { approved: false, reason: 'Duplicate transaction' }
  }

  // 4. hasOverdueInvoice
  if (hasOverdueInvoice) {
    return { approved: false, reason: 'Account has overdue invoices' }
  }

  // 5. merchantStatus not in ['active']
  if (merchantStatus !== 'active') {
    return { approved: false, reason: 'Merchant is not active' }
  }

  // 6. outstandingBalance + amount > creditLimit
  if (creditAccount.outstandingBalanceUsdc + transaction.amountUsdc > creditAccount.creditLimitUsdc) {
    return { approved: false, reason: 'Insufficient credit' }
  }

  // 7. dailySpend + amount > dailyLimit
  if (dailySpend + transaction.amountUsdc > dailyLimit) {
    return { approved: false, reason: 'Daily spending limit exceeded' }
  }

  // 8. monthlySpend + amount > monthlyLimit
  if (monthlySpend + transaction.amountUsdc > monthlyLimit) {
    return { approved: false, reason: 'Monthly spending limit exceeded' }
  }

  // 9. Otherwise -> approved
  return { approved: true }
}
