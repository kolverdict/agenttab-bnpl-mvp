"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api-client"

interface Transaction {
  id: string
  createdAt: string
  amount: number
  status: string
  type: string
  description?: string
  merchantName?: string
  agentName?: string
}

export default function TransactionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["ledger"],
    queryFn: () => api.get<{ transactions: Transaction[] }>("/api/credit/ledger"),
  })

  const transactions = data?.transactions || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Transactions</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading transactions...</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-slate-500">No transactions found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-slate-600">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{tx.agentName || "-"}</TableCell>
                    <TableCell>{tx.merchantName || "-"}</TableCell>
                    <TableCell>${tx.amount.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          tx.status === "COMPLETED"
                            ? "default"
                            : tx.status === "FAILED"
                            ? "destructive"
                            : "secondary"
                        }
                      >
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
