import { createHash } from "node:crypto";

// Sem 0/O e 1/I/L para o código poder ser ditado ou digitado sem confusão.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const RECOVERY_LENGTH = 20;

function randomCode(length: number): string {
  let code = "";
  while (code.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      // Descarta a sobra para não favorecer as primeiras letras.
      if (byte < 256 - (256 % ALPHABET.length)) code += ALPHABET[byte % ALPHABET.length];
      if (code.length === length) break;
    }
  }
  return code;
}

export function generateInviteCode(): string {
  return randomCode(8);
}

/** Códigos antigos são minúsculos e os novos maiúsculos: tenta as três formas. */
export function inviteCodeVariants(input: string): string[] {
  const code = input.trim();
  return [...new Set([code, code.toLowerCase(), code.toUpperCase()])];
}

/** Código que substitui a senha esquecida, no formato XXXXX-XXXXX-XXXXX-XXXXX. */
export function generateRecoveryCode(): string {
  return randomCode(RECOVERY_LENGTH).match(/.{5}/g)!.join("-");
}

/**
 * Só o hash vai para o banco. SHA-256 basta aqui, ao contrário das senhas: são 99 bits
 * aleatórios, impossíveis de adivinhar por tentativa. Ignora caixa, espaços e hífens.
 */
export function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(code.toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");
}
