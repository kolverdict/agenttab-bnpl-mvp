import Link from "next/link"
import { Check } from "lucide-react"

const tiers = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    description: "Perfect for experimenting with AI agent payments.",
    features: [
      "1 agent",
      "$50 credit line",
      "Basic policy engine",
      "Community support",
      "Standard settlement",
      "Basic analytics",
    ],
    cta: "Get Started",
    featured: false,
  },
  {
    name: "Developer",
    price: "$19",
    period: "/mo",
    description: "For developers building production AI agents.",
    features: [
      "5 agents",
      "$500 credit line",
      "Full policy engine",
      "Email support",
      "API analytics",
      "Webhook notifications",
      "Priority settlement",
    ],
    cta: "Get Started",
    featured: false,
  },
  {
    name: "Team",
    price: "$99",
    period: "/mo",
    description: "For teams managing multiple AI agents at scale.",
    features: [
      "25 agents",
      "$5,000 credit line",
      "Approval workflows",
      "Priority support",
      "Full audit logs",
      "SSO integration",
      "Custom policies",
      "Shared credit pools",
    ],
    cta: "Get Started",
    featured: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For organizations with advanced requirements.",
    features: [
      "Unlimited agents",
      "Custom credit limits",
      "Dedicated support",
      "SLA guarantee",
      "On-premise option",
      "Custom integrations",
      "Dedicated account manager",
      "Volume discounts",
    ],
    cta: "Contact Sales",
    featured: false,
  },
]

export default function PricingPage() {
  return (
    <>
      <section className="bg-slate-950 text-white py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
            Pricing
          </p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Start free. Scale as you grow.
          </h1>
          <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
            Simple, transparent pricing. No hidden fees. Pay only for what you use beyond the free tier.
          </p>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={`border p-8 flex flex-col ${
                  tier.featured
                    ? "border-slate-900 ring-1 ring-slate-900"
                    : "border-slate-200"
                }`}
              >
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                  {tier.name}
                </h3>
                <div className="mt-4 flex items-baseline">
                  <span className="text-4xl font-bold tracking-tight text-slate-900">
                    {tier.price}
                  </span>
                  <span className="text-sm text-slate-500 ml-1">{tier.period}</span>
                </div>
                <p className="mt-3 text-sm text-slate-600">{tier.description}</p>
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

      <section className="py-24 md:py-32 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-12">
            Feature comparison
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 pr-4 font-medium text-slate-900">Feature</th>
                  <th className="text-center py-3 px-4 font-medium text-slate-900">Free</th>
                  <th className="text-center py-3 px-4 font-medium text-slate-900">Developer</th>
                  <th className="text-center py-3 px-4 font-medium text-slate-900">Team</th>
                  <th className="text-center py-3 px-4 font-medium text-slate-900">Enterprise</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Agents", "1", "5", "25", "Unlimited"],
                  ["Credit line", "$50", "$500", "$5,000", "Custom"],
                  ["Policy engine", "Basic", "Full", "Full", "Full + Custom"],
                  ["Approval workflows", "-", "-", "Yes", "Yes"],
                  ["SSO", "-", "-", "Yes", "Yes"],
                  ["Audit logs", "7 days", "30 days", "1 year", "Unlimited"],
                  ["Support", "Community", "Email", "Priority", "Dedicated"],
                  ["Webhooks", "-", "Yes", "Yes", "Yes"],
                  ["SLA", "-", "-", "99.9%", "99.99%"],
                ].map(([feature, ...values]) => (
                  <tr key={feature} className="border-b border-slate-100">
                    <td className="py-3 pr-4 text-slate-700">{feature}</td>
                    {values.map((val, i) => (
                      <td key={i} className="text-center py-3 px-4 text-slate-600">
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  )
}
