"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus } from "lucide-react"
import { api } from "@/lib/api-client"

interface Endpoint {
  id: string
  method: string
  url: string
  price: number
  status: string
  description?: string
}

export default function EndpointsPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState("")
  const [method, setMethod] = useState("GET")
  const [price, setPrice] = useState("")
  const [description, setDescription] = useState("")

  const { data, isLoading } = useQuery({
    queryKey: ["merchant-endpoints"],
    queryFn: () => api.get<{ endpoints: Endpoint[] }>("/api/merchant/endpoints"),
  })

  const createEndpoint = useMutation({
    mutationFn: (body: { url: string; method: string; price: number; description: string }) =>
      api.post("/api/merchant/endpoints", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["merchant-endpoints"] })
      setOpen(false)
      setUrl("")
      setMethod("GET")
      setPrice("")
      setDescription("")
    },
  })

  const endpoints = data?.endpoints || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Endpoints</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Add Endpoint</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Endpoint</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createEndpoint.mutate({ url, method, price: parseFloat(price), description })
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label>URL</Label>
                <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/api/weather" required />
              </div>
              <div className="space-y-2">
                <Label>Method</Label>
                <Input value={method} onChange={(e) => setMethod(e.target.value)} placeholder="GET" />
              </div>
              <div className="space-y-2">
                <Label>Price (USDC)</Label>
                <Input type="number" step="0.001" value={price} onChange={(e) => setPrice(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={createEndpoint.isPending}>
                {createEndpoint.isPending ? "Creating..." : "Create"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : endpoints.length === 0 ? (
            <p className="text-sm text-slate-500">No endpoints configured.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {endpoints.map((ep) => (
                  <TableRow key={ep.id}>
                    <TableCell><Badge variant="outline">{ep.method}</Badge></TableCell>
                    <TableCell className="font-mono text-sm">{ep.url}</TableCell>
                    <TableCell>${ep.price.toFixed(4)}</TableCell>
                    <TableCell><Badge variant={ep.status === "ACTIVE" ? "default" : "secondary"}>{ep.status}</Badge></TableCell>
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
