import { useEffect, useRef, useState, type ReactNode } from "react";

type Props<T> = {
  items: T[];
  label: string;
  itemHeight: number;
  height?: number;
  keyForItem: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  threshold?: number;
};

export default function VirtualizedList<T>({
  items,
  label,
  itemHeight,
  height = 480,
  keyForItem,
  renderItem,
  threshold = 50
}: Props<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const isVirtualized = items.length > threshold;
  const overscan = Math.ceil(160 / itemHeight);
  const firstIndex = isVirtualized ? Math.max(0, Math.floor(scrollTop / itemHeight) - overscan) : 0;
  const lastIndex = isVirtualized
    ? Math.min(items.length, Math.ceil((scrollTop + height) / itemHeight) + overscan)
    : items.length;

  useEffect(() => {
    setScrollTop(0);
    if (containerRef.current) containerRef.current.scrollTop = 0;
  }, [items.length]);

  return (
    <div
      ref={containerRef}
      role="list"
      aria-label={label}
      tabIndex={isVirtualized ? 0 : undefined}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      className={isVirtualized ? "overflow-y-auto overscroll-contain" : ""}
      style={isVirtualized ? { height } : undefined}
    >
      {firstIndex > 0 && <div aria-hidden="true" style={{ height: firstIndex * itemHeight }} />}
      {items.slice(firstIndex, lastIndex).map((item, index) => {
        const absoluteIndex = firstIndex + index;
        return (
          <div
            role="listitem"
            aria-posinset={absoluteIndex + 1}
            aria-setsize={items.length}
            key={keyForItem(item, absoluteIndex)}
            style={{ height: itemHeight }}
          >
            {renderItem(item, absoluteIndex)}
          </div>
        );
      })}
      {lastIndex < items.length && <div aria-hidden="true" style={{ height: (items.length - lastIndex) * itemHeight }} />}
    </div>
  );
}
