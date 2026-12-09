"use client";

import * as React from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { LucideIcon } from "lucide-react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminEmptyState } from "./admin-empty-state";
import { AdminPagination } from "./admin-pagination";
import { AdminSortableTableRow } from "./admin-sortable-table-row";

export interface AdminTableColumn<T> {
  key: string;
  header: React.ReactNode;
  className?: string;
  headerClassName?: string;
  render?: (row: T, index: number) => React.ReactNode;
}

export interface AdminTableReorderEvent<T> {
  item: T;
  fromIndex: number;
  toIndex: number;
  items: T[];
}

export interface AdminTableReorderConfig<T> {
  onMove: (event: AdminTableReorderEvent<T>) => Promise<void>;
  getLabel?: (item: T) => string;
  disabled?: boolean;
  disabledReason?: string;
}

interface AdminPaginationConfig {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

interface AdminDataTableProps<T> {
  columns: AdminTableColumn<T>[];
  data: T[];
  isLoading?: boolean;
  error?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  emptyAction?: React.ReactNode;
  keyExtractor: (row: T) => string;
  /** Toolbar slot — rendered top-left (search, filters, chips). */
  toolbar?: React.ReactNode;
  /** Action slot — rendered top-right (create buttons, etc.). */
  action?: React.ReactNode;
  pagination?: AdminPaginationConfig;
  reorder?: AdminTableReorderConfig<T>;
  className?: string;
}

export function AdminDataTable<T>({
  columns,
  data,
  isLoading,
  error,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  emptyAction,
  keyExtractor,
  toolbar,
  action,
  pagination,
  reorder,
  className,
}: AdminDataTableProps<T>) {
  const [orderedData, setOrderedData] = React.useState(data);
  const [isReordering, setIsReordering] = React.useState(false);
  const previousDataRef = React.useRef(data);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  React.useEffect(() => {
    if (!isReordering && previousDataRef.current !== data) {
      previousDataRef.current = data;
      setOrderedData(data);
    }
  }, [data, isReordering]);

  const isReorderDisabled = Boolean(reorder?.disabled || isReordering);
  const columnMap = React.useMemo(
    () => new Map(columns.map((c) => [c.key, c])),
    [columns],
  );

  const tanstackColumns = React.useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((col) => ({
        id: col.key,
        accessorFn: (row) => (row as Record<string, unknown>)[col.key],
        header: () => col.header,
        cell: ({ row }) =>
          col.render
            ? col.render(row.original, row.index)
            : (row.getValue(col.key) as React.ReactNode),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columnMap],
  );

  // TanStack Table returns stateful functions that must not be compiler-memoized.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: orderedData,
    columns: tanstackColumns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: keyExtractor,
  });

  function handleDragEnd(event: DragEndEvent) {
    if (!reorder || isReorderDisabled || !event.over) return;
    if (event.active.id === event.over.id) return;

    const fromIndex = orderedData.findIndex(
      (row) => keyExtractor(row) === event.active.id,
    );
    const toIndex = orderedData.findIndex(
      (row) => keyExtractor(row) === event.over?.id,
    );
    if (fromIndex < 0 || toIndex < 0) return;

    const previousItems = orderedData;
    const nextItems = arrayMove(orderedData, fromIndex, toIndex);
    const movedItem = orderedData[fromIndex];
    if (!movedItem) return;

    setOrderedData(nextItems);
    setIsReordering(true);
    void reorder
      .onMove({
        item: movedItem,
        fromIndex,
        toIndex,
        items: nextItems,
      })
      .catch(() => {
        setOrderedData(previousItems);
      })
      .finally(() => {
        setIsReordering(false);
      });
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      {/* ── Top bar ──────────────────────────────────────────────────────────── */}
      {(toolbar || action) && (
        <div className="relative z-20 flex shrink-0 flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 flex-1">{toolbar}</div>
          {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
        </div>
      )}

      {/* ── Table ────────────────────────────────────────────────────────────── */}
      {/*
       * The scroll container IS the rounded/bordered card. overflow-y-auto clips
       * descendants (including the sticky <thead>) to the border-radius, and
       * position:sticky sticks relative to this same element — so the corners
       * clip cleanly AND the header keeps pinning. Height comes from the flex
       * chain (min-h-0 flex-1); the parent page bounds it via AdminPageLayout.
       */}
      <div className="relative z-0 min-h-0 flex-1 overflow-y-auto rounded-card border border-border bg-card shadow-cms-card">
        {error ? (
          <div className="flex items-center justify-center px-6 py-16 text-center text-sm text-destructive">
            {error}
          </div>
        ) : isLoading ? (
          <div role="status" aria-label="Carregando tabela">
            <span className="sr-only">Carregando registros…</span>
            <table aria-hidden="true" className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  {reorder ? <th className="w-10 px-2 py-3" /> : null}
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className={cn("px-4 py-3", column.headerClassName)}
                    >
                      <Skeleton className="h-3 w-24 max-w-full" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }, (_, rowIndex) => (
                  <tr key={rowIndex} className="border-t border-border">
                    {reorder ? <td className="px-2 py-3" /> : null}
                    {columns.map((column, columnIndex) => (
                      <td key={column.key} className="px-4 py-3">
                        <Skeleton
                          className={cn(
                            "h-4 max-w-full",
                            columnIndex === 0 ? "w-40" : "w-24",
                            rowIndex % 2 === 1 && columnIndex > 0 && "w-16",
                          )}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : orderedData.length === 0 ? (
          <AdminEmptyState
            title={emptyTitle}
            description={emptyDescription}
            icon={emptyIcon}
            action={emptyAction}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={orderedData.map(keyExtractor)}
              strategy={verticalListSortingStrategy}
            >
              <table className="w-full text-sm">
                {/*
                 * bg-muted is opaque so rows scrolling beneath are fully covered;
                 * shadow-sm gives visual separation from the body.
                 */}
                <TableHeader className="sticky top-0 z-10 bg-muted shadow-sm">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id} className="hover:bg-muted">
                      {reorder ? (
                        <TableHead
                          aria-label="Reordenação"
                          className="w-10 bg-muted px-2 py-3"
                        />
                      ) : null}
                      {headerGroup.headers.map((header) => {
                        const col = columnMap.get(header.id);
                        return (
                          <TableHead
                            key={header.id}
                            className={cn(
                              "h-auto bg-muted px-4 py-3 text-xs font-medium text-muted-foreground",
                              col?.headerClassName,
                            )}
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.map((row) =>
                    reorder ? (
                      <AdminSortableTableRow
                        key={row.id}
                        id={row.id}
                        label={reorder.getLabel?.(row.original)}
                        disabled={isReorderDisabled}
                        disabledReason={reorder.disabledReason}
                      >
                        {row.getVisibleCells().map((cell) => {
                          const col = columnMap.get(cell.column.id);
                          return (
                            <TableCell
                              key={cell.id}
                              className={cn(
                                "px-4 py-3 whitespace-normal",
                                col?.className,
                              )}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </TableCell>
                          );
                        })}
                      </AdminSortableTableRow>
                    ) : (
                      <TableRow key={row.id} className="hover:bg-muted/30">
                        {row.getVisibleCells().map((cell) => {
                          const col = columnMap.get(cell.column.id);
                          return (
                            <TableCell
                              key={cell.id}
                              className={cn(
                                "px-4 py-3 whitespace-normal",
                                col?.className,
                              )}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ),
                  )}
                </TableBody>
              </table>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      {pagination && pagination.total > 0 && (
        <div className="flex shrink-0 items-center justify-between pt-3 text-sm text-muted-foreground">
          <span>
            {pagination.total}{" "}
            {pagination.total === 1 ? "resultado" : "resultados"}
          </span>
          <AdminPagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onPageChange={pagination.onPageChange}
            hideCount
            className="pt-0"
          />
        </div>
      )}
    </div>
  );
}
