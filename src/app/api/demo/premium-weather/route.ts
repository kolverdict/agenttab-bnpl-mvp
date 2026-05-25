import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const paymentHeader = req.headers.get('x-payment')

  const paymentRequirement = {
    price: '0.05',
    currency: 'USDC',
    network: 'base',
    receiver: '0x1234567890abcdef1234567890abcdef12345678demo',
    description: 'Premium Weather API - Current conditions',
    bnplAccepted: true,
  }

  if (!paymentHeader) {
    return NextResponse.json(
      {
        statusCode: 402,
        ...paymentRequirement,
      },
      {
        status: 402,
        headers: {
          'X-Payment-Required': JSON.stringify(paymentRequirement),
        },
      }
    )
  }

  // Verify payment proof structure
  try {
    const proof = JSON.parse(paymentHeader)
    if (!proof.transactionId) {
      return NextResponse.json(
        { error: 'Invalid payment proof: missing transactionId' },
        { status: 402, headers: { 'X-Payment-Required': JSON.stringify(paymentRequirement) } }
      )
    }
  } catch {
    return NextResponse.json(
      { error: 'Invalid payment proof format' },
      { status: 402, headers: { 'X-Payment-Required': JSON.stringify(paymentRequirement) } }
    )
  }

  return NextResponse.json({
    location: 'San Francisco, CA',
    temperature: 68,
    conditions: 'Partly Cloudy',
    humidity: 55,
    wind: '12 mph NW',
    forecast: [
      { day: 'Tomorrow', high: 72, low: 58, conditions: 'Sunny' },
      { day: 'Wednesday', high: 65, low: 54, conditions: 'Foggy' },
      { day: 'Thursday', high: 70, low: 56, conditions: 'Clear' },
    ],
  })
}
