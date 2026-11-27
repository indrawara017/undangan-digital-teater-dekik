"use client"

import * as React from "react"
import Link from "next/link"
import {
  columnVisibilityFeature,
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  FlexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnVisibilityState,
  type SortingState,
} from "@tanstack/react-table"
import {
  ArrowRightIcon,
  ArrowUpDownIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  ClockIcon,
  Columns3Icon,
  ExternalLinkIcon,
  ImageIcon,
  SearchIcon,
  XCircleIcon,
} from "lucide-react"

import { useIsMobile } from "@/hooks/use-mobile"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface DashboardOrderRow {
  id: string
  order_number: string
  buyer_name: string
  total_amount: number
  payment_status: string
  payment_proof_url: string | null
  created_at: string
  events?: { title?: string } | Array<{ title?: string }> | null
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount)
}

function getEventTitle(eventsData: DashboardOrderRow["events"]): string {
  if (!eventsData) return "Pementasan"
  return Array.isArray(eventsData)
    ? eventsData[0]?.title || "Pementasan"
    : eventsData.title || "Pementasan"
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "paid":
      return (
        <Badge variant="outline" className="text-success border-success-border bg-success-soft">
          <CheckCircle2Icon />
          Lunas
        </Badge>
      )
    case "pending":
      return (
        <Badge variant="outline" className="text-warning border-warning-border bg-warning-soft">
          <ClockIcon />
          Verifikasi
        </Badge>
      )
    case "rejected":
      return (
        <Badge variant="destructive">
          <XCircleIcon />
          Ditolak
        </Badge>
      )
    default:
      return <Badge variant="outline">Kedaluwarsa</Badge>
  }
}

function OrderPreviewDrawer({ order }: { order: DashboardOrderRow }) {
  const isMobile = useIsMobile()
  const eventTitle = getEventTitle(order.events)

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button
          variant="link"
          className="h-auto px-0 font-mono font-semibold text-foreground cursor-pointer"
        >
          {order.order_number}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle className="font-mono">{order.order_number}</DrawerTitle>
          <DrawerDescription>
            {eventTitle} •{" "}
            {new Date(order.created_at).toLocaleString("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="rounded-lg border p-3.5 space-y-2 bg-muted/30">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Nama Pembeli</span>
              <span className="font-medium text-foreground">{order.buyer_name}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Total Bayar</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatRupiah(Number(order.total_amount) || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Status</span>
              <StatusBadge status={order.payment_status} />
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Bukti Pembayaran
              </span>
              {order.payment_proof_url && (
                <a
                  href={order.payment_proof_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary-content hover:underline"
                >
                  Buka Asli
                  <ExternalLinkIcon className="size-3" />
                </a>
              )}
            </div>
            {order.payment_proof_url ? (
              <div className="overflow-hidden rounded-lg border bg-background">
                <img
                  src={order.payment_proof_url}
                  alt={`Bukti ${order.order_number}`}
                  className="max-h-64 w-full object-contain"
                />
              </div>
            ) : (
              <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                Pembeli belum mengunggah bukti transfer.
              </div>
            )}
          </div>
        </div>
        <DrawerFooter>
          <Button asChild>
            <Link href="/admin/orders">
              Verifikasi di Modul Pesanan
              <ArrowRightIcon />
            </Link>
          </Button>
          <DrawerClose asChild>
            <Button variant="outline">Tutup</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const columnHelper = createColumnHelper<typeof features, DashboardOrderRow>()

const COLUMN_LABELS: Record<string, string> = {
  buyer_name: "Pembeli",
  event: "Pementasan",
  total_amount: "Total",
  proof: "Bukti",
  payment_status: "Status",
  created_at: "Tanggal",
}

const columns = columnHelper.columns([
  columnHelper.accessor("order_number", {
    header: "Order #",
    cell: ({ row }) => <OrderPreviewDrawer order={row.original} />,
    enableHiding: false,
  }),
  columnHelper.accessor("buyer_name", {
    header: ({ column }) => (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 h-8 px-2 cursor-pointer"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        <span>Pembeli</span>
        <ArrowUpDownIcon />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="font-medium text-foreground">
        {row.original.buyer_name}
      </span>
    ),
  }),
  columnHelper.accessor((row) => getEventTitle(row.events), {
    id: "event",
    header: "Pementasan",
    cell: ({ row }) => (
      <span className="text-muted-foreground line-clamp-1 max-w-[180px]">
        {getEventTitle(row.original.events)}
      </span>
    ),
  }),
  columnHelper.accessor("total_amount", {
    header: () => <div className="text-right">Total Bayar</div>,
    cell: ({ row }) => (
      <div className="text-right font-mono font-medium tabular-nums">
        {formatRupiah(Number(row.original.total_amount) || 0)}
      </div>
    ),
  }),
  columnHelper.accessor((row) => Boolean(row.payment_proof_url), {
    id: "proof",
    header: "Bukti",
    cell: ({ row }) =>
      row.original.payment_proof_url ? (
        <Badge variant="secondary" className="gap-1">
          <ImageIcon />
          Ada Bukti
        </Badge>
      ) : (
        <span className="text-xs text-muted-foreground">Belum Ada</span>
      ),
  }),
  columnHelper.accessor("payment_status", {
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.payment_status} />,
  }),
  columnHelper.accessor("created_at", {
    header: ({ column }) => (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 h-8 px-2 cursor-pointer"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        <span>Tanggal</span>
        <ArrowUpDownIcon />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground tabular-nums">
        {new Date(row.original.created_at).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}
      </span>
    ),
  }),
  columnHelper.display({
    id: "actions",
    header: () => <div className="text-right">Aksi</div>,
    cell: () => (
      <div className="text-right">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/orders">
            <span>Kelola</span>
            <ArrowRightIcon />
          </Link>
        </Button>
      </div>
    ),
    enableHiding: false,
  }),
])

export function DataTable({
  data,
  loading = false,
}: {
  data: DashboardOrderRow[]
  loading?: boolean
}) {
  const [activeTab, setActiveTab] = React.useState("pending")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [columnVisibility, setColumnVisibility] =
    React.useState<ColumnVisibilityState>({})
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 8,
  })

  const pendingCount = React.useMemo(
    () => data.filter((item) => item.payment_status === "pending").length,
    [data]
  )
  const paidCount = React.useMemo(
    () => data.filter((item) => item.payment_status === "paid").length,
    [data]
  )

  const filteredData = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return data.filter((item) => {
      const matchesTab =
        activeTab === "all"
          ? true
          : activeTab === "pending"
          ? item.payment_status === "pending"
          : activeTab === "paid"
          ? item.payment_status === "paid"
          : item.payment_status === "rejected" || item.payment_status === "expired"

      if (!matchesTab) return false
      if (!q) return true

      return (
        item.order_number.toLowerCase().includes(q) ||
        item.buyer_name.toLowerCase().includes(q) ||
        getEventTitle(item.events).toLowerCase().includes(q)
      )
    })
  }, [data, activeTab, searchQuery])

  const table = useTable({
    features,
    data: filteredData,
    columns,
    state: {
      sorting,
      columnVisibility,
      pagination,
    },
    getRowId: (row) => row.id,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
  })

  const handleTabChange = (val: string) => {
    setActiveTab(val)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="w-full flex-col justify-start gap-4"
    >
      <div className="flex flex-col gap-3 px-4 lg:px-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Label htmlFor="view-selector" className="sr-only">
            Tampilan Pesanan
          </Label>
          <Select value={activeTab} onValueChange={handleTabChange}>
            <SelectTrigger
              className="flex w-fit @4xl/main:hidden"
              size="sm"
              id="view-selector"
            >
              <SelectValue placeholder="Pilih filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="pending">
                  Antrean Verifikasi ({pendingCount})
                </SelectItem>
                <SelectItem value="all">Semua Pesanan ({data.length})</SelectItem>
                <SelectItem value="paid">Lunas ({paidCount})</SelectItem>
                <SelectItem value="closed">Ditolak / Kedaluwarsa</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <TabsList className="hidden @4xl/main:flex">
            <TabsTrigger value="pending" className="gap-1.5">
              <span>Antrean Verifikasi</span>
              <Badge variant="secondary" className="px-1.5 py-0 text-nano tabular-nums">
                {pendingCount}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="all" className="gap-1.5">
              <span>Semua Pesanan</span>
              <Badge variant="secondary" className="px-1.5 py-0 text-nano tabular-nums">
                {data.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="paid" className="gap-1.5">
              <span>Lunas</span>
              <Badge variant="secondary" className="px-1.5 py-0 text-nano tabular-nums">
                {paidCount}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="closed">Ditolak / Kedaluwarsa</TabsTrigger>
          </TabsList>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari order / pembeli..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPagination((prev) => ({ ...prev, pageIndex: 0 }))
              }}
              aria-label="Cari pesanan terbaru"
              className="h-8 pl-8 text-xs"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="cursor-pointer">
                <Columns3Icon />
                <span className="hidden sm:inline">Kolom</span>
                <ChevronDownIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              {table
                .getAllColumns()
                .filter(
                  (column) =>
                    typeof column.accessorFn !== "undefined" && column.getCanHide()
                )
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  >
                    {COLUMN_LABELS[column.id] || column.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button size="sm" asChild>
            <Link href="/admin/orders">
              <span className="hidden lg:inline">Kelola Semua</span>
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6">
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table>
            <TableHeader className="bg-muted/60">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} colSpan={header.colSpan}>
                      {header.isPlaceholder ? null : (
                        <FlexRender header={header} />
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading && filteredData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Memuat data pesanan...
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        <FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {activeTab === "pending"
                      ? "Semua pesanan sudah terverifikasi. Tidak ada antrean menunggu."
                      : "Tidak ada pesanan yang cocok."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between gap-4 px-1">
          <div className="hidden flex-1 text-xs text-muted-foreground lg:flex tabular-nums">
            Total {filteredData.length} pesanan ditampilkan
          </div>
          <div className="flex w-full items-center gap-6 lg:w-fit">
            <div className="hidden items-center gap-2 lg:flex">
              <Label htmlFor="rows-per-page" className="text-xs font-medium">
                Baris
              </Label>
              <Select
                value={`${table.state.pagination.pageSize}`}
                onValueChange={(value) => {
                  table.setPageSize(Number(value))
                }}
              >
                <SelectTrigger size="sm" className="w-20" id="rows-per-page">
                  <SelectValue placeholder={table.state.pagination.pageSize} />
                </SelectTrigger>
                <SelectContent side="top">
                  <SelectGroup>
                    {[8, 15, 25, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex w-fit items-center justify-center text-xs font-medium tabular-nums">
              Halaman {table.state.pagination.pageIndex + 1} dari{" "}
              {Math.max(1, table.getPageCount())}
            </div>

            <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
              <Button
                variant="outline"
                className="hidden size-8 p-0 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Halaman pertama</span>
                <ChevronsLeftIcon />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Halaman sebelumnya</span>
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Halaman berikutnya</span>
                <ChevronRightIcon />
              </Button>
              <Button
                variant="outline"
                className="hidden size-8 lg:flex"
                size="icon"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Halaman terakhir</span>
                <ChevronsRightIcon />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Tabs>
  )
}
