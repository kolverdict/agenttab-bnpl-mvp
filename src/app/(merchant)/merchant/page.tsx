"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api-client"
import { DollarSign, ArrowLeftRight, Globe } from "lucide-react"

export default function MerchantOverviewPage() {
  const { data: profile } = useQuery({
    queryKey: ["merchant-profile"],
    queryFn: () => api.get<{ merchant: { id: string; businessName: string; totalRevenue?: number } }>("/api/merchant/profile"),
  })

  const { data: endpoints } = useQuery({
    queryKey: ["merchant-endpoints"],
    queryFn: () => api.get<{ endpoints: Array<{ id: string }> }>("/api/merchant/endpoints"),
  })

  const { data: txData } = useQuery({
    queryKey: ["merchant-transactions"],
    queryFn: () => api.get<{ transactions: Array<{ id: string; amount: number }> }>("/api/merchant/transactions"),
  })

  const totalRevenue = txData?.transactions?.reduce((sum, t) => sum + t.amount, 0) || 0
  const txCount = txData?.transactions?.length || 0
  const endpointCount = endpoints?.endpoints?.length || 0

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Merchant Overview</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">${totalRevenue.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Transactions</CardTitle>
            <ArrowLeftRight className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{txCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Active Endpoints</CardTitle>
            <Globe className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{endpointCount}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
