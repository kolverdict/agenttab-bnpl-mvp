#!/usr/bin/env npx tsx
/**
 * AgentTab End-to-End Demo Script
 *
 * Demonstrates the full BNPL payment flow:
 * Agent -> 402 -> AgentTab -> Payment -> Response
 *
 * Usage: npx tsx scripts/demo.ts
 * Requires: Local server running at http://localhost:3000
 */

const BASE_URL = 'http://localhost:3000'

async function demo() {
  console.log('=== AgentTab End-to-End Demo ===\n')

  // Step 1: Register a test user
  console.log('Step 1: Registering a test user...')
  const email = `demo-${Date.now()}@example.com`
  const password = 'demo-password-123'

  const registerRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name: 'Demo User' }),
  })

  if (!registerRes.ok) {
    const err = await registerRes.json()
    throw new Error(`Registration failed: ${JSON.stringify(err)}`)
  }

  const registerData = await registerRes.json()
  console.log(`  User registered: ${registerData.user?.id || 'success'}\n`)

  // Step 2: Login to get a JWT token
  console.log('Step 2: Logging in to get JWT token...')
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!loginRes.ok) {
    const err = await loginRes.json()
    throw new Error(`Login failed: ${JSON.stringify(err)}`)
  }

  const loginData = await loginRes.json()
  const token = loginData.token
  console.log(`  Token received: ${token.substring(0, 20)}...\n`)

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }

  // Step 3: Create an agent
  console.log('Step 3: Creating an agent...')
  const agentRes = await fetch(`${BASE_URL}/api/agents`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Demo Weather Agent',
      description: 'An agent that fetches premium weather data',
      bnplEnabled: true,
    }),
  })

  if (!agentRes.ok) {
    const err = await agentRes.json()
    throw new Error(`Agent creation failed: ${JSON.stringify(err)}`)
  }

  const agentData = await agentRes.json()
  const agentId = agentData.agent?.id || agentData.id
  console.log(`  Agent created: ${agentId}\n`)

  // Step 4: Create a test merchant
  console.log('Step 4: Creating a test merchant...')
  const merchantRes = await fetch(`${BASE_URL}/api/merchants`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Weather API Provider',
      domain: 'weather-api.example.com',
      walletAddress: '0x1234567890abcdef1234567890abcdef12345678demo',
    }),
  })

  let merchantId: string
  if (!merchantRes.ok) {
    // Merchant might already exist, try to use a default
    console.log('  (Using default merchant - creation may require admin)')
    merchantId = '0x1234567890abcdef1234567890abcdef12345678demo'
  } else {
    const merchantData = await merchantRes.json()
    merchantId = merchantData.merchant?.id || merchantData.id || '0x1234567890abcdef1234567890abcdef12345678demo'
    console.log(`  Merchant created: ${merchantId}`)
  }
  console.log('')

  // Step 5: Agent calls the premium weather API and gets 402
  console.log('Step 5: Calling premium weather API (expect 402)...')
  const weatherRes = await fetch(`${BASE_URL}/api/demo/premium-weather`)

  console.log(`  Status: ${weatherRes.status}`)
  if (weatherRes.status !== 402) {
    throw new Error(`Expected 402, got ${weatherRes.status}`)
  }

  // Step 6: Parse the payment requirement from the 402 response
  console.log('\nStep 6: Parsing payment requirement...')
  const paymentRequired = await weatherRes.json()
  const xPaymentHeader = weatherRes.headers.get('X-Payment-Required')
  console.log(`  Price: ${paymentRequired.price} ${paymentRequired.currency}`)
  console.log(`  Network: ${paymentRequired.network}`)
  console.log(`  Receiver: ${paymentRequired.receiver}`)
  console.log(`  Description: ${paymentRequired.description}`)
  console.log(`  BNPL Accepted: ${paymentRequired.bnplAccepted}`)
  console.log(`  X-Payment-Required header: ${xPaymentHeader ? 'present' : 'missing'}\n`)

  // Step 7: Call handle-payment-required to process the BNPL payment
  console.log('Step 7: Processing BNPL payment via AgentTab...')
  const paymentRes = await fetch(`${BASE_URL}/api/x402/handle-payment-required`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      agentId,
      merchantId,
      amountUsdc: parseFloat(paymentRequired.price),
      network: paymentRequired.network || 'base',
      token: paymentRequired.currency || 'USDC',
      idempotencyKey: `demo-${Date.now()}`,
      paymentRequirementHash: JSON.stringify(paymentRequired),
      resourceRequestHash: `${BASE_URL}/api/demo/premium-weather`,
    }),
  })

  const paymentData = await paymentRes.json()
  if (!paymentRes.ok || !paymentData.approved) {
    console.log(`  Payment response: ${JSON.stringify(paymentData)}`)
    throw new Error(`Payment not approved: ${paymentData.reason || paymentData.error || 'unknown'}`)
  }
  console.log(`  Payment approved! Transaction ID: ${paymentData.transactionId}`)
  console.log(`  Amount: ${paymentData.amountUsdc} USDC`)
  console.log(`  New balance: ${paymentData.newBalance} USDC\n`)

  // Step 8: Retry the weather API with x-payment header
  console.log('Step 8: Retrying weather API with payment proof...')
  const retryRes = await fetch(`${BASE_URL}/api/demo/premium-weather`, {
    headers: {
      'x-payment': JSON.stringify({
        transactionId: paymentData.transactionId,
        approved: true,
      }),
    },
  })

  if (!retryRes.ok) {
    throw new Error(`Weather retry failed: ${retryRes.status}`)
  }

  // Step 9: Show the weather data received
  console.log('\nStep 9: Weather data received!')
  const weatherData = await retryRes.json()
  console.log(`  Location: ${weatherData.location}`)
  console.log(`  Temperature: ${weatherData.temperature}F`)
  console.log(`  Conditions: ${weatherData.conditions}`)
  console.log(`  Humidity: ${weatherData.humidity}%`)
  console.log(`  Wind: ${weatherData.wind}`)
  console.log(`  Forecast:`)
  for (const day of weatherData.forecast) {
    console.log(`    ${day.day}: ${day.conditions} (${day.low}-${day.high}F)`)
  }
  console.log('')

  // Step 10: Check credit balance (should show debt)
  console.log('Step 10: Checking credit balance...')
  const balanceRes = await fetch(`${BASE_URL}/api/credit/balance`, {
    headers: authHeaders,
  })

  if (balanceRes.ok) {
    const balanceData = await balanceRes.json()
    console.log(`  Outstanding balance: ${balanceData.outstandingBalanceUsdc || balanceData.outstanding || 0} USDC`)
    console.log(`  Available credit: ${balanceData.availableCreditUsdc || balanceData.available || 'N/A'} USDC`)
  } else {
    console.log(`  (Balance endpoint returned ${balanceRes.status})`)
  }
  console.log('')

  // Step 11: Create a repayment
  console.log('Step 11: Making a repayment...')
  const repayRes = await fetch(`${BASE_URL}/api/credit/repay`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      amountUsdc: parseFloat(paymentRequired.price),
    }),
  })

  if (repayRes.ok) {
    const repayData = await repayRes.json()
    console.log(`  Repayment successful: ${JSON.stringify(repayData)}`)
  } else {
    const repayErr = await repayRes.json().catch(() => ({}))
    console.log(`  Repayment response (${repayRes.status}): ${JSON.stringify(repayErr)}`)
  }
  console.log('')

  // Step 12: Check balance again (should be reduced)
  console.log('Step 12: Checking balance after repayment...')
  const balanceRes2 = await fetch(`${BASE_URL}/api/credit/balance`, {
    headers: authHeaders,
  })

  if (balanceRes2.ok) {
    const balanceData2 = await balanceRes2.json()
    console.log(`  Outstanding balance: ${balanceData2.outstandingBalanceUsdc || balanceData2.outstanding || 0} USDC`)
    console.log(`  Available credit: ${balanceData2.availableCreditUsdc || balanceData2.available || 'N/A'} USDC`)
  } else {
    console.log(`  (Balance endpoint returned ${balanceRes2.status})`)
  }

  console.log('\n=== Demo Complete ===')
  console.log('The full AgentTab BNPL flow has been demonstrated:')
  console.log('  1. Agent encountered a 402 paywall')
  console.log('  2. AgentTab processed the payment on credit')
  console.log('  3. Agent accessed the premium resource')
  console.log('  4. User repaid the credit balance')
}

demo().catch((err) => {
  console.error('\nDemo failed:', err.message)
  process.exit(1)
})
