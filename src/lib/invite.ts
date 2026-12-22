// Sem 0/O e 1/I/L para o código poder ser ditado ou digitado sem confusão.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const LENGTH = 8;

export function generateInviteCode(): string {
  let code = "";
  while (code.length < LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH * 2))) {
      // Descarta a sobra para não favorecer as primeiras letras.
      if (byte < 256 - (256 % ALPHABET.length)) code += ALPHABET[byte % ALPHABET.length];
      if (code.length === LENGTH) break;
    }
  }
  return code;
}

/** Códigos antigos são minúsculos e os novos maiúsculos: tenta as três formas. */
export function inviteCodeVariants(input: string): string[] {
  const code = input.trim();
  return [...new Set([code, code.toLowerCase(), code.toUpperCase()])];
}
