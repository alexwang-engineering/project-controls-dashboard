import { useEffect } from "react";

export const unsavedQuestion = "You have changes that are not saved. Leave them?";

/**
 * Asks before unsaved typing is lost: on closing the tab, on following a link,
 * and on a button marked data-leaves-form.
 * The browser's Back button inside the app is not covered.
 */
export function useUnsavedWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return undefined;
    const closing = (event: BeforeUnloadEvent) => event.preventDefault();
    const leaving = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a[href], [data-leaves-form]") : null;
      if (target === null || target.getAttribute("href")?.startsWith("#")) return;
      if (window.confirm(unsavedQuestion)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("beforeunload", closing);
    document.addEventListener("click", leaving, true); // before the router sees the click
    return () => {
      window.removeEventListener("beforeunload", closing);
      document.removeEventListener("click", leaving, true);
    };
  }, [unsaved]);
}
