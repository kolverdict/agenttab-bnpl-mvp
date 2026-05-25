import Link from "next/link"

export default function DocsPage() {
  return (
    <>
      <section className="bg-slate-950 text-white py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400 mb-6">
            Documentation
          </p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Getting started
          </h1>
          <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
            Everything you need to integrate AgentTab into your AI agents or API services.
          </p>
        </div>
      </section>

      <section className="py-24 md:py-32 bg-white">
        <div className="max-w-4xl mx-auto px-6 space-y-16">
          {/* Installation */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Installation</h2>
            <p className="text-slate-600 mb-4">Install the AgentTab SDK from npm:</p>
            <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono">npm install @agenttab/sdk</pre>
            </div>
          </div>

          {/* Quick Start */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Quick start</h2>
            <p className="text-slate-600 mb-4">
              Wrap your HTTP client with the AgentTab SDK to automatically handle 402 Payment Required responses:
            </p>
            <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`import { AgentTabClient } from '@agenttab/sdk'

const client = new AgentTabClient({
  agentId: 'your-agent-id',
  apiKey: process.env.AGENTTAB_API_KEY,
  baseUrl: 'https://api.agenttab.com',
})

// Make requests as usual - 402 responses handled automatically
const response = await client.fetch('https://api.example.com/data')
console.log(response.data)`}</pre>
            </div>
          </div>

          {/* Configuration */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Configuration</h2>
            <p className="text-slate-600 mb-4">
              Configure spending policies and limits for your agent:
            </p>
            <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`const client = new AgentTabClient({
  agentId: 'your-agent-id',
  apiKey: process.env.AGENTTAB_API_KEY,
  // Optional: override policy for this client instance
  maxSingleTransaction: 10.0,  // USDC
  allowedNetworks: ['base'],
  autoApprove: true,
})`}</pre>
            </div>
          </div>

          {/* API Reference */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">API reference</h2>
            <p className="text-slate-600 mb-6">Core API endpoints:</p>
            <div className="space-y-3">
              {[
                { method: "POST", path: "/api/x402/handle-payment-required", desc: "Process a 402 payment" },
                { method: "GET", path: "/api/agents", desc: "List your agents" },
                { method: "POST", path: "/api/agents", desc: "Create a new agent" },
                { method: "GET", path: "/api/transactions", desc: "List transactions" },
                { method: "GET", path: "/api/credit", desc: "Get credit account info" },
                { method: "POST", path: "/api/repayments", desc: "Make a repayment" },
                { method: "GET", path: "/api/merchant/endpoints", desc: "List merchant endpoints" },
                { method: "POST", path: "/api/merchant/endpoints", desc: "Create a paid endpoint" },
              ].map((endpoint) => (
                <div
                  key={endpoint.path}
                  className="flex items-center gap-4 border border-slate-200 p-4"
                >
                  <span className="inline-flex items-center justify-center rounded bg-slate-100 px-2 py-1 text-xs font-mono font-bold text-slate-700 min-w-[50px]">
                    {endpoint.method}
                  </span>
                  <span className="font-mono text-sm text-slate-900">{endpoint.path}</span>
                  <span className="text-sm text-slate-500 ml-auto">{endpoint.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Authentication */}
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Authentication</h2>
            <p className="text-slate-600 mb-4">
              All API requests require a Bearer token in the Authorization header:
            </p>
            <div className="bg-slate-900 rounded-lg p-6 overflow-x-auto">
              <pre className="text-sm text-slate-300 font-mono whitespace-pre">{`curl -X GET https://api.agenttab.com/api/agents \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json"`}</pre>
            </div>
            <p className="mt-4 text-slate-600">
              Get your API key from the{" "}
              <Link href="/dashboard" className="text-slate-900 underline">
                dashboard settings
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
