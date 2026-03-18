import type { Table } from "@tanstack/react-table";
import { FilterIcon, SearchIcon, XIcon } from "lucide-react";
import { useId, useMemo, useRef } from "react";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminCaregiverSummary } from "~/lib/services/admin-caregivers.server";
import { cn } from "~/lib/utils";

type CaregiversTableToolbarProps = {
  table: Table<AdminCaregiverSummary>;
};

export function CaregiversTableToolbar({ table }: CaregiversTableToolbarProps) {
  const translations = useTranslations();
  const t = translations.admin.caregivers.table.search;
  const caregiversT = translations.admin.caregivers;
  const commonT = translations.common;
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const nameColumn = table.getColumn("name");
  const professionalColumn = table.getColumn("isProfessional");
  const filterValue = (nameColumn?.getFilterValue() as string) ?? "";
  const professionalFilterValue =
    (professionalColumn?.getFilterValue() as string[]) ?? [];
  const professionalCounts = professionalColumn?.getFacetedUniqueValues();

  const professionalOptions = useMemo(
    () => [
      {
        value: "true",
        label: caregiversT.table.filters.professionalBadge,
        count: Number(
          professionalCounts?.get(true) ?? professionalCounts?.get("true") ?? 0,
        ),
      },
      {
        value: "false",
        label: caregiversT.table.filters.notProfessional,
        count: Number(
          professionalCounts?.get(false) ??
            professionalCounts?.get("false") ??
            0,
        ),
      },
    ],
    [caregiversT.table.filters, professionalCounts],
  );

  const handleProfessionalChange = (checked: boolean, value: string) => {
    const next = professionalFilterValue.filter((item) => item !== value);
    if (checked) {
      next.push(value);
    }
    professionalColumn?.setFilterValue(next.length > 0 ? next : undefined);
  };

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
      {professionalColumn ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="min-h-11 w-full px-4 sm:w-auto md:min-h-9 md:px-3"
            >
              <FilterIcon
                className="-ms-1.5 size-4 text-muted-foreground/60"
                size={16}
                aria-hidden="true"
              />
              {commonT.actions.filter}
              {professionalFilterValue.length > 0 ? (
                <span className="-me-1 ms-3 inline-flex h-5 max-h-full items-center rounded border border-border bg-background px-1 font-[inherit] font-medium text-[0.625rem] text-muted-foreground/70">
                  {professionalFilterValue.length}
                </span>
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-3" align="end">
            <div className="space-y-3">
              <div className="font-medium text-muted-foreground/60 text-xs uppercase">
                {caregiversT.table.filters.professional}
              </div>
              <div className="space-y-2">
                {professionalOptions.map((option, index) => (
                  <div
                    key={option.value}
                    className="flex min-h-11 items-center gap-2"
                  >
                    <Checkbox
                      id={`${id}-professional-${index}`}
                      checked={professionalFilterValue.includes(option.value)}
                      onCheckedChange={(checked: boolean) =>
                        handleProfessionalChange(checked, option.value)
                      }
                    />
                    <Label
                      htmlFor={`${id}-professional-${index}`}
                      className="flex grow justify-between gap-2 font-normal"
                    >
                      {option.label}
                      <span className="ms-2 text-muted-foreground text-xs">
                        {option.count}
                      </span>
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}
