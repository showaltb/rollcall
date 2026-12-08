import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable
} from "@tanstack/react-table"

type DataTableProps<TRow> = {
  columns: ColumnDef<TRow>[]
  rows: TRow[]
  getRowId: (row: TRow) => string
  selectedRowId?: string | undefined
  onSelectRow?: (row: TRow) => void
}

export function DataTable<TRow>({
  columns,
  rows,
  getRowId,
  selectedRowId,
  onSelectRow
}: DataTableProps<TRow>) {
  const table = useReactTable({
    data: rows,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel()
  })

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted/40">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="px-3 py-2 text-left font-semibold text-foreground"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => {
            const isSelected = selectedRowId === row.id
            return (
              <tr
                key={row.id}
                className={`border-t border-border ${
                  isSelected ? "bg-emerald-50/60" : "hover:bg-muted/20"
                }`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-2 align-top">
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() => onSelectRow?.(row.original)}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </button>
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
