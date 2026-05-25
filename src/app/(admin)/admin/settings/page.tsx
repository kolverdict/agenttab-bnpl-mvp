"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function AdminSettingsPage() {
  const [defaultCreditLimit, setDefaultCreditLimit] = useState("500")
  const [defaultDailyLimit, setDefaultDailyLimit] = useState("100")
  const [defaultMonthlyLimit, setDefaultMonthlyLimit] = useState("1000")
  const [saved, setSaved] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Default Credit Limits</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Default Credit Limit (USDC)</Label>
              <Input
                type="number"
                step="1"
                value={defaultCreditLimit}
                onChange={(e) => setDefaultCreditLimit(e.target.value)}
              />
              <p className="text-xs text-slate-500">Applied to new user accounts</p>
            </div>

            <div className="space-y-2">
              <Label>Default Daily Limit (USDC)</Label>
              <Input
                type="number"
                step="1"
                value={defaultDailyLimit}
                onChange={(e) => setDefaultDailyLimit(e.target.value)}
              />
              <p className="text-xs text-slate-500">Default per-agent daily spending cap</p>
            </div>

            <div className="space-y-2">
              <Label>Default Monthly Limit (USDC)</Label>
              <Input
                type="number"
                step="1"
                value={defaultMonthlyLimit}
                onChange={(e) => setDefaultMonthlyLimit(e.target.value)}
              />
              <p className="text-xs text-slate-500">Default per-agent monthly spending cap</p>
            </div>

            <Button type="submit">Save Settings</Button>

            {saved && (
              <p className="text-sm text-green-600">Settings saved successfully.</p>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Payment processing</span>
              <Badge className="bg-green-100 text-green-800">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Credit engine</span>
              <Badge className="bg-green-100 text-green-800">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Policy engine</span>
              <Badge className="bg-green-100 text-green-800">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Webhook dispatcher</span>
              <Badge className="bg-green-100 text-green-800">Active</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${className}`}>
      {children}
    </span>
  )
}
