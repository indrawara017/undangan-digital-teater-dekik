"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { QrCode, ShoppingBag } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export interface AdminNavItem {
  title: string
  url: string
  icon?: React.ReactNode
  badgeCount?: number
}

export interface AdminNavGroup {
  label: string
  items: AdminNavItem[]
}

function isRouteActive(pathname: string, url: string) {
  if (url === "/admin") return pathname === "/admin"
  return pathname === url || pathname.startsWith(`${url}/`)
}

export function NavMain({
  groups,
  pendingOrdersCount = 0,
  onOpenScanner,
}: {
  groups: AdminNavGroup[]
  pendingOrdersCount?: number
  onOpenScanner?: () => void
}) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()

  return (
    <>
      <SidebarGroup>
        <SidebarGroupContent className="flex flex-col gap-2">
          <SidebarMenu>
            <SidebarMenuItem className="flex items-center gap-2">
              <SidebarMenuButton
                tooltip="Scan QR Check-In Gerbang"
                onClick={() => {
                  setOpenMobile(false)
                  onOpenScanner?.()
                }}
                className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground cursor-pointer"
              >
                <QrCode />
                <span>Scan QR Gerbang</span>
              </SidebarMenuButton>
              <Button
                asChild
                size="icon"
                className="size-8 shrink-0 group-data-[collapsible=icon]:opacity-0"
                variant="outline"
                title="Antrean Pesanan"
              >
                <Link href="/admin/orders" onClick={() => setOpenMobile(false)}>
                  <ShoppingBag />
                  <span className="sr-only">Pesanan ({pendingOrdersCount})</span>
                </Link>
              </Button>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {groups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const active = isRouteActive(pathname, item.url)
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.title}
                    >
                      <Link
                        href={item.url}
                        onClick={() => setOpenMobile(false)}
                      >
                        {item.icon}
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                    {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
                      <SidebarMenuBadge className="bg-primary/15 text-primary-content border border-primary-border/60">
                        {item.badgeCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  )
}
