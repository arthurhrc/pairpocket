import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_CATEGORIES } from "../src/lib/categories";
import { refreshDemo } from "../src/lib/demo-data";

const prisma = new PrismaClient();
const DEMO_USERS = [
  { name: "Ana Silva", email: "ana@demo.com" },
  { name: "Carlos Oliveira", email: "carlos@demo.com" },
];

async function main() {
  // Usado nos previews: só cria a demo quando o banco acabou de nascer.
  if (process.argv.includes("--if-empty") && (await prisma.user.count()) > 0) return;

  const realUsers = await prisma.user.count({ where: { email: { notIn: DEMO_USERS.map((u) => u.email) } } });
  if (realUsers > 0) {
    throw new Error(`O banco tem ${realUsers} usuário(s) além da demo. O seed apaga tudo, então foi cancelado.`);
  }

  await prisma.transaction.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
  await prisma.couple.deleteMany();

  const password = await bcrypt.hash("demo123", 12);
  const couple = await prisma.couple.create({
    data: {
      inviteCode: "DEMO01",
      categories: { create: DEFAULT_CATEGORIES.map((c) => ({ ...c, isDefault: true })) },
    },
  });
  const [ana, carlos] = await Promise.all(
    DEMO_USERS.map((user) => prisma.user.create({ data: { ...user, password, coupleId: couple.id } }))
  );
  await refreshDemo(prisma, couple.id, { ana: ana.id, carlos: carlos.id });

  console.log("Seed concluído. Entre com ana@demo.com ou carlos@demo.com, senha demo123.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
