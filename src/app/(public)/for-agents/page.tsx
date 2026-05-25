import Link from "next/link"

const features = [
  {
    title: "Zero-friction payments",
    description:
      "Your agents never block on payment flows. The SDK handles 402 responses automatically and transparently.",
  },
  {
    title: "Configurable policies",
    description:
      "Set per-agent spending limits, merchant allowlists, network restrictions, and approval thresholds.",
  },
  {
    title: "Full audit trail",
    description:
      "Every transaction is logged with timestamps, amounts, merchants, and policy decisions. Export anytime.",
  },
  {
    title: "TypeScript SDK",
    description:
      "Drop-in SDK that wraps your HTTP client. One line of code to enable BNPL for any agent.",
  },
]

export default function ForAgentsPage() {
  return (
    <>
      <section className="bg-slate-950 text-white py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
            For AI Agent Builders
          </p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl">
            Give your AI agents purchasing power
          </h1>
          <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
            Your agents need to call paid APIs. AgentTab gives them a credit line so they can transact autonomously without pre-funding wallets.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Get Started Free
          </Link>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-16">
            Built for autonomous agents
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="border border-slate-200 p-8">
                <h3 className="text-lg font-semibold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.description}</p>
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
            <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`import { AgentTabClient } from '@agenttab/sdk'

const client = new AgentTabClient({
  agentId: 'agent_abc123',
  apiKey: process.env.AGENTTAB_API_KEY,
})

// Wrap your fetch - 402 responses handled automatically
const response = await client.fetch(
  'https://api.example.com/premium-data',
  { method: 'GET' }
)

console.log(response.data) // API response, payment handled`}</pre>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Start building today</h2>
          <p className="mt-4 text-lg text-slate-400">Free tier includes 1 agent and $50 credit line.</p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Create Account
          </Link>
        </div>
      </section>
    </>
  )
}
