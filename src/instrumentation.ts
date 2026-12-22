import type { Instrumentation } from "next";

/** Erros de páginas e do servidor. Os das rotas da API já são tratados em lib/api.ts. */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { recordError } = await import("./lib/error-log");
  await recordError("server", request.path, error);
};
