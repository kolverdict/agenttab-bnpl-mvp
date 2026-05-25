"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"

interface Merchant {
  id: string
  businessName: string
  status: string
  createdAt: string
  walletAddress?: string
}

export default function AdminMerchantsPage() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ["admin-merchants"],
    queryFn: () => api.get<{ merchants: Merchant[] }>("/api/admin/merchants"),
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/admin/merchants/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-merchants"] }),
  })

  const merchants = data?.merchants || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Merchants</h1>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {merchants.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.businessName}</TableCell>
                    <TableCell>
                      <Badge variant={m.status === "ACTIVE" ? "default" : m.status === "PENDING" ? "secondary" : "destructive"}>
                        {m.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(m.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="space-x-2">
                      {m.status !== "ACTIVE" && (
                        <Button size="sm" onClick={() => updateStatus.mutate({ id: m.id, status: "ACTIVE" })}>
                          Approve
                        </Button>
                      )}
                      {m.status !== "SUSPENDED" && (
                        <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: m.id, status: "SUSPENDED" })}>
                          Suspend
                        </Button>
                      )}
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
