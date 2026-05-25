"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api-client"

interface Transaction {
  id: string
  amountUsdc: number
  status: string
  createdAt: string
  idempotencyKey: string
}

export default function MerchantRefundsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["merchant-refunds"],
    queryFn: () => api.get<{ transactions: Transaction[] }>("/api/merchant/transactions?status=refunded"),
  })

  const transactions = data?.transactions || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Refunds</h1>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-slate-500">No refunded transactions.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs">{tx.id.slice(0, 8)}...</TableCell>
                    <TableCell>${tx.amountUsdc.toFixed(4)}</TableCell>
                    <TableCell>{new Date(tx.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant="destructive">{tx.status}</Badge>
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
