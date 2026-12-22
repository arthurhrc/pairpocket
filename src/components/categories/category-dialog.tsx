"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { INCOME_COLOR, isIncomeCategory } from "@/lib/categories";
import { api, errorMessage } from "@/lib/client";
import type { Category } from "@/types";

const ICONS = ["🏠", "🛒", "🚗", "💊", "🎬", "📚", "💡", "👕", "🐾", "📦", "🎮", "✈️", "💰", "🍕", "🎁", "💪", "🏋️", "🎵"];
const EXPENSE_COLORS = ["#6366f1", "#f59e0b", "#3b82f6", "#10b981", "#ec4899", "#8b5cf6", "#06b6d4", "#f97316", "#84cc16", "#ef4444", "#6b7280"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Quando informada, o diálogo edita em vez de criar. */
  category?: Category;
  onSaved: () => void;
}

export function CategoryDialog({ open, onOpenChange, category, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{category ? "Editar categoria" : "Nova categoria"}</DialogTitle></DialogHeader>
        <CategoryForm category={category} onSaved={() => { onOpenChange(false); onSaved(); }} />
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({ category, onSaved }: Pick<Props, "category" | "onSaved">) {
  const { toast } = useToast();
  const wasIncome = category ? isIncomeCategory(category) : false;
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "📦");
  const [income, setIncome] = useState(wasIncome);
  const [color, setColor] = useState(category && !wasIncome ? category.color : EXPENSE_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Informe o nome");
    setSaving(true);
    setError("");
    try {
      await api(category ? `/api/categories/${category.id}` : "/api/categories", {
        method: category ? "PATCH" : "POST",
        body: { name: name.trim(), icon, color: income ? INCOME_COLOR : color },
      });
      toast({ title: category ? "Categoria atualizada!" : "Categoria criada!", variant: "success" });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="category-name">Nome</Label>
        <Input id="category-name" maxLength={50} placeholder="Ex: Academia" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>
      <div className="space-y-1.5">
        <Label>Usada para</Label>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Usada para">
          {[{ value: false, label: "Despesas" }, { value: true, label: "Receitas" }].map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => setIncome(option.value)}
              aria-pressed={income === option.value}
              className={`h-11 rounded-lg border-2 text-sm font-medium transition-colors ${income === option.value ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-gray-200 text-gray-600"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Ícone</Label>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-9" role="group" aria-label="Selecionar ícone">
          {ICONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setIcon(option)}
              aria-label={`Ícone ${option}`}
              aria-pressed={icon === option}
              className={`h-11 rounded-lg text-lg transition-colors ${icon === option ? "bg-indigo-100 ring-2 ring-indigo-500" : "hover:bg-gray-100"}`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {!income && (
        <div className="space-y-1.5">
          <Label>Cor</Label>
          <div className="grid grid-cols-6 gap-2" role="group" aria-label="Selecionar cor">
            {EXPENSE_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setColor(option)}
                aria-label={`Cor ${option}`}
                aria-pressed={color === option}
                className={`h-10 w-10 rounded-full ${color === option ? "ring-2 ring-gray-500 ring-offset-2" : ""}`}
                style={{ backgroundColor: option }}
              />
            ))}
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Button type="submit" className="w-full" disabled={saving}>
        {saving ? "Salvando..." : category ? "Salvar alterações" : "Criar categoria"}
      </Button>
    </form>
  );
}
