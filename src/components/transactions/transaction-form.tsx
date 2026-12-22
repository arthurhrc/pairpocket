"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/toaster";
import { isIncomeCategory } from "@/lib/categories";
import { api, errorMessage } from "@/lib/client";
import { toISODate, todayISO } from "@/lib/dates";
import { amountToInput, parseAmount } from "@/lib/money";
import type { Category, PartnerSummary, TransactionWithRelations } from "@/types";
import { initialSplit, SplitFields, splitRatioOf } from "./split-fields";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.string().refine((v) => parseAmount(v) > 0, "Informe um valor maior que zero"),
  description: z.string().trim().min(2, "Mínimo de 2 caracteres").max(200, "Máximo de 200 caracteres"),
  date: z.string().min(1, "Informe a data"),
  categoryId: z.string().min(1, "Selecione uma categoria"),
  isRecurring: z.boolean(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  categories: Category[];
  partners: PartnerSummary[];
  /** Pessoa logada, sugerida como quem pagou. */
  userId: string;
  transaction?: TransactionWithRelations;
  onSaved: () => void;
}

const TYPES = [
  { value: "expense", label: "Despesa", active: "border-red-500 bg-red-50 text-red-700" },
  { value: "income", label: "Receita", active: "border-green-500 bg-green-50 text-green-700" },
] as const;

export function TransactionForm({ categories, partners, userId, transaction, onSaved }: Props) {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [split, setSplit] = useState(() => initialSplit(transaction?.userId ?? userId, transaction?.splitRatio ?? null));

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: transaction
      ? {
          type: transaction.type,
          amount: amountToInput(transaction.amount),
          description: transaction.description,
          date: toISODate(transaction.date),
          categoryId: transaction.categoryId,
          isRecurring: transaction.isRecurring,
        }
      : { type: "expense", amount: "", description: "", date: todayISO(), categoryId: "", isRecurring: false },
  });
  const type = useWatch({ control, name: "type" });
  const categoryId = useWatch({ control, name: "categoryId" });
  const amount = useWatch({ control, name: "amount" });

  const matching = categories.filter((c) => isIncomeCategory(c) === (type === "income"));
  const others = categories.filter((c) => !matching.includes(c));
  const categoryGroups = [
    { label: type === "income" ? "Receitas" : "Despesas", items: matching },
    { label: "Outras", items: others },
  ].filter((g) => g.items.length > 0);

  function changeType(next: FormData["type"]) {
    if (next === type) return;
    setValue("type", next);
    setValue("categoryId", "");
  }

  async function onSubmit(data: FormData) {
    const splitRatio = data.type === "expense" ? splitRatioOf(split, partners) : null;
    if (splitRatio === undefined) return;
    setSubmitting(true);
    try {
      await api(transaction ? `/api/transactions/${transaction.id}` : "/api/transactions", {
        method: transaction ? "PATCH" : "POST",
        body: { ...data, amount: parseAmount(data.amount), paidBy: split.paidBy, splitRatio },
      });
      toast({ title: transaction ? "Transação atualizada!" : "Transação salva!", variant: "success" });
      onSaved();
    } catch (e) {
      toast({ title: "Não foi possível salvar", description: errorMessage(e), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de transação">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => changeType(t.value)}
            aria-pressed={type === t.value}
            className={`rounded-lg border-2 p-3 text-sm font-medium transition-colors ${type === t.value ? t.active : "border-gray-200 text-gray-600"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tx-amount">Valor (R$)</Label>
          <Input id="tx-amount" inputMode="decimal" autoComplete="off" placeholder="0,00" autoFocus aria-invalid={!!errors.amount} {...register("amount")} />
          {errors.amount && <p className="text-xs text-red-600">{errors.amount.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-date">Data</Label>
          <Input id="tx-date" type="date" aria-invalid={!!errors.date} {...register("date")} />
          {errors.date && <p className="text-xs text-red-600">{errors.date.message}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tx-description">Descrição</Label>
        <Input id="tx-description" placeholder={type === "income" ? "Ex: Salário" : "Ex: Mercado semanal"} aria-invalid={!!errors.description} {...register("description")} />
        {errors.description && <p className="text-xs text-red-600">{errors.description.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tx-category">Categoria</Label>
        {/* O Radix dispara onValueChange com "" ao limpar o valor por código. */}
        <Select value={categoryId} onValueChange={(v) => v && setValue("categoryId", v, { shouldValidate: true })}>
          <SelectTrigger id="tx-category" aria-invalid={!!errors.categoryId}>
            <SelectValue placeholder="Selecione..." />
          </SelectTrigger>
          <SelectContent>
            {categoryGroups.map((group) => (
              <SelectGroup key={group.label}>
                <SelectLabel className="px-2 py-1 text-xs text-gray-500">{group.label}</SelectLabel>
                {group.items.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        {errors.categoryId && <p className="text-xs text-red-600">{errors.categoryId.message}</p>}
      </div>
      {partners.length > 1 && (
        <SplitFields isExpense={type === "expense"} amount={parseAmount(amount)} partners={partners} value={split} onChange={setSplit} />
      )}
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
        <input type="checkbox" {...register("isRecurring")} className="h-4 w-4 rounded border-gray-300 accent-indigo-600" />
        Repete todo mês
      </label>
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Salvando..." : transaction ? "Salvar alterações" : "Salvar transação"}
      </Button>
    </form>
  );
}
