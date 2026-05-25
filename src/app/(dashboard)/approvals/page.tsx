"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle } from "lucide-react"

export default function ApprovalsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["approvals"],
    queryFn: async () => ({ approvals: [] as Array<{ id: string; agentName: string; merchantName: string; amount: number; reason: string; status: string }> }),
  })

  const approvals = data?.approvals || []
  const pending = approvals.filter((a) => a.status === "PENDING")

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Approvals</h1>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : pending.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No pending approvals.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((approval) => (
            <Card key={approval.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{approval.agentName}</CardTitle>
                  <Badge variant="secondary">Pending</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm text-slate-600">
                  <p>Merchant: {approval.merchantName}</p>
                  <p>Amount: ${approval.amount.toFixed(2)}</p>
                  <p>Reason: {approval.reason}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm">Approve</Button>
                  <Button size="sm" variant="outline">Reject</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
