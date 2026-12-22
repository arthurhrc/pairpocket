"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./client";

interface State<T> {
  key: string;
  data?: T;
  error?: string;
}

/**
 * Busca `path` e refaz a busca quando ele muda. Mantém o dado anterior na tela
 * durante a recarga e ignora respostas que chegam fora de ordem.
 */
export function useApi<T>(path: string) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<State<T>>({ key: "" });
  const key = `${path}#${version}`;

  useEffect(() => {
    let active = true;
    api<T>(path)
      .then((data) => active && setState({ key, data }))
      .catch((e) => active && setState((prev) => ({ key, data: prev.data, error: errorMessage(e) })));
    return () => {
      active = false;
    };
  }, [path, key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: state.data, error: state.key === key ? state.error : undefined, loading: state.key !== key, reload };
}
