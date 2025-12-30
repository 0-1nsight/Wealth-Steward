import { useState } from "react";
import { useExpenses, useCreateExpense } from "@/hooks/use-finances";
import { useCurrentUser } from "@/hooks/use-users";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExpenseSchema } from "@shared/schema";
import { z } from "zod";
import { Plus, Loader2, Users, User, Receipt } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { clsx } from "clsx";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";

const formSchema = insertExpenseSchema.extend({
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  userId: z.coerce.number(),
  isShared: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

const CATEGORIES = [
  "Housing", "Utilities", "Food", "Transportation", 
  "Entertainment", "Health", "Shopping", "Other"
];

export default function Expenses() {
  const { user } = useCurrentUser();
  const { data: expenses, isLoading } = useExpenses();
  const { mutate: createExpense, isPending } = useCreateExpense();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userId: user?.id,
      title: "",
      amount: 0,
      category: "",
      isShared: false,
    }
  });

  const onSubmit = (data: FormValues) => {
    createExpense(data, {
      onSuccess: () => {
        setIsOpen(false);
        form.reset({
            userId: user?.id,
            title: "",
            amount: 0,
            category: "",
            isShared: false,
        });
      }
    });
  };

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Expenses</h1>
          <p className="text-slate-500 mt-2">Manage household spending and shared costs.</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center justify-center gap-2 bg-destructive hover:bg-destructive/90 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-destructive/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0">
              <Plus size={20} />
              Add Expense
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Log Expense</DialogTitle>
              <DialogDescription>Record a new expense.</DialogDescription>
            </DialogHeader>
            
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
              <input type="hidden" {...form.register("userId")} value={user.id} />
              
              <div className="space-y-2">
                <Label htmlFor="title">Description</Label>
                <Input 
                  id="title" 
                  placeholder="e.g. Electricity Bill" 
                  {...form.register("title")}
                  className="rounded-xl"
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
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(cat => (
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
                />
                <Label htmlFor="isShared" className="cursor-pointer font-normal">
                    This is a shared household expense
                </Label>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full sm:w-auto px-6 py-2.5 bg-destructive text-white rounded-xl font-medium hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending && <Loader2 className="animate-spin" size={16} />}
                  {isPending ? "Adding..." : "Save Expense"}
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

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
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id} className="hover:bg-slate-50/50 border-slate-100">
                  <TableCell className="text-slate-600">
                    {expense.date ? format(new Date(expense.date), "MMM d, yyyy") : "-"}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900">{expense.title}</TableCell>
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
