"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api-client"

interface CreditAccount {
  id: string
  userId?: string
  creditLimit: number
  currentBalance: number
  status: string
}

export default function AdminCreditPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.get<{ users: Array<{ id: string; name: string; email: string; creditLimit?: number; balance?: number }> }>("/api/admin/users"),
  })

  const users = data?.users || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Credit Accounts</h1>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Credit Limit</TableHead>
                  <TableHead>Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>${(user.creditLimit || 0).toFixed(2)}</TableCell>
                    <TableCell>${(user.balance || 0).toFixed(2)}</TableCell>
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
