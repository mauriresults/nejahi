"use client";
import { useCallback, useEffect, useState } from "react";
import { backNavigation, ensureNavigation, pushNavigation } from "../lib/navigationHistory.mjs";

type Options = { replace?: boolean; back?: boolean };
export function useNavigationState<T>(scope: string, initial: T): [T, (next: T, options?: Options) => void] {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    const sync = () => {
      const entry = ensureNavigation();
      setValue((entry.data?.[scope] ?? initial) as T);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [scope, initial]);
  const navigate = useCallback((next: T, options: Options = {}) => {
    const entry = ensureNavigation();
    if (options.back && (entry.data?.[scope] ?? initial) !== next && entry.parent && backNavigation()) return;
    if ((entry.data?.[scope] ?? initial) !== next) {
      pushNavigation(entry.path, { ...entry.data, [scope]: next }, { replace: options.replace || options.back });
    }
    setValue(next);
  }, [scope, initial]);
  return [value, navigate];
}
