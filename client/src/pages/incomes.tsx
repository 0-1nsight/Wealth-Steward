import { useState } from "react";
import { useIncomes, useCreateIncome } from "@/hooks/use-finances";
import { useCurrentUser } from "@/hooks/use-users";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertIncomeSchema } from "@shared/schema";
import { z } from "zod";
import { Plus, Loader2 } from "lucide-react";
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

// Create a client-side schema that coerces strings to numbers
const formSchema = insertIncomeSchema.extend({
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  userId: z.coerce.number(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Incomes() {
  const { user } = useCurrentUser();
  const { data: incomes, isLoading } = useIncomes(user?.id);
  const { mutate: createIncome, isPending } = useCreateIncome();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userId: user?.id,
      source: "",
      amount: 0,
    }
  });

  const onSubmit = (data: FormValues) => {
    createIncome(data, {
      onSuccess: () => {
        setIsOpen(false);
        form.reset();
      }
    });
  };

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900">Income</h1>
          <p className="text-slate-500 mt-2">Track your income sources and history.</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-primary/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0">
              <Plus size={20} />
              Add Income
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Income</DialogTitle>
              <DialogDescription>Record a new source of income.</DialogDescription>
            </DialogHeader>
            
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
              <input type="hidden" {...form.register("userId")} value={user.id} />
              
              <div className="space-y-2">
                <Label htmlFor="source">Source Name</Label>
                <Input 
                  id="source" 
                  placeholder="e.g. Salary, Freelance, Dividend" 
                  {...form.register("source")}
                  className="rounded-xl"
                />
                {form.formState.errors.source && (
                  <p className="text-sm text-red-500">{form.formState.errors.source.message}</p>
                )}
              </div>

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

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full sm:w-auto px-6 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending && <Loader2 className="animate-spin" size={16} />}
                  {isPending ? "Adding..." : "Save Income"}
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
        ) : incomes && incomes.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-slate-100">
                <TableHead className="font-semibold text-slate-500">Date</TableHead>
                <TableHead className="font-semibold text-slate-500">Source</TableHead>
                <TableHead className="text-right font-semibold text-slate-500">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incomes.map((income) => (
                <TableRow key={income.id} className="hover:bg-slate-50/50 border-slate-100">
                  <TableCell className="text-slate-600">
                    {income.date ? format(new Date(income.date), "MMM d, yyyy") : "-"}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900">{income.source}</TableCell>
                  <TableCell className="text-right font-bold text-green-600">
                    +${Number(income.amount).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <DollarSign className="text-slate-300" size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900">No income records</h3>
            <p className="text-slate-500 mt-1">Start tracking your earnings by adding an income source.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Icon for empty state
import { DollarSign } from "lucide-react";
