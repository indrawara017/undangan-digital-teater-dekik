"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

export interface ChartOrderInput {
  created_at: string
  payment_status: string
}

export interface ChartInvitationInput {
  created_at?: string | null
  checked_in?: boolean | null
  rsvp_status?: string | null
}

const chartConfig = {
  aktivitas: {
    label: "Aktivitas",
  },
  orders: {
    label: "Pesanan Tiket",
    color: "var(--chart-1)",
  },
  rsvp: {
    label: "Tamu Undangan",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function ChartAreaInteractive({
  orders,
  invitations,
}: {
  orders: ChartOrderInput[]
  invitations: ChartInvitationInput[]
}) {
  const isMobile = useIsMobile()
  const [selectedTimeRange, setSelectedTimeRange] = React.useState<string | null>(null)
  const timeRange = selectedTimeRange ?? (isMobile ? "7d" : "30d")

  const dailySeries = React.useMemo(() => {
    const daysToSubtract = timeRange === "90d" ? 90 : timeRange === "30d" ? 30 : 7
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const buckets = new Map<string, { date: string; orders: number; rsvp: number }>()
    for (let i = daysToSubtract - 1; i >= 0; i -= 1) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const key = toDateKey(d)
      buckets.set(key, { date: key, orders: 0, rsvp: 0 })
    }

    for (const order of orders) {
      if (!order.created_at) continue
      const d = new Date(order.created_at)
      if (Number.isNaN(d.getTime())) continue
      const key = toDateKey(d)
      const entry = buckets.get(key)
      if (entry) entry.orders += 1
    }

    for (const inv of invitations) {
      if (!inv.created_at) continue
      const d = new Date(inv.created_at)
      if (Number.isNaN(d.getTime())) continue
      const key = toDateKey(d)
      const entry = buckets.get(key)
      if (entry) entry.rsvp += 1
    }

    return Array.from(buckets.values())
  }, [orders, invitations, timeRange])

  const hasDataInRange = dailySeries.some((d) => d.orders > 0 || d.rsvp > 0)

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Tren Pesanan &amp; Undangan Digital</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Aktivitas transaksi tiket dan distribusi undangan dalam periode pilihan
          </span>
          <span className="@[540px]/card:hidden">Aktivitas transaksi &amp; undangan</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={(value) => {
              if (value) setSelectedTimeRange(value)
            }}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
          >
            <ToggleGroupItem value="90d">90 Hari</ToggleGroupItem>
            <ToggleGroupItem value="30d">30 Hari</ToggleGroupItem>
            <ToggleGroupItem value="7d">7 Hari</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setSelectedTimeRange}>
            <SelectTrigger
              className="flex w-36 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Pilih rentang waktu"
            >
              <SelectValue placeholder="30 Hari" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="90d" className="rounded-lg">
                90 Hari Terakhir
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                30 Hari Terakhir
              </SelectItem>
              <SelectItem value="7d" className="rounded-lg">
                7 Hari Terakhir
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {!hasDataInRange ? (
          <div className="flex h-[250px] w-full flex-col items-center justify-center rounded-lg border border-dashed text-center px-4">
            <p className="text-sm font-medium text-foreground">
              Belum ada aktivitas pada rentang waktu ini
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Pesanan tiket baru dan distribusi undangan digital akan otomatis tampil di grafik ini.
            </p>
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[250px] w-full"
          >
            <AreaChart data={dailySeries}>
              <defs>
                <linearGradient id="fillOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-orders)"
                    stopOpacity={0.85}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-orders)"
                    stopOpacity={0.08}
                  />
                </linearGradient>
                <linearGradient id="fillRsvp" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-rsvp)"
                    stopOpacity={0.75}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-rsvp)"
                    stopOpacity={0.08}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={(value) => {
                  const date = new Date(value)
                  return date.toLocaleDateString("id-ID", {
                    month: "short",
                    day: "numeric",
                  })
                }}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => {
                      return new Date(value).toLocaleDateString("id-ID", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })
                    }}
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="rsvp"
                type="monotone"
                fill="url(#fillRsvp)"
                stroke="var(--color-rsvp)"
                stackId="a"
              />
              <Area
                dataKey="orders"
                type="monotone"
                fill="url(#fillOrders)"
                stroke="var(--color-orders)"
                stackId="a"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
