import Link from "next/link"

const features = [
  {
    title: "Multi-agent management",
    description:
      "Deploy and manage dozens of AI agents from a single dashboard. Individual configurations, centralized control.",
  },
  {
    title: "Shared credit lines",
    description:
      "Allocate a single credit line across your team. Set per-agent sub-limits while maintaining a unified account.",
  },
  {
    title: "Approval workflows",
    description:
      "Configure human-in-the-loop approvals for high-value transactions. Get notified, approve or reject in seconds.",
  },
  {
    title: "Unified billing",
    description:
      "One invoice for all your agents. Clear breakdown by agent, merchant, and time period. Export to your accounting tools.",
  },
]

export default function ForTeamsPage() {
  return (
    <>
      <section className="bg-slate-950 text-white py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
            For Teams & Businesses
          </p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl">
            Manage agent spending across your organization
          </h1>
          <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
            Scale your AI operations with centralized spending controls, approval workflows, and unified billing for all your agents.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
          >
            Start Team Plan
          </Link>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-16">
            Enterprise-grade agent management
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
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-4">
            Trusted by teams building with AI
          </h2>
          <p className="text-slate-600 max-w-xl mx-auto leading-relaxed">
            From startups to enterprises, teams use AgentTab to give their AI agents spending power while maintaining full oversight and control.
          </p>
          <div className="mt-16 grid md:grid-cols-3 gap-12">
            <div>
              <div className="text-4xl font-bold text-slate-900">99.9%</div>
              <p className="mt-2 text-sm text-slate-600">Uptime SLA</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-slate-900">&lt;200ms</div>
              <p className="mt-2 text-sm text-slate-600">Payment latency</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-slate-900">$0</div>
              <p className="mt-2 text-sm text-slate-600">Fraud losses</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Scale your AI operations</h2>
          <p className="mt-4 text-lg text-slate-400">Team plan starts at $99/mo for up to 25 agents.</p>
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
