"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, errorMessage, request } from "@/lib/client";

/** Legge dal pannello e rimanda all'accesso quando la sessione è scaduta. */
export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await request<T>("GET", path));
      setError(null);
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 401) {
        window.location.assign("/sposi/accesso");
        return;
      }
      setError(errorMessage(problem));
    }
  }, [path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}
