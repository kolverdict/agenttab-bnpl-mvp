"use client"

import { useQuery, useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"

export default function CreditPage() {
  const { data: balance } = useQuery({
    queryKey: ["credit-balance"],
    queryFn: () => api.get<{ creditLimit: number; outstandingBalance: number; availableCredit: number }>("/api/credit/balance"),
  })

  const { data: ledger, isLoading } = useQuery({
    queryKey: ["ledger"],
    queryFn: () => api.get<{ transactions: Array<{ id: string; createdAt: string; amount: number; type: string; description?: string }> }>("/api/credit/ledger"),
  })

  const requestIncrease = useMutation({
    mutationFn: () => api.post("/api/credit/request-limit-increase", { requestedLimit: (balance?.creditLimit || 0) * 2, reason: "Business growth" }),
  })

  const entries = ledger?.transactions || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Credit</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Credit Limit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">${(balance?.creditLimit || 0).toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Outstanding Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">${(balance?.outstandingBalance || 0).toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Available Credit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">${(balance?.availableCredit || 0).toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Ledger Entries</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => requestIncrease.mutate()}
            disabled={requestIncrease.isPending}
          >
            {requestIncrease.isPending ? "Requesting..." : "Request Limit Increase"}
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-slate-500">No ledger entries yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{new Date(entry.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="capitalize">{entry.type?.toLowerCase()}</TableCell>
                    <TableCell>{entry.description || "-"}</TableCell>
                    <TableCell>${entry.amount.toFixed(2)}</TableCell>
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
