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
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p
        className="flex-1 whitespace-nowrap text-center text-muted-foreground text-sm sm:text-left"
        aria-live="polite"
      >
        {pageLabel}
      </p>
      <Pagination className="w-full sm:w-auto">
        <PaginationContent className="w-full justify-center gap-3 sm:w-auto sm:justify-end">
          <PaginationItem>
            <Button
              variant="outline"
              className="min-h-11 min-w-11 px-4 aria-disabled:pointer-events-none aria-disabled:opacity-50 md:min-h-9 md:min-w-9 md:px-3"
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
              className="min-h-11 min-w-11 px-4 aria-disabled:pointer-events-none aria-disabled:opacity-50 md:min-h-9 md:min-w-9 md:px-3"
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
