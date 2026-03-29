import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-users";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertBudgetSchema } from "@shared/schema";
import type { Budget, Expense } from "@shared/schema";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, Trash2, RefreshCw, Home, ShoppingCart, Zap, User, Car, HeartPulse, BookOpen, MoreHorizontal } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const CATEGORIES = ["Housing", "Food", "Utilities", "Personal", "Transport", "Healthcare", "Education", "Other"];

const categoryIcon = (cat: string) => {
  const map: Record<string, React.ReactNode> = {
    Housing: <Home size={16} />,
    Food: <ShoppingCart size={16} />,
    Utilities: <Zap size={16} />,
    Personal: <User size={16} />,
    Transport: <Car size={16} />,
    Healthcare: <HeartPulse size={16} />,
    Education: <BookOpen size={16} />,
    Other: <MoreHorizontal size={16} />,
  };
  return map[cat] ?? <MoreHorizontal size={16} />;
};

const intervalLabel: Record<string, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

const formSchema = insertBudgetSchema.extend({
  monthlyLimit: z.coerce.number().positive("Limit must be greater than 0"),
  userId: z.coerce.number().nullable().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Budget() {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);

  const { data: budgets = [], isLoading: budgetsLoading } = useQuery<Budget[]>({
    queryKey: ["/api/budgets"],
  });

  const { data: expenses = [] } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      category: "Housing",
      monthlyLimit: 0,
      isRecurring: true,
      recurrenceInterval: "monthly",
      userId: null,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: FormValues) =>
      apiRequest("POST", "/api/budgets", {
        ...data,
        monthlyLimit: String(data.monthlyLimit),
        userId: data.userId ?? null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      form.reset({
        title: "",
        category: "Housing",
        monthlyLimit: 0,
        isRecurring: true,
        recurrenceInterval: "monthly",
        userId: null,
      });
      setShowForm(false);
      toast({ title: "Budget created", description: "Your budget has been added." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create budget.", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/budgets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      toast({ title: "Budget removed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove budget.", variant: "destructive" });
    },
  });

  const onSubmit = (values: FormValues) => {
    createMutation.mutate(values);
  };

  // Compute spent per category from expenses this month
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const spentByCategory = expenses.reduce<Record<string, number>>((acc, expense) => {
    const expDate = expense.date ? new Date(expense.date) : null;
    const isThisMonth = expDate
      ? expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear
      : true;
    if (isThisMonth) {
      acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
    }
    return acc;
  }, {});

  const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.monthlyLimit), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (spentByCategory[b.category] || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900" data-testid="text-budget-title">Budget Planner</h1>
          <p className="text-slate-500 text-sm mt-1">Manage recurring expenses and monthly spending limits</p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          data-testid="button-add-budget"
          className="flex items-center gap-2"
        >
          <PlusCircle size={16} />
          Add Budget
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card data-testid="card-total-budgeted">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Budgeted</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">${totalBudgeted.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">per month</p>
          </CardContent>
        </Card>
        <Card data-testid="card-total-spent">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Spent This Month</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">${totalSpent.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-1">across all categories</p>
          </CardContent>
        </Card>
        <Card data-testid="card-remaining">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Remaining</p>
            <p className={`text-2xl font-bold mt-1 ${totalBudgeted - totalSpent >= 0 ? "text-green-600" : "text-red-600"}`}>
              ${Math.abs(totalBudgeted - totalSpent).toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-1">{totalBudgeted - totalSpent >= 0 ? "under budget" : "over budget"}</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Budget Form */}
      {showForm && (
        <Card data-testid="card-budget-form">
          <CardHeader>
            <CardTitle className="text-base">New Budget</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Monthly Rent" data-testid="input-budget-title" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-budget-category">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {CATEGORIES.map((cat) => (
                              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="monthlyLimit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Monthly Limit ($)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            step={0.01}
                            placeholder="500"
                            data-testid="input-budget-limit"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recurrenceInterval"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Recurrence</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value ?? "monthly"}>
                          <FormControl>
                            <SelectTrigger data-testid="select-budget-interval">
                              <SelectValue placeholder="Select interval" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="yearly">Yearly</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                  <FormField
                    control={form.control}
                    name="isRecurring"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2 space-y-0">
                        <FormControl>
                          <Switch
                            checked={field.value ?? true}
                            onCheckedChange={field.onChange}
                            data-testid="switch-is-recurring"
                          />
                        </FormControl>
                        <Label className="text-sm text-slate-700">Recurring expense</Label>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="userId"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2 space-y-0">
                        <FormControl>
                          <Switch
                            checked={field.value === null || field.value === undefined}
                            onCheckedChange={(checked) => field.onChange(checked ? null : user?.id)}
                            data-testid="switch-shared-budget"
                          />
                        </FormControl>
                        <Label className="text-sm text-slate-700">Shared (household)</Label>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-budget">
                    {createMutation.isPending ? "Saving..." : "Save Budget"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)} data-testid="button-cancel-budget">
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* Budget List */}
      {budgetsLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-slate-500">
            <p className="text-lg font-medium">No budgets yet</p>
            <p className="text-sm mt-1">Add a budget to track your monthly spending limits.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {budgets.map((budget) => {
            const spent = spentByCategory[budget.category] || 0;
            const limit = Number(budget.monthlyLimit);
            const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
            const isOver = spent > limit;
            const isShared = budget.userId === null;

            return (
              <Card key={budget.id} data-testid={`card-budget-${budget.id}`} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                        {categoryIcon(budget.category)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-slate-900 truncate" data-testid={`text-budget-name-${budget.id}`}>
                            {budget.title}
                          </p>
                          <Badge variant="secondary" className="text-xs">
                            {budget.category}
                          </Badge>
                          {budget.isRecurring && (
                            <Badge variant="outline" className="text-xs flex items-center gap-1">
                              <RefreshCw size={10} />
                              {intervalLabel[budget.recurrenceInterval ?? "monthly"] ?? budget.recurrenceInterval}
                            </Badge>
                          )}
                          {isShared && (
                            <Badge className="text-xs bg-blue-100 text-blue-700 border-0">
                              Shared
                            </Badge>
                          )}
                        </div>
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-500">
                              ${spent.toLocaleString()} <span className="text-slate-400">/ ${limit.toLocaleString()}</span>
                            </span>
                            <span className={`font-semibold ${isOver ? "text-red-600" : "text-green-600"}`}>
                              {isOver ? `$${(spent - limit).toLocaleString()} over` : `$${(limit - spent).toLocaleString()} left`}
                            </span>
                          </div>
                          <Progress
                            value={pct}
                            className={`h-2 ${isOver ? "[&>div]:bg-red-500" : "[&>div]:bg-green-500"}`}
                            data-testid={`progress-budget-${budget.id}`}
                          />
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-400 hover:text-red-500 flex-shrink-0"
                      onClick={() => deleteMutation.mutate(budget.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-budget-${budget.id}`}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
