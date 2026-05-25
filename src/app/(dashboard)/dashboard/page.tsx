"use client"

import { useQuery } from "@tanstack/react-query"
import { CreditCard, DollarSign, Bot, CheckCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api-client"
import { SpendingChart } from "./spending-chart"

export default function DashboardPage() {
  const { data: credit } = useQuery({
    queryKey: ["credit-balance"],
    queryFn: () => api.get<{ creditLimit: number; outstandingBalance: number; availableCredit: number }>("/api/credit/balance"),
  })

  const { data: agents } = useQuery({
    queryKey: ["agents"],
    queryFn: () => api.get<{ agents: Array<{ id: string; name: string; status: string }> }>("/api/agents"),
  })

  const { data: transactions } = useQuery({
    queryKey: ["transactions-recent"],
    queryFn: () => api.get<{ transactions: Array<{ id: string; createdAt: string; amount: number; status: string; merchantName?: string; agentName?: string }> }>("/api/credit/ledger"),
  })

  const stats = [
    {
      label: "Available Credit",
      value: `$${(credit?.availableCredit || 0).toFixed(2)}`,
      icon: CreditCard,
    },
    {
      label: "Outstanding Balance",
      value: `$${(credit?.outstandingBalance || 0).toFixed(2)}`,
      icon: DollarSign,
    },
    {
      label: "Active Agents",
      value: agents?.agents?.filter((a) => a.status === "ACTIVE").length || 0,
      icon: Bot,
    },
    {
      label: "Pending Approvals",
      value: 0,
      icon: CheckCircle,
    },
  ]

  const recentTxs = (transactions?.transactions || []).slice(0, 5)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>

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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Spending (Last 14 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <SpendingChart />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTxs.length === 0 ? (
            <p className="text-sm text-slate-500">No transactions yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTxs.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-slate-600">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{tx.merchantName || tx.agentName || "Transaction"}</TableCell>
                    <TableCell>${tx.amount.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={tx.status === "COMPLETED" ? "default" : "secondary"}>
                        {tx.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
