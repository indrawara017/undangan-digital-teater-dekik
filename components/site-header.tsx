"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLinkIcon, QrCodeIcon } from "lucide-react"

import { useAdminBreadcrumbState } from "@/components/admin-breadcrumb-context"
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

interface AdminRouteMeta {
  prefix: string
  title: string
  group?: string
  groupHref?: string
}

const ROUTE_META: AdminRouteMeta[] = [
  { prefix: "/admin/events", title: "Kelola Pementasan", group: "Pementasan", groupHref: "/admin/events" },
  { prefix: "/admin/tickets", title: "Kategori Tiket", group: "Penjualan", groupHref: "/admin/orders" },
  { prefix: "/admin/orders", title: "Pesanan Tiket", group: "Penjualan", groupHref: "/admin/orders" },
  { prefix: "/admin/merchandise", title: "Merchandise", group: "Penjualan", groupHref: "/admin/orders" },
  { prefix: "/admin/guests", title: "Daftar Tamu", group: "Undangan", groupHref: "/admin/guests" },
  { prefix: "/admin/distribution", title: "Kirim Undangan", group: "Undangan", groupHref: "/admin/guests" },
  { prefix: "/admin/rsvp", title: "RSVP & Check-In", group: "Undangan", groupHref: "/admin/guests" },
  { prefix: "/admin/anggota", title: "Keturunan Dekik", group: "Konten", groupHref: "/admin/anggota" },
  { prefix: "/admin/sponsors", title: "Sponsor & Mitra", group: "Konten", groupHref: "/admin/anggota" },
  { prefix: "/admin/system", title: "Pengaturan Sistem", group: "Sistem", groupHref: "/admin/system" },
]

export function SiteHeader({
  pendingOrdersCount = 0,
  onOpenScanner,
}: {
  pendingOrdersCount?: number
  onOpenScanner?: () => void
}) {
  const pathname = usePathname()
  const breadcrumbOverride = useAdminBreadcrumbState()

  const activeRoute = ROUTE_META.find(
    (route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)
  )
  const pageTitle = activeRoute?.title ?? "Dasbor Utama"
  const pageHref = activeRoute?.prefix ?? "/admin"
  const showGroup = Boolean(
    activeRoute?.group &&
      activeRoute.groupHref &&
      activeRoute.groupHref !== activeRoute.prefix
  )
  const trail = breadcrumbOverride?.trail ?? []
  const hasTrail = trail.length > 0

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
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem className="hidden sm:inline-flex shrink-0">
                <BreadcrumbLink asChild>
                  <Link href="/admin">Admin</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>

              {showGroup && activeRoute?.group && activeRoute.groupHref && (
                <>
                  <BreadcrumbSeparator className="hidden md:block shrink-0" />
                  <BreadcrumbItem className="hidden md:inline-flex shrink-0">
                    <BreadcrumbLink asChild>
                      <Link href={activeRoute.groupHref}>{activeRoute.group}</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                </>
              )}

              <BreadcrumbSeparator className="hidden sm:block shrink-0" />

              {hasTrail ? (
                <>
                  <BreadcrumbItem className="shrink-0 max-w-[140px] sm:max-w-none">
                    {breadcrumbOverride?.parentOnClick ? (
                      <BreadcrumbLink asChild>
                        <button
                          type="button"
                          onClick={breadcrumbOverride.parentOnClick}
                          className="cursor-pointer truncate text-left"
                        >
                          {pageTitle}
                        </button>
                      </BreadcrumbLink>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={pageHref} className="truncate">
                          {pageTitle}
                        </Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>

                  {trail.map((item, index) => {
                    const isLast = index === trail.length - 1
                    return (
                      <Fragment key={`${item.label}-${index}`}>
                        <BreadcrumbSeparator className="shrink-0" />
                        <BreadcrumbItem className={isLast ? "min-w-0" : "shrink-0"}>
                          {isLast ? (
                            <BreadcrumbPage className="truncate font-medium">
                              {item.label}
                            </BreadcrumbPage>
                          ) : item.onClick ? (
                            <BreadcrumbLink asChild>
                              <button
                                type="button"
                                onClick={item.onClick}
                                className="cursor-pointer truncate text-left"
                              >
                                {item.label}
                              </button>
                            </BreadcrumbLink>
                          ) : item.href ? (
                            <BreadcrumbLink asChild>
                              <Link href={item.href} className="truncate">
                                {item.label}
                              </Link>
                            </BreadcrumbLink>
                          ) : (
                            <span className="truncate text-muted-foreground">
                              {item.label}
                            </span>
                          )}
                        </BreadcrumbItem>
                      </Fragment>
                    )
                  })}
                </>
              ) : (
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-medium">
                    {pageTitle}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              )}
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
