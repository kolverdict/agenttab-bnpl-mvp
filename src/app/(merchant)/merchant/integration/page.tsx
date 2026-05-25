export default function IntegrationPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">Integration Guide</h1>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">Express Middleware</h2>
        <p className="text-slate-600 text-sm">
          Add the AgentTab middleware to your Express app to monetize your API endpoints:
        </p>
        <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
          <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`import express from 'express'
import { agentTabMerchantMiddleware } from '@agenttab/merchant-sdk'

const app = express()

const paywall = agentTabMerchantMiddleware({
  routes: {
    'GET /api/weather': {
      price: '0.001',
      currency: 'USDC',
      network: 'base',
      description: 'Premium weather data',
      bnplAccepted: true,
    },
    'POST /api/analyze': {
      price: '0.01',
      currency: 'USDC',
      network: 'base',
      description: 'AI analysis endpoint',
      bnplAccepted: true,
    },
  },
})

app.use(paywall)

app.get('/api/weather', (req, res) => {
  res.json({ temperature: 72, conditions: 'sunny' })
})

app.listen(3000)`}</pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">Testing with curl</h2>
        <p className="text-slate-600 text-sm">
          Test your protected endpoint to verify the 402 response:
        </p>
        <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
          <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`# Without payment - returns 402
curl -i http://localhost:3000/api/weather

# Response:
# HTTP/1.1 402 Payment Required
# Content-Type: application/json
#
# {
#   "statusCode": 402,
#   "paymentRequired": {
#     "price": "0.001",
#     "currency": "USDC",
#     "network": "base",
#     "description": "Premium weather data",
#     "bnplAccepted": true
#   }
# }

# With payment proof - passes through
curl -i http://localhost:3000/api/weather \\
  -H "X-Payment: proof_abc123"`}</pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">Webhook Configuration</h2>
        <p className="text-slate-600 text-sm">
          Configure webhooks to receive real-time payment notifications. Set your webhook URL and secret in the API Keys page.
        </p>
        <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
          <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`// Webhook payload example
{
  "event": "payment.received",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "data": {
    "transactionId": "tx_abc123",
    "amount": "0.001",
    "currency": "USDC",
    "network": "base",
    "endpoint": "/api/weather"
  }
}

// Verify webhook signature
import { createHmac } from 'crypto'

function verifySignature(body: string, signature: string, secret: string) {
  const expected = createHmac('sha256', secret)
    .update(body)
    .digest('hex')
  return signature === expected
}`}</pre>
        </div>
      </section>
    </div>
  )
}
