import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create admin user
  const adminPasswordHash = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@agenttab.io',
      name: 'Admin',
      passwordHash: adminPasswordHash,
      userType: 'admin',
      status: 'active',
      kycStatus: 'verified',
    },
  })
  console.log(`Created admin user: ${admin.email}`)

  // Create Alice
  const alicePasswordHash = await bcrypt.hash('password123', 10)
  const alice = await prisma.user.create({
    data: {
      email: 'alice@example.com',
      name: 'Alice Johnson',
      passwordHash: alicePasswordHash,
      userType: 'user',
      status: 'active',
      kycStatus: 'verified',
    },
  })
  console.log(`Created user: ${alice.email}`)

  // Create Alice's agent
  const aliceAgent = await prisma.agent.create({
    data: {
      userId: alice.id,
      name: "Alice's Shopping Agent",
      description: 'Handles online shopping and subscription payments',
      status: 'active',
      bnplEnabled: true,
    },
  })
  console.log(`Created agent: ${aliceAgent.name}`)

  // Create Alice's agent policy
  await prisma.agentPolicy.create({
    data: {
      agentId: aliceAgent.id,
      dailyLimitUsdc: 100,
      monthlyLimitUsdc: 1000,
      singleTxLimitUsdc: 50,
      humanApprovalAboveUsdc: 25,
      allowedNetworks: JSON.stringify(['base', 'ethereum']),
      allowedTokens: JSON.stringify(['USDC']),
      allowedCategories: JSON.stringify(['shopping', 'subscriptions']),
      allowedMerchants: JSON.stringify([]),
      blockedMerchants: JSON.stringify([]),
      autoPayEnabled: true,
    },
  })
  console.log(`Created policy for: ${aliceAgent.name}`)

  // Create Alice's credit account
  await prisma.creditAccount.create({
    data: {
      userId: alice.id,
      creditType: 'standard',
      creditLimitUsdc: 500,
      outstandingBalanceUsdc: 0,
      availableCreditUsdc: 500,
      billingCycle: 'monthly',
      status: 'active',
    },
  })
  console.log(`Created credit account for: ${alice.email}`)

  // Create Bob
  const bobPasswordHash = await bcrypt.hash('password123', 10)
  const bob = await prisma.user.create({
    data: {
      email: 'bob@example.com',
      name: 'Bob Smith',
      passwordHash: bobPasswordHash,
      userType: 'user',
      status: 'active',
      kycStatus: 'verified',
    },
  })
  console.log(`Created user: ${bob.email}`)

  // Create Bob's agent
  const bobAgent = await prisma.agent.create({
    data: {
      userId: bob.id,
      name: "Bob's Research Agent",
      description: 'Accesses research APIs and data services',
      status: 'active',
      bnplEnabled: true,
    },
  })
  console.log(`Created agent: ${bobAgent.name}`)

  // Create Bob's agent policy
  await prisma.agentPolicy.create({
    data: {
      agentId: bobAgent.id,
      dailyLimitUsdc: 50,
      monthlyLimitUsdc: 500,
      singleTxLimitUsdc: 25,
      humanApprovalAboveUsdc: 10,
      allowedNetworks: JSON.stringify(['base']),
      allowedTokens: JSON.stringify(['USDC']),
      allowedCategories: JSON.stringify(['research', 'data']),
      allowedMerchants: JSON.stringify([]),
      blockedMerchants: JSON.stringify([]),
      autoPayEnabled: true,
    },
  })
  console.log(`Created policy for: ${bobAgent.name}`)

  // Create Bob's credit account
  await prisma.creditAccount.create({
    data: {
      userId: bob.id,
      creditType: 'standard',
      creditLimitUsdc: 300,
      outstandingBalanceUsdc: 0,
      availableCreditUsdc: 300,
      billingCycle: 'monthly',
      status: 'active',
    },
  })
  console.log(`Created credit account for: ${bob.email}`)

  // Create Merchant user
  const merchantPasswordHash = await bcrypt.hash('merchant123', 10)
  const merchantUser = await prisma.user.create({
    data: {
      email: 'merchant@weatherapi.com',
      name: 'Weather API Inc.',
      passwordHash: merchantPasswordHash,
      userType: 'merchant',
      status: 'active',
      kycStatus: 'verified',
    },
  })
  console.log(`Created merchant user: ${merchantUser.email}`)

  // Create Merchant
  const merchant = await prisma.merchant.create({
    data: {
      name: 'Premium Weather API',
      website: 'https://weatherapi.com',
      ownerUserId: merchantUser.id,
      status: 'active',
      category: 'data',
      riskScore: 0.1,
    },
  })
  console.log(`Created merchant: ${merchant.name}`)

  // Create Merchant Endpoint
  await prisma.merchantEndpoint.create({
    data: {
      merchantId: merchant.id,
      method: 'GET',
      url: '/api/demo/premium-weather',
      routePattern: '/api/demo/premium-weather',
      description: 'Get premium weather forecast data',
      priceUsdc: 0.05,
      network: 'base',
      token: 'USDC',
      bnplAccepted: true,
      status: 'active',
    },
  })
  console.log(`Created merchant endpoint: GET /api/demo/premium-weather`)

  console.log('Seeding complete!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
