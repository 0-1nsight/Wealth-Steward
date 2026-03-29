import { useState } from "react";
import { useExpenses, useCreateExpense, useDeleteExpense, useUpdateExpense } from "@/hooks/use-finances";
import { useCurrentUser } from "@/hooks/use-users";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExpenseSchema } from "@shared/schema";
import type { Expense } from "@shared/schema";
import { z } from "zod";
import { Plus, Loader2, Users, User, Receipt, Pencil, Trash2, MoreHorizontal } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formSchema = insertExpenseSchema.extend({
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  userId: z.coerce.number(),
  isShared: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

const CATEGORIES = [
  "Housing", "Utilities", "Food", "Transportation",
  "Entertainment", "Health", "Shopping", "Other",
];

function ExpenseForm({
  defaultValues,
  onSubmit,
  isPending,
  onCancel,
}: {
  defaultValues: FormValues;
  onSubmit: (data: FormValues) => void;
  isPending: boolean;
  onCancel: () => void;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
      <input type="hidden" {...form.register("userId")} />

      <div className="space-y-2">
        <Label htmlFor="title">Description</Label>
        <Input
          id="title"
          placeholder="e.g. Electricity Bill"
          {...form.register("title")}
          className="rounded-xl"
          data-testid="input-expense-title"
        />
        {form.formState.errors.title && (
          <p className="text-sm text-red-500">{form.formState.errors.title.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount ($)</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            placeholder="0.00"
            {...form.register("amount")}
            className="rounded-xl"
            data-testid="input-expense-amount"
          />
          {form.formState.errors.amount && (
            <p className="text-sm text-red-500">{form.formState.errors.amount.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Category</Label>
          <Select
            onValueChange={(val) => form.setValue("category", val)}
            defaultValue={form.getValues("category")}
          >
            <SelectTrigger className="rounded-xl" data-testid="select-expense-category">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.category && (
            <p className="text-sm text-red-500">{form.formState.errors.category.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-2 pt-2">
        <Checkbox
          id="isShared"
          checked={form.watch("isShared")}
          onCheckedChange={(checked) => form.setValue("isShared", checked as boolean)}
          data-testid="checkbox-expense-shared"
        />
        <Label htmlFor="isShared" className="cursor-pointer font-normal">
          This is a shared household expense
        </Label>
      </div>

      <div className="pt-2 flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-expense">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="bg-destructive hover:bg-destructive/90 text-white"
          data-testid="button-submit-expense"
        >
          {isPending && <Loader2 className="animate-spin mr-2" size={16} />}
          {isPending ? "Saving..." : "Save Expense"}
        </Button>
      </div>
    </form>
  );
}

export default function Expenses() {
  const { user } = useCurrentUser();
  const { data: expenses, isLoading } = useExpenses();
  const { mutate: createExpense, isPending: isCreating } = useCreateExpense();
  const { mutate: deleteExpense, isPending: isDeleting } = useDeleteExpense();
  const { mutate: updateExpense, isPending: isUpdating } = useUpdateExpense();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const handleCreate = (data: FormValues) => {
    createExpense(data, { onSuccess: () => setIsAddOpen(false) });
  };

  const handleUpdate = (data: FormValues) => {
    if (!editingExpense) return;
    updateExpense(
      { id: editingExpense.id, data: { ...data, amount: String(data.amount) } },
      { onSuccess: () => setEditingExpense(null) }
    );
  };

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Expenses</h1>
          <p className="text-slate-500 mt-2">Manage household spending and shared costs.</p>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          data-testid="button-add-expense"
          className="flex items-center justify-center gap-2 bg-destructive hover:bg-destructive/90 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-destructive/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
        >
          <Plus size={20} />
          Add Expense
        </button>
      </div>

      {/* Add Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Expense</DialogTitle>
            <DialogDescription>Record a new expense.</DialogDescription>
          </DialogHeader>
          <ExpenseForm
            defaultValues={{ userId: user.id, title: "", amount: 0, category: "", isShared: false }}
            onSubmit={handleCreate}
            isPending={isCreating}
            onCancel={() => setIsAddOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingExpense} onOpenChange={(open) => { if (!open) setEditingExpense(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Expense</DialogTitle>
            <DialogDescription>Update the details of this expense.</DialogDescription>
          </DialogHeader>
          {editingExpense && (
            <ExpenseForm
              defaultValues={{
                userId: editingExpense.userId,
                title: editingExpense.title,
                amount: Number(editingExpense.amount),
                category: editingExpense.category,
                isShared: editingExpense.isShared ?? false,
              }}
              onSubmit={handleUpdate}
              isPending={isUpdating}
              onCancel={() => setEditingExpense(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : expenses && expenses.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-slate-100">
                <TableHead className="font-semibold text-slate-500">Date</TableHead>
                <TableHead className="font-semibold text-slate-500">Description</TableHead>
                <TableHead className="font-semibold text-slate-500">Category</TableHead>
                <TableHead className="font-semibold text-slate-500 text-center">Type</TableHead>
                <TableHead className="text-right font-semibold text-slate-500">Amount</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id} className="hover:bg-slate-50/50 border-slate-100" data-testid={`row-expense-${expense.id}`}>
                  <TableCell className="text-slate-600">
                    {expense.date ? format(new Date(expense.date), "MMM d, yyyy") : "-"}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900" data-testid={`text-expense-title-${expense.id}`}>
                    {expense.title}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                      {expense.category}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {expense.isShared ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600">
                        <Users size={14} /> Shared
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <User size={14} /> Personal
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-bold text-slate-900">
                    -${Number(expense.amount).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-slate-700"
                          data-testid={`button-menu-expense-${expense.id}`}
                        >
                          <MoreHorizontal size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => setEditingExpense(expense)}
                          data-testid={`button-edit-expense-${expense.id}`}
                        >
                          <Pencil size={14} className="mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => deleteExpense(expense.id)}
                          disabled={isDeleting}
                          className="text-red-600 focus:text-red-600"
                          data-testid={`button-delete-expense-${expense.id}`}
                        >
                          <Trash2 size={14} className="mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Receipt className="text-slate-300" size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900">No expenses yet</h3>
            <p className="text-slate-500 mt-1">Record your spending to track household costs.</p>
          </div>
        )}
      </div>
    </div>
  );
}
