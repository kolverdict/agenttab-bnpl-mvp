"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"

interface Transaction {
  id: string
  amountUsdc: number
  status: string
  createdAt: string
  user?: { email: string }
  merchant?: { name: string }
}

export default function AdminDisputesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-disputes"],
    queryFn: () => api.get<{ transactions: Transaction[] }>("/api/admin/transactions?status=refunded"),
  })

  const transactions = data?.transactions || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Disputes</h1>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-slate-500">No disputes found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs">{tx.id.slice(0, 8)}...</TableCell>
                    <TableCell>${tx.amountUsdc.toFixed(4)}</TableCell>
                    <TableCell>{tx.user?.email || "-"}</TableCell>
                    <TableCell>{tx.merchant?.name || "-"}</TableCell>
                    <TableCell>{new Date(tx.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant="destructive">{tx.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        Resolve
                      </Button>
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
