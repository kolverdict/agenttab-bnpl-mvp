"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Store, ArrowLeftRight, AlertTriangle } from "lucide-react"
import { api } from "@/lib/api-client"

export default function AdminOverviewPage() {
  const { data: users } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.get<{ users: Array<{ id: string }> }>("/api/admin/users"),
  })

  const { data: merchants } = useQuery({
    queryKey: ["admin-merchants"],
    queryFn: () => api.get<{ merchants: Array<{ id: string }> }>("/api/admin/merchants"),
  })

  const { data: transactions } = useQuery({
    queryKey: ["admin-transactions"],
    queryFn: () => api.get<{ transactions: Array<{ id: string; amount: number }> }>("/api/admin/transactions"),
  })

  const { data: alerts } = useQuery({
    queryKey: ["admin-risk-alerts"],
    queryFn: () => api.get<{ alerts: Array<{ id: string }> }>("/api/admin/risk-alerts"),
  })

  const totalVolume = transactions?.transactions?.reduce((sum, t) => sum + t.amount, 0) || 0

  const stats = [
    { label: "Total Users", value: users?.users?.length || 0, icon: Users },
    { label: "Total Merchants", value: merchants?.merchants?.length || 0, icon: Store },
    { label: "Total Volume", value: `$${totalVolume.toFixed(2)}`, icon: ArrowLeftRight },
    { label: "Risk Alerts", value: alerts?.alerts?.length || 0, icon: AlertTriangle },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-500">{stat.label}</CardTitle>
                <Icon className="h-4 w-4 text-slate-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
