"use client"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ClockIcon,
  SparklesIcon,
  TicketIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react"

interface SectionCardsProps {
  pendingOrdersCount: number
  proofUploadedCount: number
  paidOrdersCount: number
  totalRevenue: number
  attendingVip: number
  totalInvitations: number
  checkedInVip: number
  eventsCount: number
  activeMerchCount: number
  outOfStockMerchCount: number
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function SectionCards({
  pendingOrdersCount,
  proofUploadedCount,
  paidOrdersCount,
  totalRevenue,
  attendingVip,
  totalInvitations,
  checkedInVip,
  eventsCount,
  activeMerchCount,
  outOfStockMerchCount,
}: SectionCardsProps) {
  const attendanceRate =
    totalInvitations > 0
      ? Math.round((attendingVip / totalInvitations) * 100)
      : 0

  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Antrean Verifikasi</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {pendingOrdersCount}
          </CardTitle>
          <CardAction>
            <Badge variant={pendingOrdersCount > 0 ? "default" : "outline"}>
              <ClockIcon />
              {pendingOrdersCount > 0 ? "Menunggu" : "Tuntas"}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {proofUploadedCount} bukti transfer diunggah
          </div>
          <div className="text-muted-foreground">
            Pesanan tiket publik berstatus pending
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pendapatan Lunas</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatRupiah(totalRevenue)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <TrendingUpIcon />
              {paidOrdersCount} Lunas
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Dari {paidOrdersCount} transaksi terkonfirmasi
            <TicketIcon className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Total penjualan e-tiket pementasan
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Konfirmasi Tamu Undangan</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {attendingVip} / {totalInvitations}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <UsersIcon />
              {attendanceRate}% Hadir
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {checkedInVip} tamu sudah check-in di pintu
          </div>
          <div className="text-muted-foreground">
            Kehadiran undangan digital resmi
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Pementasan &amp; Merchandise</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {eventsCount} / {activeMerchCount}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <SparklesIcon />
              {outOfStockMerchCount > 0
                ? `${outOfStockMerchCount} Habis`
                : "Stok Aman"}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {eventsCount} jadwal pementasan terdaftar
          </div>
          <div className="text-muted-foreground">
            {outOfStockMerchCount > 0
              ? `${outOfStockMerchCount} produk aktif perlu restok`
              : `${activeMerchCount} produk aktif tersedia di katalog`}
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
