"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api } from "@/lib/api-client"

interface MerchantProfile {
  id: string
  name: string
  webhookUrl: string | null
  webhookSecret: string | null
}

export default function ApiKeysPage() {
  const queryClient = useQueryClient()
  const [webhookUrl, setWebhookUrl] = useState("")
  const [webhookSecret, setWebhookSecret] = useState("")
  const [showSecret, setShowSecret] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["merchant-profile"],
    queryFn: async () => {
      const result = await api.get<{ merchant: MerchantProfile }>("/api/merchant/profile")
      if (result.merchant) {
        setWebhookUrl(result.merchant.webhookUrl || "")
        setWebhookSecret(result.merchant.webhookSecret || "")
      }
      return result
    },
  })

  const updateProfile = useMutation({
    mutationFn: (body: { webhookUrl: string; webhookSecret: string }) =>
      api.patch("/api/merchant/profile", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["merchant-profile"] })
    },
  })

  const merchant = data?.merchant

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    updateProfile.mutate({ webhookUrl, webhookSecret })
  }

  function generateSecret() {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    const newSecret = Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("")
    setWebhookSecret(newSecret)
  }

  function maskSecret(secret: string) {
    if (!secret) return ""
    return `••••••••${secret.slice(-4)}`
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">API Keys & Webhooks</h1>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Webhook Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <Input
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://your-app.com/webhooks/agenttab"
                />
              </div>

              <div className="space-y-2">
                <Label>Webhook Secret</Label>
                <div className="flex gap-2">
                  <Input
                    type={showSecret ? "text" : "password"}
                    value={showSecret ? webhookSecret : maskSecret(webhookSecret)}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    placeholder="Your webhook secret"
                    readOnly={!showSecret}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowSecret(!showSecret)}
                  >
                    {showSecret ? "Hide" : "Show"}
                  </Button>
                  <Button type="button" variant="outline" onClick={generateSecret}>
                    Regenerate
                  </Button>
                </div>
              </div>

              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending ? "Saving..." : "Save Webhook Settings"}
              </Button>

              {updateProfile.isSuccess && (
                <p className="text-sm text-green-600">Settings saved successfully.</p>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Merchant Info</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Merchant ID</span>
              <span className="font-mono text-slate-900">{merchant?.id || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Name</span>
              <span className="text-slate-900">{merchant?.name || "-"}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
