// Build da Vercel. Produção e preview têm bancos separados:
// - produção aplica as migrações em DATABASE_URL;
// - preview usa só PREVIEW_DATABASE_URL e PREVIEW_DIRECT_URL, um banco descartável.
import { spawnSync } from "node:child_process";

const { VERCEL_ENV, DATABASE_URL, PREVIEW_DATABASE_URL, PREVIEW_DIRECT_URL } = process.env;
const env = { ...process.env };

function tryRun(command) {
  console.log(`> ${command}`);
  return spawnSync(command, { env, stdio: "inherit", shell: true }).status === 0;
}

function run(command) {
  if (!tryRun(command)) process.exit(1);
}

/** Identifica o banco sem considerar se a conexão passa pelo pooler. */
function databaseOf(url) {
  const { host, pathname } = new URL(url);
  return host.replace("-pooler", "") + pathname;
}

run("prisma generate");

if (VERCEL_ENV === "production") {
  run("prisma migrate deploy");
} else if (VERCEL_ENV === "preview") {
  if (!PREVIEW_DATABASE_URL || !PREVIEW_DIRECT_URL) {
    throw new Error("Preview sem banco próprio: defina PREVIEW_DATABASE_URL e PREVIEW_DIRECT_URL.");
  }
  const production = DATABASE_URL && databaseOf(DATABASE_URL);
  if ([PREVIEW_DATABASE_URL, PREVIEW_DIRECT_URL].some((url) => databaseOf(url) === production)) {
    throw new Error("O banco de preview é o mesmo de produção. Build cancelado.");
  }
  env.DATABASE_URL = PREVIEW_DATABASE_URL;
  env.DIRECT_URL = PREVIEW_DIRECT_URL;

  // Branches diferentes podem deixar migrações incompatíveis neste banco. Nesse caso ele é recriado.
  if (!tryRun("prisma migrate deploy")) run("prisma migrate reset --force --skip-seed --skip-generate");
  run("tsx prisma/seed.ts --if-empty");
}

run("next build");
