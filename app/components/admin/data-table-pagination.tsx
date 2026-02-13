import type { Table } from "@tanstack/react-table";
import { Button } from "~/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "~/components/ui/pagination";
import { useTranslations } from "~/lib/i18n/context";

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
}

export function DataTablePagination<TData>({
  table,
}: DataTablePaginationProps<TData>) {
  const { common } = useTranslations();
  const t = common.pagination;
  if (table.getRowModel().rows.length === 0) {
    return null;
  }

  const pageLabel = t.pageOfTemplate
    .replace("{page}", String(table.getState().pagination.pageIndex + 1))
    .replace("{total}", String(table.getPageCount()));

  return (
    <div className="flex items-center justify-between gap-3">
      <p
        className="flex-1 whitespace-nowrap text-muted-foreground text-sm"
        aria-live="polite"
      >
        {pageLabel}
      </p>
      <Pagination className="w-auto">
        <PaginationContent className="gap-3">
          <PaginationItem>
            <Button
              variant="outline"
              className="min-h-11 min-w-11 aria-disabled:pointer-events-none aria-disabled:opacity-50 md:min-h-9 md:min-w-9"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label={t.goToPrevious}
            >
              {t.previous}
            </Button>
          </PaginationItem>
          <PaginationItem>
            <Button
              variant="outline"
              className="min-h-11 min-w-11 aria-disabled:pointer-events-none aria-disabled:opacity-50 md:min-h-9 md:min-w-9"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label={t.goToNext}
            >
              {t.next}
            </Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
