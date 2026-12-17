import type { Table } from "@tanstack/react-table";
import { AlertCircleIcon, SearchIcon, TrashIcon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Button, buttonVariants } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { UserStatusFilter } from "./user-status-filter";
import type { UserItem } from "./users-table";

interface UsersTableToolbarProps {
  table: Table<UserItem>;
  onDeleteRows: () => void;
}

export function UsersTableToolbar({
  table,
  onDeleteRows,
}: UsersTableToolbarProps) {
  const translations = useTranslations();
  const { common } = translations;
  const t = translations.admin.users.table;
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const appliedSearch = (table.getColumn("name")?.getFilterValue() ??
    "") as string;
  const [search, setSearch] = useState(appliedSearch);
  useEffect(() => setSearch(appliedSearch), [appliedSearch]);
  const selectedCount = table.getSelectedRowModel().rows.length;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Left side - Search */}
      <form
        className="flex w-full items-center gap-3 sm:w-auto"
        onSubmit={(event) => {
          event.preventDefault();
          table.getColumn("name")?.setFilterValue(search.trim());
        }}
      >
        <div className="relative w-full sm:w-auto">
          <Input
            id={`${id}-input`}
            ref={inputRef}
            className={cn(
              "peer h-11 w-full min-w-0 bg-background bg-gradient-to-br from-accent/60 to-accent ps-10 sm:min-w-60 md:h-9",
              Boolean(search) && "pe-9",
            )}
            value={search}
            maxLength={80}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.search.placeholder}
            type="text"
            aria-label={t.search.ariaLabel}
          />
          <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-2 text-muted-foreground/60 peer-disabled:opacity-50">
            <SearchIcon size={16} aria-hidden="true" />
          </div>
          {Boolean(search) && (
            <button
              type="button"
              className="absolute inset-y-0 end-0 flex h-full w-11 items-center justify-center rounded-e-lg text-muted-foreground/60 outline-offset-2 transition-colors hover:text-foreground focus:z-10 focus-visible:outline-2 focus-visible:outline-ring/70 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:w-9"
              aria-label={t.search.clearFilterAriaLabel}
              onClick={() => {
                setSearch("");
                table.getColumn("name")?.setFilterValue("");
                if (inputRef.current) {
                  inputRef.current.focus();
                }
              }}
            >
              <XIcon size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <Button type="submit" variant="outline">
          <SearchIcon size={16} aria-hidden="true" />
          <span className="sr-only">{t.search.ariaLabel}</span>
        </Button>
      </form>

      {/* Right side - Actions and Filters */}
      <div className="grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
        {/* Delete button */}
        {selectedCount > 0 && (
          <>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 w-full px-4 md:min-h-9 md:w-auto md:px-3"
              onClick={() => table.resetRowSelection()}
            >
              <XIcon
                className="-ms-1 opacity-60"
                size={16}
                aria-hidden="true"
              />
              {common.actions.clear}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  className="min-h-11 w-full px-4 md:min-h-9 md:w-auto md:px-3"
                  variant="outline"
                >
                  <TrashIcon
                    className="-ms-1 opacity-60"
                    size={16}
                    aria-hidden="true"
                  />
                  {common.actions.delete}
                  <span className="ms-1 -me-1 inline-flex h-5 max-h-full items-center rounded border border-border bg-background px-1 font-[inherit] font-medium text-[0.625rem] text-muted-foreground/70">
                    {selectedCount}
                  </span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <div className="flex flex-col gap-2 max-sm:items-center sm:flex-row sm:gap-4">
                  <div
                    className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border"
                    aria-hidden="true"
                  >
                    <AlertCircleIcon className="opacity-80" size={16} />
                  </div>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t.deleteDialog.title}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t.deleteDialog.descriptionTemplate
                        .replace("{count}", String(selectedCount))
                        .replace(
                          "{suffix}",
                          selectedCount === 1
                            ? ""
                            : t.deleteDialog.suffixPlural,
                        )}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>{common.actions.cancel}</AlertDialogCancel>
                  <AlertDialogAction
                    className={cn(buttonVariants({ variant: "destructive" }))}
                    onClick={onDeleteRows}
                  >
                    {common.actions.delete}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}

        {/* Filter */}
        <UserStatusFilter table={table} triggerClassName="w-full sm:w-auto" />
      </div>
    </div>
  );
}
