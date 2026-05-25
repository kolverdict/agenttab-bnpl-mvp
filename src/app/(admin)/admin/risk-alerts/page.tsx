"use client"

import { useQuery } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle } from "lucide-react"
import { api } from "@/lib/api-client"

interface RiskAlert {
  id: string
  type: string
  severity: string
  message: string
  createdAt: string
  resolved: boolean
}

export default function RiskAlertsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-risk-alerts"],
    queryFn: () => api.get<{ alerts: RiskAlert[] }>("/api/admin/risk-alerts"),
  })

  const alerts = data?.alerts || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Risk Alerts</h1>
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : alerts.length === 0 ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-sm text-slate-500">No risk alerts.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((alert) => (
                  <TableRow key={alert.id}>
                    <TableCell>{new Date(alert.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>{alert.type}</TableCell>
                    <TableCell>
                      <Badge variant={alert.severity === "HIGH" ? "destructive" : "secondary"}>
                        {alert.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>{alert.message}</TableCell>
                    <TableCell>
                      <Badge variant={alert.resolved ? "default" : "outline"}>
                        {alert.resolved ? "Resolved" : "Open"}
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
