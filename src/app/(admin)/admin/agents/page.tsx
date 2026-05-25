"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api-client"

interface Agent {
  id: string
  name: string
  status: string
  user: { email: string; name: string }
  policy: {
    dailyLimitUsdc: number
    monthlyLimitUsdc: number
  } | null
}

export default function AdminAgentsPage() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ["admin-agents"],
    queryFn: () => api.get<{ agents: Agent[] }>("/api/admin/agents"),
  })

  const freezeAgent = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "freeze" | "unfreeze" }) =>
      api.post(`/api/admin/agents/${id}/freeze`, { action }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-agents"] }),
  })

  const agents = data?.agents || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">All Agents</h1>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : agents.length === 0 ? (
            <p className="text-sm text-slate-500">No agents found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent Name</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Daily Limit</TableHead>
                  <TableHead>Monthly Limit</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agents.map((agent) => (
                  <TableRow key={agent.id}>
                    <TableCell className="font-medium">{agent.name}</TableCell>
                    <TableCell>{agent.user.email}</TableCell>
                    <TableCell>
                      <Badge variant={agent.status === "active" ? "default" : "destructive"}>
                        {agent.status}
                      </Badge>
                    </TableCell>
                    <TableCell>${agent.policy?.dailyLimitUsdc?.toFixed(2) ?? "-"}</TableCell>
                    <TableCell>${agent.policy?.monthlyLimitUsdc?.toFixed(2) ?? "-"}</TableCell>
                    <TableCell>
                      {agent.status === "frozen" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => freezeAgent.mutate({ id: agent.id, action: "unfreeze" })}
                        >
                          Unfreeze
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => freezeAgent.mutate({ id: agent.id, action: "freeze" })}
                        >
                          Freeze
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
