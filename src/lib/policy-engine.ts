export interface PolicyCheckInput {
  agent: { id: string; status: string; bnplEnabled: boolean }
  policy: {
    dailyLimitUsdc: number
    monthlyLimitUsdc: number
    singleTxLimitUsdc: number
    humanApprovalAboveUsdc: number
    allowedNetworks: string
    allowedTokens: string
    allowedMerchants: string
    blockedMerchants: string
    autoPayEnabled: boolean
  }
  transaction: {
    amountUsdc: number
    network: string
    token: string
    merchantId: string
  }
  dailySpendSoFar: number
  monthlySpendSoFar: number
}

export interface PolicyResult {
  approved: boolean
  reason?: string
  requiresApproval?: boolean
}

export function evaluatePolicy(input: PolicyCheckInput): PolicyResult {
  const { agent, policy, transaction, dailySpendSoFar, monthlySpendSoFar } = input

  // 1. Is agent paused/frozen?
  if (agent.status === 'paused' || agent.status === 'frozen') {
    return { approved: false, reason: `Agent is ${agent.status}` }
  }

  // 2. Is BNPL enabled?
  if (!agent.bnplEnabled) {
    return { approved: false, reason: 'BNPL is not enabled for this agent' }
  }

  // 3. Is merchant in blocked list?
  const blockedMerchants: string[] = JSON.parse(policy.blockedMerchants || '[]')
  if (blockedMerchants.length > 0 && blockedMerchants.includes(transaction.merchantId)) {
    return { approved: false, reason: 'Merchant is blocked' }
  }

  // 4. If allowedMerchants is non-empty, is merchant in it?
  const allowedMerchants: string[] = JSON.parse(policy.allowedMerchants || '[]')
  if (allowedMerchants.length > 0 && !allowedMerchants.includes(transaction.merchantId)) {
    return { approved: false, reason: 'Merchant is not in allowed list' }
  }

  // 5. If allowedNetworks is non-empty, is network allowed?
  const allowedNetworks: string[] = JSON.parse(policy.allowedNetworks || '[]')
  if (allowedNetworks.length > 0 && !allowedNetworks.includes(transaction.network)) {
    return { approved: false, reason: 'Network is not allowed' }
  }

  // 6. If allowedTokens is non-empty, is token allowed?
  const allowedTokens: string[] = JSON.parse(policy.allowedTokens || '[]')
  if (allowedTokens.length > 0 && !allowedTokens.includes(transaction.token)) {
    return { approved: false, reason: 'Token is not allowed' }
  }

  // 7. Is amount > singleTxLimitUsdc?
  if (transaction.amountUsdc > policy.singleTxLimitUsdc) {
    return { approved: false, reason: 'Amount exceeds single transaction limit' }
  }

  // 8. Would dailySpend + amount exceed dailyLimitUsdc?
  if (dailySpendSoFar + transaction.amountUsdc > policy.dailyLimitUsdc) {
    return { approved: false, reason: 'Daily spending limit would be exceeded' }
  }

  // 9. Would monthlySpend + amount exceed monthlyLimitUsdc?
  if (monthlySpendSoFar + transaction.amountUsdc > policy.monthlyLimitUsdc) {
    return { approved: false, reason: 'Monthly spending limit would be exceeded' }
  }

  // 10. Is amount > humanApprovalAboveUsdc?
  if (transaction.amountUsdc > policy.humanApprovalAboveUsdc) {
    return { approved: true, requiresApproval: true, reason: 'Amount requires human approval' }
  }

  // 11. Otherwise -> approved
  return { approved: true }
}
