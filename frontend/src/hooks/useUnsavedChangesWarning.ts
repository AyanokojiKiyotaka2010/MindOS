import { useEffect } from "react";

const activeWarnings = new Map<symbol, string>();
let suppressNextPopState = false;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", (event) => {
    if (suppressNextPopState) {
      suppressNextPopState = false;
      event.stopImmediatePropagation();
      return;
    }

    const warning = Array.from(activeWarnings.values()).pop();
    if (!warning || window.confirm(warning)) return;

    suppressNextPopState = true;
    window.history.go(1);
    event.stopImmediatePropagation();
  });
}

export function useUnsavedChangesWarning(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;

    const message = "You have unsaved changes. Leave this page and discard them?";
    const warningId = Symbol("unsaved-changes");
    activeWarnings.set(warningId, message);
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = message;
      return message;
    };
    const handleInternalNavigation = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleInternalNavigation, true);
    return () => {
      activeWarnings.delete(warningId);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleInternalNavigation, true);
    };
  }, [isDirty]);
}
