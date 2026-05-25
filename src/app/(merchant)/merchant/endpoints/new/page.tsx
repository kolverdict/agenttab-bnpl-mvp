"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api } from "@/lib/api-client"

export default function NewEndpointPage() {
  const router = useRouter()
  const [method, setMethod] = useState("GET")
  const [url, setUrl] = useState("")
  const [routePattern, setRoutePattern] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("")
  const [network, setNetwork] = useState("base")
  const [token, setToken] = useState("USDC")
  const [bnplAccepted, setBnplAccepted] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      await api.post("/api/merchant/endpoints", {
        method,
        url,
        routePattern,
        description,
        price: parseFloat(price),
        network,
        token,
        bnplAccepted,
      })
      router.push("/merchant/endpoints")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create endpoint")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Create Endpoint</h1>

      <Card>
        <CardHeader>
          <CardTitle>New Paid Endpoint</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label>HTTP Method</Label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label>URL</Label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.example.com/data"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Route Pattern (optional)</Label>
              <Input
                value={routePattern}
                onChange={(e) => setRoutePattern(e.target.value)}
                placeholder="/api/data/:id"
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Premium weather data endpoint"
              />
            </div>

            <div className="space-y-2">
              <Label>Price (USDC)</Label>
              <Input
                type="number"
                step="0.0001"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.01"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Network</Label>
                <select
                  value={network}
                  onChange={(e) => setNetwork(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="base">Base</option>
                  <option value="ethereum">Ethereum</option>
                  <option value="polygon">Polygon</option>
                  <option value="arbitrum">Arbitrum</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label>Token</Label>
                <select
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="USDC">USDC</option>
                  <option value="USDT">USDT</option>
                  <option value="DAI">DAI</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="bnplAccepted"
                checked={bnplAccepted}
                onChange={(e) => setBnplAccepted(e.target.checked)}
                className="rounded border-slate-300"
              />
              <Label htmlFor="bnplAccepted">Accept BNPL payments</Label>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating..." : "Create Endpoint"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
