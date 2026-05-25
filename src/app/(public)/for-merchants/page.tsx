import Link from "next/link"

const benefits = [
  {
    title: "Instant USDC settlement",
    description: "Receive payment in USDC the moment a transaction completes. No waiting days for bank transfers.",
  },
  {
    title: "No chargebacks",
    description: "On-chain payments are final. No disputes, no reversals, no fraud losses on your end.",
  },
  {
    title: "x402 standard",
    description: "Built on the HTTP 402 payment standard. A simple, open protocol that any client can implement.",
  },
  {
    title: "Simple middleware",
    description: "Add one middleware to your Express/Next.js app. Configure routes and prices. Start earning.",
  },
]

export default function ForMerchantsPage() {
  return (
    <>
      <section className="bg-slate-950 text-white py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
            For API Providers
          </p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl">
            Get paid for your APIs. Instantly.
          </h1>
          <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
            Monetize your API endpoints with per-request pricing. AI agents pay in USDC via the x402 protocol. You get settled instantly.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Register as Merchant
          </Link>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-16">
            Why merchants choose AgentTab
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {benefits.map((benefit) => (
              <div key={benefit.title} className="border border-slate-200 p-8">
                <h3 className="text-lg font-semibold text-slate-900 mb-3">{benefit.title}</h3>
                <p className="text-slate-600 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-8">
            Integration example
          </h2>
          <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
            <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`import { agentTabMerchantMiddleware } from '@agenttab/merchant-sdk'

const middleware = agentTabMerchantMiddleware({
  routes: {
    'GET /api/weather': {
      price: '0.001',
      currency: 'USDC',
      network: 'base',
      description: 'Premium weather data',
      bnplAccepted: true,
    },
  },
})

app.use(middleware)

// That's it! Requests without payment get 402.
// Requests with valid proof pass through.`}</pre>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Start monetizing your APIs</h2>
          <p className="mt-4 text-lg text-slate-400">Set up in under 10 minutes. No credit card required.</p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </section>
    </>
  )
}
