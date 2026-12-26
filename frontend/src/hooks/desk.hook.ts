import { useCallback, useEffect, useState } from "react";
import type { T_Desk } from "@shared/types";
import { fetchDesk } from "@/services/desk";

type T_DeskStatus = "loading" | "ready" | "signed-out" | "failed";

/** The signed in account's desk. `refresh` reads it again after anything that may have changed it. */
export function useDesk() {
  const [desk, setDesk] = useState<T_Desk | null>(null);
  const [status, setStatus] = useState<T_DeskStatus>("loading");

  const refresh = useCallback(async () => {
    try {
      const latest = await fetchDesk();
      setDesk(latest);
      setStatus(latest ? "ready" : "signed-out");
    } catch {
      // The last desk stays on the page, under a notice that it could not be read again.
      setStatus("failed");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is set once the server answers
    void refresh();
  }, [refresh]);

  return { desk, status, refresh };
}
