/** Disparado após qualquer alteração bem-sucedida, para telas que ficam sempre montadas se atualizarem. */
export const MUTATION_EVENT = "pairpocket:mutation";
/** Disparado quando a pessoa logada muda o próprio perfil. */
export const PROFILE_EVENT = "pairpocket:profile";

/** Rotas que mudam a sessão. Depois delas, recarregar dados daria "não autenticado". */
const SESSION_PATHS = ["/api/auth/", "/api/account"];

/** fetch para a API do próprio app: devolve o JSON tipado ou lança um Error com mensagem exibível. */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? "GET",
      ...(init?.body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(init.body),
      }),
    });
  } catch {
    throw new Error("Sem conexão. Verifique a internet e tente novamente.");
  }

  if (res.ok && init?.method && !SESSION_PATHS.some((p) => path.startsWith(p))) window.dispatchEvent(new Event(MUTATION_EVENT));
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !["/api/auth/login", "/api/auth/reset"].includes(path)) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a recarga descarta os dados da sessão expirada
      window.location.assign("/login");
    }
    throw new Error(data?.error ?? "Algo deu errado. Tente novamente.");
  }
  return data as T;
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Algo deu errado. Tente novamente.";
}
