import type { Table } from "@tanstack/react-table";
import { SearchIcon, XIcon } from "lucide-react";
import { useId, useRef } from "react";
import { Input } from "~/components/ui/input";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminCaregiverSummary } from "~/lib/services/admin-caregivers.server";
import { cn } from "~/lib/utils";

type CaregiversTableToolbarProps = {
  table: Table<AdminCaregiverSummary>;
};

export function CaregiversTableToolbar({ table }: CaregiversTableToolbarProps) {
  const t = useTranslations().admin.caregivers.table.search;
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const nameColumn = table.getColumn("name");
  const filterValue = (nameColumn?.getFilterValue() as string) ?? "";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="relative w-full sm:w-auto">
        <Input
          id={`${id}-search`}
          ref={inputRef}
          className={cn(
            "peer h-11 w-full min-w-0 bg-background bg-gradient-to-br from-accent/60 to-accent ps-10 sm:min-w-64 md:h-9",
            filterValue && "pe-9",
          )}
          value={filterValue}
          onChange={(event) => nameColumn?.setFilterValue(event.target.value)}
          placeholder={t.placeholder}
          type="search"
          aria-label={t.ariaLabel}
        />
        <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-2 text-muted-foreground/60 peer-disabled:opacity-50">
          <SearchIcon size={16} aria-hidden="true" />
        </div>
        {filterValue ? (
          <button
            type="button"
            className="absolute inset-y-0 end-0 flex h-full w-11 items-center justify-center rounded-e-lg text-muted-foreground/60 outline-offset-2 transition-colors hover:text-foreground focus:z-10 focus-visible:outline-2 focus-visible:outline-ring/70 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:w-9"
            aria-label={t.clearFilterAriaLabel}
            onClick={() => {
              nameColumn?.setFilterValue("");
              inputRef.current?.focus();
            }}
          >
            <XIcon size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
