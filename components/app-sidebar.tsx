"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  ClipboardCheckIcon,
  ExternalLinkIcon,
  HandshakeIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  MailIcon,
  PaletteIcon,
  SendIcon,
  SettingsIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  TheaterIcon,
  TicketIcon,
  UsersIcon,
} from "lucide-react"

import { NavMain, type AdminNavGroup } from "@/components/nav-main"
import { NavSecondary, type SecondaryNavItem } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: {
    name: string
    email: string
  }
  pendingOrdersCount?: number
  onLogout: () => void
  onOpenScanner?: () => void
}

const secondaryItems: SecondaryNavItem[] = [
  {
    title: "Pengaturan Sistem",
    url: "/admin/system",
    icon: <SettingsIcon />,
  },
  {
    title: "Lihat Situs Publik",
    url: "/",
    icon: <ExternalLinkIcon />,
    external: true,
  },
]

export function AppSidebar({
  user,
  pendingOrdersCount = 0,
  onLogout,
  onOpenScanner,
  ...props
}: AppSidebarProps) {
  const navGroups = React.useMemo<AdminNavGroup[]>(
    () => [
      {
        label: "Ringkasan",
        items: [
          {
            title: "Dasbor Utama",
            url: "/admin",
            icon: <LayoutDashboardIcon />,
          },
        ],
      },
      {
        label: "Pementasan & Studio",
        items: [
          {
            title: "Kelola Pementasan",
            url: "/admin/events",
            icon: <TheaterIcon />,
          },
          {
            title: "Studio Visual",
            url: "/admin/design",
            icon: <PaletteIcon />,
          },
        ],
      },
      {
        label: "Penjualan & Katalog",
        items: [
          {
            title: "Kategori Tiket",
            url: "/admin/tickets",
            icon: <TicketIcon />,
          },
          {
            title: "Pesanan Tiket",
            url: "/admin/orders",
            icon: <ShoppingCartIcon />,
            badgeCount: pendingOrdersCount,
          },
          {
            title: "Merchandise",
            url: "/admin/merchandise",
            icon: <ShoppingBagIcon />,
          },
        ],
      },
      {
        label: "Undangan Digital",
        items: [
          {
            title: "Daftar Tamu",
            url: "/admin/guests",
            icon: <MailIcon />,
          },
          {
            title: "Kirim Undangan",
            url: "/admin/distribution",
            icon: <SendIcon />,
          },
          {
            title: "RSVP & Check-In",
            url: "/admin/rsvp",
            icon: <ClipboardCheckIcon />,
          },
        ],
      },
      {
        label: "Komunitas",
        items: [
          {
            title: "Keturunan Dekik",
            url: "/admin/anggota",
            icon: <UsersIcon />,
          },
          {
            title: "Linimasa Sejarah",
            url: "/admin/linimasa",
            icon: <HistoryIcon />,
          },
          {
            title: "Sponsor & Mitra",
            url: "/admin/sponsors",
            icon: <HandshakeIcon />,
          },
        ],
      },
    ],
    [pendingOrdersCount]
  )

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href="/admin">
                <div className="flex size-8 items-center justify-center overflow-hidden rounded-lg border-0 ring-0 shrink-0">
                  <Image
                    src="/logo.png"
                    alt="Teater Dekik"
                    width={32}
                    height={32}
                    className="size-8 object-cover border-0 ring-0"
                    priority
                  />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-cormorant font-bold tracking-wider text-base">
                    TEATER DEKIK
                  </span>
                  <span className="truncate text-micro text-muted-foreground">
                    Panel Admin
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          groups={navGroups}
          pendingOrdersCount={pendingOrdersCount}
          onOpenScanner={onOpenScanner}
        />
        <NavSecondary items={secondaryItems} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} onLogout={onLogout} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
