import type { KeyboardEvent } from "react";

export function handleRovingFocusKey<T extends { id: string }>({
  event,
  index,
  items,
  onSelect,
}: {
  event: KeyboardEvent<HTMLElement>;
  index: number;
  items: readonly T[];
  onSelect: (id: string) => void;
}) {
  let nextIndex: number | null = null;
  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    nextIndex = (index + 1) % items.length;
  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    nextIndex = (index - 1 + items.length) % items.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = items.length - 1;
  }
  if (nextIndex === null) return;
  const item = items[nextIndex];
  if (!item) return;
  event.preventDefault();
  onSelect(item.id);
  requestAnimationFrame(() => document.getElementById(item.id)?.focus());
}
