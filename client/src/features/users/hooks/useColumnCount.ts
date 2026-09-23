import { useEffect, useState } from "react";
import type { RefObject } from "react";
import { computeColumnCount } from "../components/gridLayout";

/** Tracks how many grid columns fit the given container, updating on resize. */
export function useColumnCount(containerRef: RefObject<HTMLElement | null>): number {
  const [columns, setColumns] = useState(1);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    setColumns(computeColumnCount(element.clientWidth));

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? element.clientWidth;
      setColumns(computeColumnCount(width));
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [containerRef]);

  return columns;
}
