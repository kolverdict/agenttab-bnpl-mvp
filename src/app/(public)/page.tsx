import Link from "next/link"
import { Check } from "lucide-react"

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative bg-slate-950 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-950 to-slate-950" />
        <div className="relative max-w-7xl mx-auto px-6 py-32 md:py-40">
          <div className="max-w-3xl">
            <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
              Buy now, pay later for machines
            </p>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]">
              Pay-later rails<br />for AI agents.
            </h1>
            <p className="mt-8 text-lg md:text-xl text-slate-300 max-w-xl leading-relaxed">
              AgentTab gives your AI agents a credit line. They call APIs, we handle payment. You settle later.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Get Started
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-md border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-900 transition-colors"
              >
                View Demo
              </Link>
            </div>
          </div>
          <div className="absolute right-0 top-1/2 -translate-y-1/2 hidden lg:block">
            <div className="w-96 h-96 rounded-full bg-gradient-to-br from-slate-800/50 to-transparent blur-3xl" />
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-widest text-slate-500 mb-4">The flow</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              Three steps. Zero friction.
            </h2>
          </div>
          <div className="mt-16 grid md:grid-cols-3 gap-12">
            <div className="relative">
              <div className="text-6xl font-bold text-slate-100 mb-4">01</div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Agent hits HTTP 402</h3>
              <p className="text-slate-600 leading-relaxed">
                Your agent encounters a paid API endpoint. The server responds with a 402 Payment Required and a price header.
              </p>
            </div>
            <div className="relative">
              <div className="text-6xl font-bold text-slate-100 mb-4">02</div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">AgentTab evaluates and pays</h3>
              <p className="text-slate-600 leading-relaxed">
                Policy engine checks limits. Credit engine approves. Payment executes instantly. Your agent gets its response.
              </p>
            </div>
            <div className="relative">
              <div className="text-6xl font-bold text-slate-100 mb-4">03</div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">You settle later</h3>
              <p className="text-slate-600 leading-relaxed">
                View all charges in your dashboard. Reconcile. Repay on your schedule. Full audit trail, always.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 md:py-32 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-widest text-slate-500 mb-4">Capabilities</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              Built for autonomous commerce
            </h2>
          </div>
          <div className="mt-16 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: "Credit Lines for Agents",
                description: "Configurable credit limits per agent. Set daily, weekly, or per-transaction caps.",
              },
              {
                title: "Policy Engine",
                description: "Granular controls: merchant allowlists, spend caps, approval workflows, network restrictions.",
              },
              {
                title: "x402 Native",
                description: "Built for the HTTP 402 payment standard. Agents negotiate and pay without human intervention.",
              },
              {
                title: "Real-time Ledger",
                description: "Every charge tracked, audited, reconciled. Double-entry bookkeeping for machine transactions.",
              },
              {
                title: "Multi-Agent Support",
                description: "Manage dozens of agents from one dashboard. Individual policies, shared credit, unified billing.",
              },
              {
                title: "Merchant Settlement",
                description: "Instant USDC settlement for API providers. No chargebacks, no disputes, no waiting.",
              },
            ].map((feature) => (
              <div key={feature.title} className="border border-slate-200 bg-white p-8">
                <h3 className="text-base font-semibold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium uppercase tracking-widest text-slate-500 mb-4">Pricing</p>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              Start free. Scale as you grow.
            </h2>
          </div>
          <div className="mt-16 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                name: "Free",
                price: "$0",
                period: "/mo",
                features: ["1 agent", "$50 credit line", "Basic policy engine", "Community support"],
                cta: "Get Started",
                featured: false,
              },
              {
                name: "Developer",
                price: "$19",
                period: "/mo",
                features: ["5 agents", "$500 credit line", "Full policy engine", "Email support", "API analytics"],
                cta: "Get Started",
                featured: false,
              },
              {
                name: "Team",
                price: "$99",
                period: "/mo",
                features: ["25 agents", "$5,000 credit line", "Approval workflows", "Priority support", "Audit logs", "SSO"],
                cta: "Get Started",
                featured: true,
              },
              {
                name: "Enterprise",
                price: "Custom",
                period: "",
                features: ["Unlimited agents", "Custom credit limits", "Dedicated support", "SLA guarantee", "On-premise option", "Custom integrations"],
                cta: "Contact Sales",
                featured: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`border p-8 flex flex-col ${
                  tier.featured
                    ? "border-slate-900 ring-1 ring-slate-900"
                    : "border-slate-200"
                }`}
              >
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">{tier.name}</h3>
                <div className="mt-4 flex items-baseline">
                  <span className="text-4xl font-bold tracking-tight text-slate-900">{tier.price}</span>
                  <span className="text-sm text-slate-500 ml-1">{tier.period}</span>
                </div>
                <ul className="mt-8 space-y-3 flex-1">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-slate-900 mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`mt-8 inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
                    tier.featured
                      ? "bg-slate-900 text-white hover:bg-slate-800"
                      : "border border-slate-200 text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {tier.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 md:py-32 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
            Ready to let your agents buy now?
          </h2>
          <p className="mt-4 text-lg text-slate-400 max-w-lg mx-auto">
            Set up credit lines in minutes. Your agents start transacting immediately.
          </p>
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
