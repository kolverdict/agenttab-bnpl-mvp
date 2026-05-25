"use client"

import { use } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api-client"
import { useState } from "react"

interface AgentDetail {
  id: string
  name: string
  description: string | null
  status: string
  apiKey: string
  createdAt: string
  policy: {
    dailyLimit: number
    perTransactionLimit: number
    monthlyLimit: number
    allowedNetworks: string[]
    allowedTokens: string[]
    merchantAllowlist: string[]
    merchantBlocklist: string[]
    requireApprovalAbove: number | null
  } | null
}

export default function AgentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const queryClient = useQueryClient()

  const { data: agent, isLoading } = useQuery({
    queryKey: ["agent", id],
    queryFn: () => api.get<AgentDetail>(`/api/agents/${id}`),
  })

  const [policyForm, setPolicyForm] = useState({
    dailyLimit: "",
    perTransactionLimit: "",
    monthlyLimit: "",
    allowedNetworks: "",
    allowedTokens: "",
    merchantAllowlist: "",
    merchantBlocklist: "",
    requireApprovalAbove: "",
  })

  const updatePolicy = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.patch(`/api/agents/${id}/policy`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agent", id] })
    },
  })

  const handlePolicySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const body: Record<string, unknown> = {}
    if (policyForm.dailyLimit) body.dailyLimit = parseFloat(policyForm.dailyLimit)
    if (policyForm.perTransactionLimit) body.perTransactionLimit = parseFloat(policyForm.perTransactionLimit)
    if (policyForm.monthlyLimit) body.monthlyLimit = parseFloat(policyForm.monthlyLimit)
    if (policyForm.allowedNetworks) body.allowedNetworks = policyForm.allowedNetworks.split(",").map((s) => s.trim())
    if (policyForm.allowedTokens) body.allowedTokens = policyForm.allowedTokens.split(",").map((s) => s.trim())
    if (policyForm.merchantAllowlist) body.merchantAllowlist = policyForm.merchantAllowlist.split(",").map((s) => s.trim())
    if (policyForm.merchantBlocklist) body.merchantBlocklist = policyForm.merchantBlocklist.split(",").map((s) => s.trim())
    if (policyForm.requireApprovalAbove) body.requireApprovalAbove = parseFloat(policyForm.requireApprovalAbove)
    updatePolicy.mutate(body)
  }

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading agent...</p>
  }

  if (!agent) {
    return <p className="text-sm text-slate-500">Agent not found.</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{agent.name}</h1>
          <p className="text-sm text-slate-500 mt-1">{agent.description || "No description"}</p>
        </div>
        <Badge variant={agent.status === "ACTIVE" ? "default" : "secondary"}>
          {agent.status}
        </Badge>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <p className="text-sm font-medium">{agent.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Created</p>
              <p className="text-sm font-medium">
                {new Date(agent.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">API Key</p>
              <p className="text-sm font-mono truncate">{agent.apiKey}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="policy">
        <TabsList>
          <TabsTrigger value="policy">Policy</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="policy">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Agent Policy</CardTitle>
            </CardHeader>
            <CardContent>
              {agent.policy && (
                <div className="mb-6 grid gap-2 text-sm">
                  <p><span className="text-slate-500">Daily Limit:</span> ${agent.policy.dailyLimit}</p>
                  <p><span className="text-slate-500">Per Transaction:</span> ${agent.policy.perTransactionLimit}</p>
                  <p><span className="text-slate-500">Monthly Limit:</span> ${agent.policy.monthlyLimit}</p>
                </div>
              )}
              <form onSubmit={handlePolicySubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Daily Limit ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={policyForm.dailyLimit}
                      onChange={(e) => setPolicyForm({ ...policyForm, dailyLimit: e.target.value })}
                      placeholder={agent.policy?.dailyLimit?.toString() || "100"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Per Transaction Limit ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={policyForm.perTransactionLimit}
                      onChange={(e) => setPolicyForm({ ...policyForm, perTransactionLimit: e.target.value })}
                      placeholder={agent.policy?.perTransactionLimit?.toString() || "50"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Monthly Limit ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={policyForm.monthlyLimit}
                      onChange={(e) => setPolicyForm({ ...policyForm, monthlyLimit: e.target.value })}
                      placeholder={agent.policy?.monthlyLimit?.toString() || "1000"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Require Approval Above ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={policyForm.requireApprovalAbove}
                      onChange={(e) => setPolicyForm({ ...policyForm, requireApprovalAbove: e.target.value })}
                      placeholder="50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Allowed Networks (comma-separated)</Label>
                    <Input
                      value={policyForm.allowedNetworks}
                      onChange={(e) => setPolicyForm({ ...policyForm, allowedNetworks: e.target.value })}
                      placeholder="base, ethereum"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Allowed Tokens (comma-separated)</Label>
                    <Input
                      value={policyForm.allowedTokens}
                      onChange={(e) => setPolicyForm({ ...policyForm, allowedTokens: e.target.value })}
                      placeholder="USDC, USDT"
                    />
                  </div>
                </div>
                <Button type="submit" disabled={updatePolicy.isPending}>
                  {updatePolicy.isPending ? "Saving..." : "Update Policy"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Agent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <AgentTransactions agentId={id} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function AgentTransactions({ agentId }: { agentId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["agent-transactions", agentId],
    queryFn: () => api.get<{ transactions: Array<{ id: string; createdAt: string; amount: number; status: string; merchantName?: string }> }>(`/api/credit/ledger`),
  })

  if (isLoading) return <p className="text-sm text-slate-500">Loading...</p>

  const transactions = data?.transactions || []
  if (transactions.length === 0) return <p className="text-sm text-slate-500">No transactions yet.</p>

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Merchant</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((tx) => (
          <TableRow key={tx.id}>
            <TableCell>{new Date(tx.createdAt).toLocaleDateString()}</TableCell>
            <TableCell>{tx.merchantName || "Unknown"}</TableCell>
            <TableCell>${tx.amount.toFixed(2)}</TableCell>
            <TableCell>
              <Badge variant={tx.status === "COMPLETED" ? "default" : "secondary"}>{tx.status}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
