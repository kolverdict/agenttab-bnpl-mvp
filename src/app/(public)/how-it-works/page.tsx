import Link from "next/link"

const steps = [
  {
    number: "01",
    title: "Agent hits API",
    description:
      "Your AI agent makes a request to a paid API endpoint. The service is protected by the x402 payment standard.",
  },
  {
    number: "02",
    title: "Gets HTTP 402",
    description:
      "The server responds with 402 Payment Required, including price, currency, network, and payment address in the response body.",
  },
  {
    number: "03",
    title: "SDK intercepts",
    description:
      "The AgentTab SDK automatically detects the 402 response and initiates the payment flow without any human intervention.",
  },
  {
    number: "04",
    title: "Policy check",
    description:
      "The policy engine evaluates the transaction against configured limits: daily caps, single-transaction maximums, merchant allowlists, and network restrictions.",
  },
  {
    number: "05",
    title: "Credit check",
    description:
      "The credit engine verifies available credit on the user's account. If approved, the amount is reserved against the credit line.",
  },
  {
    number: "06",
    title: "Payment executes",
    description:
      "USDC payment is executed on-chain (Base network). The merchant receives instant settlement with no chargebacks.",
  },
  {
    number: "07",
    title: "Retry with proof",
    description:
      "The SDK retries the original request with a payment proof header. The merchant verifies the proof and serves the response.",
  },
  {
    number: "08",
    title: "Response delivered",
    description:
      "Your agent receives the API response as if the payment never happened. The full transaction is logged in your audit trail.",
  },
]

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-slate-950 text-white py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
            How it works
          </p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            The x402 BNPL flow
          </h1>
          <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
            From request to response in milliseconds. Your agents pay for APIs on credit, and you settle later.
          </p>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-8">
            {steps.map((step) => (
              <div key={step.number} className="border border-slate-200 p-8">
                <div className="text-5xl font-bold text-slate-100 mb-4">{step.number}</div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-slate-600 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-12">Visual Flow</h2>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 overflow-x-auto">
            {["Agent", "402 Response", "AgentTab SDK", "Policy Engine", "Credit Engine", "Payment", "Retry + Proof", "API Response"].map(
              (label, i) => (
                <div key={label} className="flex items-center gap-4 shrink-0">
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">
                      {i + 1}
                    </div>
                    <span className="mt-2 text-xs text-slate-600 text-center max-w-[80px]">{label}</span>
                  </div>
                  {i < 7 && <div className="hidden md:block w-8 h-px bg-slate-300" />}
                </div>
              )
            )}
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Ready to get started?</h2>
          <p className="mt-4 text-lg text-slate-400">Set up your first agent in under 5 minutes.</p>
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
