import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface TableScrollProps {
  /** Names the region for screen readers when the table is wider than its box. */
  label: string;
  children: ReactNode;
}

/**
 * Lets a wide table scroll sideways inside its own box instead of widening the
 * page. Only while the table really overflows does the box become a named,
 * focusable region, so keyboard users can scroll it with the arrow keys
 * (WCAG 2.1.1) without adding a tab stop to tables that already fit.
 */
export function TableScroll({ label, children }: TableScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setOverflows(box.scrollWidth > box.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="table-scroll"
      role={overflows ? "region" : undefined}
      aria-label={overflows ? label : undefined}
      tabIndex={overflows ? 0 : undefined}
    >
      {children}
    </div>
  );
}
