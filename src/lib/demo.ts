import { ApiError } from "./api";

const DEMO_EMAILS = ["ana@demo.com", "carlos@demo.com"];

/** A conta demo é pública: sem isto, qualquer visitante trocaria a senha e trancaria os outros para fora. */
export function assertNotDemo(user: { email: string }) {
  if (DEMO_EMAILS.includes(user.email)) throw new ApiError(403, "A conta de demonstração não pode ser alterada");
}
