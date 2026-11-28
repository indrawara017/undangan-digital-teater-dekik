"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLinkIcon, QrCodeIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

const ROUTE_META: Array<{ prefix: string; title: string; group?: string }> = [
  { prefix: "/admin/events", title: "Kelola Pementasan", group: "Pementasan" },
  { prefix: "/admin/design", title: "Studio Visual", group: "Pementasan" },
  { prefix: "/admin/tickets", title: "Kategori Tiket", group: "Penjualan" },
  { prefix: "/admin/orders", title: "Pesanan Tiket", group: "Penjualan" },
  { prefix: "/admin/merchandise", title: "Merchandise", group: "Penjualan" },
  { prefix: "/admin/guests", title: "Daftar Tamu Undangan", group: "Undangan Digital" },
  { prefix: "/admin/distribution", title: "Kirim Undangan", group: "Undangan Digital" },
  { prefix: "/admin/rsvp", title: "RSVP & Check-In", group: "Undangan Digital" },
  { prefix: "/admin/anggota", title: "Keturunan Dekik", group: "Komunitas" },
  { prefix: "/admin/linimasa", title: "Linimasa Sejarah", group: "Komunitas" },
  { prefix: "/admin/sponsors", title: "Sponsor & Mitra", group: "Komunitas" },
  { prefix: "/admin/system", title: "Pengaturan Sistem", group: "Sistem" },
]

export function SiteHeader({
  pendingOrdersCount = 0,
  onOpenScanner,
}: {
  pendingOrdersCount?: number
  onOpenScanner?: () => void
}) {
  const pathname = usePathname()

  const activeRoute = ROUTE_META.find(
    (route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)
  )
  const pageTitle = activeRoute?.title ?? "Ringkasan Operasional"

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center justify-between gap-2 px-4 lg:px-6">
        <div className="flex items-center gap-1.5 min-w-0">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4"
          />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList>
              <BreadcrumbItem className="hidden sm:inline-flex">
                <BreadcrumbLink asChild>
                  <Link href="/admin">Admin</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              {activeRoute?.group && (
                <>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem className="hidden md:inline-flex text-muted-foreground">
                    <span>{activeRoute.group}</span>
                  </BreadcrumbItem>
                </>
              )}
              <BreadcrumbSeparator className="hidden sm:block" />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate font-medium">
                  {pageTitle}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {pendingOrdersCount > 0 && (
            <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/admin/orders">
                <Badge variant="default" className="px-1.5 py-0 text-nano tabular-nums">
                  {pendingOrdersCount}
                </Badge>
                <span>Perlu Verifikasi</span>
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenScanner}
            className="cursor-pointer"
          >
            <QrCodeIcon />
            <span className="hidden sm:inline">Scan QR</span>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/" target="_blank" rel="noopener noreferrer">
              <ExternalLinkIcon />
              <span className="hidden md:inline">Lihat Situs</span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
