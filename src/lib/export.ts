import type { TransactionWithRelations } from "@/types";
import { formatDate } from "./dates";
import { amountToInput } from "./money";

function csvCell(value: string): string {
  // Planilhas executam células que começam com estes caracteres como fórmula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function transactionsToCSV(transactions: TransactionWithRelations[]): string {
  const header = ["Data", "Tipo", "Categoria", "Descrição", "Valor", "Responsável"];
  const rows = transactions.map((tx) => [
    formatDate(tx.date),
    tx.type === "income" ? "Receita" : "Despesa",
    csvCell(tx.category.name),
    csvCell(tx.description),
    `${tx.type === "expense" ? "-" : ""}${amountToInput(tx.amount)}`,
    csvCell(tx.user.name),
  ]);
  return [header, ...rows].map((r) => r.join(";")).join("\r\n");
}

export function downloadCSV(csv: string, filename: string): void {
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
