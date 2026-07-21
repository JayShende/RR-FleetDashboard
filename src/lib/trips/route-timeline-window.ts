export const ROUTE_TIMELINE_ROW_HEIGHT_PX = 52;
export const ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX = 420;
export const ROUTE_TIMELINE_OVERSCAN = 10;

export interface VirtualWindowOptions {
  scrollTop: number;
  viewportHeight: number;
  itemCount: number;
  rowHeight: number;
  overscan?: number;
}

export interface VirtualWindow {
  startIndex: number;
  endIndex: number;
  offsetY: number;
  totalHeight: number;
}

/** Computes the visible slice for a fixed-height virtualized route timeline. */
export function computeVirtualWindow({
  scrollTop,
  viewportHeight,
  itemCount,
  rowHeight,
  overscan = 8,
}: VirtualWindowOptions): VirtualWindow {
  if (itemCount <= 0 || rowHeight <= 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      offsetY: 0,
      totalHeight: 0,
    };
  }

  const totalHeight = itemCount * rowHeight;
  const maxScrollTop = Math.max(totalHeight - viewportHeight, 0);
  const clampedScrollTop = Math.min(Math.max(scrollTop, 0), maxScrollTop);
  const firstVisibleIndex = Math.floor(clampedScrollTop / rowHeight);
  const visibleCount = Math.ceil(viewportHeight / rowHeight);
  const startIndex = Math.max(firstVisibleIndex - overscan, 0);
  const endIndex = Math.min(
    firstVisibleIndex + visibleCount + overscan,
    itemCount - 1,
  );

  return {
    startIndex,
    endIndex,
    offsetY: startIndex * rowHeight,
    totalHeight,
  };
}
