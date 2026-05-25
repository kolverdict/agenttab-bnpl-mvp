"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api-client"

interface Settlement {
  id: string
  amount: number
  status: string
  createdAt: string
  txHash?: string
}

export default function SettlementsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["merchant-settlements"],
    queryFn: () => api.get<{ settlements: Settlement[] }>("/api/merchant/settlements"),
  })

  const settlements = data?.settlements || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Settlements</h1>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : settlements.length === 0 ? (
            <p className="text-sm text-slate-500">No settlements yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tx Hash</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settlements.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{new Date(s.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>${s.amount.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={s.status === "COMPLETED" ? "default" : "secondary"}>{s.status}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{s.txHash || "-"}</TableCell>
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
