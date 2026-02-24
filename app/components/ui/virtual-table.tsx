import { memo, useCallback, useMemo, type ReactNode } from "react";
import { VirtualScroll, type VirtualScrollItem } from "./virtual-scroll";
import { cn } from "~/lib/utils";

// Helper to extract text content from React nodes for tooltips
function extractTextContent(content: ReactNode): string {
  if (typeof content === 'string' || typeof content === 'number') {
    return String(content);
  }
  return '';
}

export interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: any, item: T, index: number) => ReactNode;
  className?: string;
  width?: string;
  minWidth?: string;
}

interface VirtualTableProps<T> {
  data: T[];
  columns: Column<T>[];
  itemHeight?: number;
  className?: string;
  height?: number | string;
  onRowClick?: (item: T, index: number) => void;
  emptyState?: ReactNode;
  loading?: boolean;
  estimatedItemHeight?: number;
}

export function VirtualTable<T extends Record<string, any>>({
  data,
  columns,
  itemHeight = 60,
  className,
  height = "400px",
  onRowClick,
  emptyState,
  loading = false,
  estimatedItemHeight
}: VirtualTableProps<T>) {
  // Transform data for virtual scroll
  const items = useMemo(() =>
    data.map((item, index) => ({
      id: (item as any).id || index,
      height: itemHeight,
      data: item
    })),
    [data, itemHeight]
  );
  const gridTemplateColumns = useMemo(
    () => columns.map((col) => col.width || "1fr").join(" "),
    [columns],
  );
  const renderVirtualRow = useCallback(
    ({ data: item, index }: VirtualScrollItem) => (
      <MemoizedVirtualTableRow
        item={item as T}
        columns={columns}
        index={index || 0}
        onClick={onRowClick}
        gridTemplateColumns={gridTemplateColumns}
      />
    ),
    [columns, gridTemplateColumns, onRowClick],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin motion-reduce:animate-none rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (data.length === 0 && emptyState) {
    return (
      <div className={cn("flex items-center justify-center h-96", className)}>
        {emptyState}
      </div>
    );
  }

  return (
    <div className={cn("border rounded-lg overflow-hidden", className)}>
      {/* Header */}
      <div className="bg-muted/50 border-b">
        <div className="grid" style={{ gridTemplateColumns }}>
          {columns.map((column, idx) => (
            <div
              key={String(column.key)}
              className={cn(
                "px-4 py-3 text-sm font-medium text-muted-foreground",
                "overflow-hidden text-ellipsis whitespace-nowrap",
                idx !== 0 && "border-l",
                column.className
              )}
              style={{
                minWidth: column.minWidth,
                maxWidth: column.width || "auto"
              }}
              title={column.header}
            >
              {column.header}
            </div>
          ))}
        </div>
      </div>

      {/* Virtualized body */}
      <VirtualScroll
        items={items}
        itemHeight={itemHeight}
        estimatedItemHeight={estimatedItemHeight}
        height={height}
        renderItem={renderVirtualRow}
      />
    </div>
  );
}

interface VirtualTableRowProps<T> {
  item: T;
  columns: Column<T>[];
  index: number;
  onClick?: (item: T, index: number) => void;
  gridTemplateColumns: string;
}

function VirtualTableRow<T extends Record<string, any>>({
  item,
  columns,
  index,
  onClick,
  gridTemplateColumns,
}: VirtualTableRowProps<T>) {
  const handleClick = () => {
    onClick?.(item, index);
  };

  return (
    <div
      className={cn(
        "border-b hover:bg-muted/30 transition-colors",
        "grid group",
        onClick ? "cursor-pointer" : "cursor-default"
      )}
      style={{ gridTemplateColumns }}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleClick();
        }
      }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {columns.map((column, idx) => {
        const value = item[column.key];
        const content = column.render ? column.render(value, item, index) : value;
        const textContent = extractTextContent(content);

        return (
          <div
            key={String(column.key)}
            className={cn(
              "px-4 py-3 text-sm flex items-start",
              "overflow-hidden",
              idx !== 0 && "border-l",
              column.className,
              "group-hover:bg-muted/30"
            )}
            style={{
              minWidth: column.minWidth,
              maxWidth: column.width || "auto"
            }}
          >
            <div
              className="w-full overflow-hidden text-ellipsis"
              title={textContent || undefined}
            >
              {content}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const MemoizedVirtualTableRow = memo(
  VirtualTableRow,
  (prevProps, nextProps) =>
    prevProps.item === nextProps.item &&
    prevProps.columns === nextProps.columns &&
    prevProps.index === nextProps.index &&
    prevProps.onClick === nextProps.onClick &&
    prevProps.gridTemplateColumns === nextProps.gridTemplateColumns,
) as typeof VirtualTableRow;

// Mobile-optimized virtual card view for responsive design
interface VirtualCardViewProps<T> {
  data: T[];
  renderItem: (item: T, index: number) => ReactNode;
  itemHeight?: number;
  className?: string;
  height?: number | string;
  emptyState?: ReactNode;
  loading?: boolean;
}

export function VirtualCardView<T>({
  data,
  renderItem,
  itemHeight = 120,
  className,
  height = "400px",
  emptyState,
  loading = false
}: VirtualCardViewProps<T>) {
  const items = useMemo(() =>
    data.map((item, index) => ({
      id: (item as any).id || index,
      height: itemHeight,
      data: item
    })),
    [data, itemHeight]
  );

  // Extract inline render function to avoid recreation on every render
  const renderVirtualItem = useCallback(({ data: item, index }: { data: T; index?: number }) => (
    <div className="w-full">
      {renderItem(item, index || 0)}
    </div>
  ), [renderItem]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin motion-reduce:animate-none rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (data.length === 0 && emptyState) {
    return (
      <div className={cn("flex items-center justify-center h-96", className)}>
        {emptyState}
      </div>
    );
  }

  return (
    <VirtualScroll
      items={items}
      itemHeight={itemHeight}
      height={height}
      className={cn("space-y-3 p-4", className)}
      renderItem={renderVirtualItem}
    />
  );
}
