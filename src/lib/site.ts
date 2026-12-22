/**
 * Endereço público do app. Vem das variáveis da Vercel, e nunca do cabeçalho Host, que
 * quem faz a requisição controla: um link de senha não pode apontar para outro site.
 */
export function siteUrl(): string {
  const { VERCEL_ENV, VERCEL_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;
  if (VERCEL_ENV === "preview" && VERCEL_URL) return `https://${VERCEL_URL}`;
  if (VERCEL_PROJECT_PRODUCTION_URL) return `https://${VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
