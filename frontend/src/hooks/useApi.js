import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../services/api";

/**
 * Load data from the API.
 *   const { data, loading, error, reload } = useApi(() => getOverview(), []);
 * The second argument works like useEffect: when it changes, data loads again.
 */
export function useApi(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetcher()
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch((err) =>
        !cancelled && setState({ data: null, loading: false, error: errorMessage(err) })
      );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
