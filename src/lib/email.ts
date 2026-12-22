/** O envio fica desligado até RESEND_API_KEY e EMAIL_FROM existirem. */
export function isEmailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(message: { to: string; subject: string; text: string }): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, ...message }),
    signal: AbortSignal.timeout(10_000),
  });
  // O corpo da resposta pode repetir o endereço, então só o status vai para o erro.
  if (!res.ok) throw new Error(`Envio de e-mail falhou com status ${res.status}`);
}
