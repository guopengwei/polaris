import {
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useReducer,
  useState,
  type ReactNode,
  type CSSProperties
} from "react";
import { cn } from "~/lib/utils";

export interface VirtualScrollItem {
  id: string | number;
  height?: number;
  data: any;
  index?: number;
}

interface VirtualScrollProps {
  items: VirtualScrollItem[];
  itemHeight: number | ((index: number, item: VirtualScrollItem) => number);
  renderItem: (item: VirtualScrollItem, index: number) => ReactNode;
  className?: string;
  height?: number | string;
  overscan?: number;
  estimatedItemHeight?: number;
  onScroll?: (scrollTop: number) => void;
}

export function VirtualScroll({
  items,
  itemHeight,
  renderItem,
  className,
  height = "400px",
  overscan = 5,
  estimatedItemHeight = 50,
  onScroll
}: VirtualScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollElementRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  // Calculate item heights and positions
  const { itemMetadata, totalHeight } = useMemo(() => {
    const metadata: Array<{ offset: number; height: number }> = [];
    let offset = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const height = typeof itemHeight === 'function'
        ? itemHeight(i, item!)
        : itemHeight;

      metadata.push({ offset, height });
      offset += height;
    }

    return {
      itemMetadata: metadata,
      totalHeight: offset
    };
  }, [items, itemHeight]);

  // Calculate visible range
  const { startIndex, endIndex } = useMemo(() => {
    if (containerHeight === 0) return { startIndex: 0, endIndex: 0 };

    let start = 0;
    let end = items.length - 1;

    // Binary search for start index
    let left = 0;
    let right = items.length - 1;
    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      if (itemMetadata[mid] && itemMetadata[mid].offset <= scrollTop) {
        start = mid;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    // Find end index based on visible area
    const visibleEnd = scrollTop + containerHeight;
    end = start;
    while (end < items.length) {
      const metadata = itemMetadata[end];
      if (!metadata || metadata.offset >= visibleEnd) {
        break;
      }
      end++;
    }

    // Apply overscan
    return {
      startIndex: Math.max(0, start - overscan),
      endIndex: Math.min(items.length - 1, end + overscan)
    };
  }, [scrollTop, containerHeight, itemMetadata, items.length, overscan]);

  // Handle scroll events
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const newScrollTop = e.currentTarget.scrollTop;
    setScrollTop(newScrollTop);
    onScroll?.(newScrollTop);
  }, [onScroll]);

  // Observe container height changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerHeight(entry.contentRect.height);
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Restore scroll position
  useEffect(() => {
    if (scrollElementRef.current && scrollTop !== 0) {
      scrollElementRef.current.scrollTop = scrollTop;
    }
  }, [scrollTop]);

  const visibleItems = useMemo(() => {
    const result: Array<{ item: VirtualScrollItem; index: number; style: CSSProperties }> = [];

    for (let i = startIndex; i <= endIndex; i++) {
      const item = items[i];
      const metadata = itemMetadata[i];

      result.push({
        item: item!,
        index: i,
        style: {
          position: 'absolute',
          top: metadata?.offset,
          left: 0,
          right: 0,
          height: metadata?.height
        }
      });
    }

    return result;
  }, [items, startIndex, endIndex, itemMetadata]);

  return (
    <div
      ref={containerRef}
      className={cn("relative overflow-auto", className)}
      style={{ height }}
      onScroll={handleScroll}
    >
      <div
        ref={scrollElementRef}
        className="relative"
        style={{ height: totalHeight }}
      >
        {visibleItems.map(({ item, index, style }) => (
          <div key={item.id} style={style}>
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    </div>
  );
}
