import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertIncome, type InsertExpense } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// === INCOMES ===

export function useIncomes(userId?: number) {
  // If no userId provided, don't run query (dependent query)
  const enabled = !!userId;
  const path = userId ? buildUrl(api.incomes.list.path, { userId }) : "";

  return useQuery({
    queryKey: [path, userId],
    enabled,
    queryFn: async () => {
      const res = await fetch(path);
      if (!res.ok) throw new Error("Failed to fetch incomes");
      return api.incomes.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateIncome() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertIncome) => {
      const res = await fetch(api.incomes.create.path, {
        method: api.incomes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error("Failed to add income");
      return api.incomes.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [buildUrl(api.incomes.list.path, { userId: data.userId })] });
      queryClient.invalidateQueries({ queryKey: [api.expenses.split.path] }); // Income changes split
      toast({ title: "Income Added", description: "Your income has been recorded." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not add income.", variant: "destructive" });
    }
  });
}

// === EXPENSES ===

export function useExpenses() {
  return useQuery({
    queryKey: [api.expenses.list.path],
    queryFn: async () => {
      const res = await fetch(api.expenses.list.path);
      if (!res.ok) throw new Error("Failed to fetch expenses");
      return api.expenses.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertExpense) => {
      const res = await fetch(api.expenses.create.path, {
        method: api.expenses.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error("Failed to create expense");
      return api.expenses.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.expenses.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.expenses.split.path] });
      toast({ title: "Expense Added", description: "Expense tracked successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not add expense.", variant: "destructive" });
    }
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete expense");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.expenses.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.expenses.split.path] });
      toast({ title: "Expense Deleted", description: "Expense removed successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not delete expense.", variant: "destructive" });
    }
  });
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertExpense> }) => {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update expense");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.expenses.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.expenses.split.path] });
      toast({ title: "Expense Updated", description: "Changes saved successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not update expense.", variant: "destructive" });
    }
  });
}

export function useExpenseSplit() {
  return useQuery({
    queryKey: [api.expenses.split.path],
    queryFn: async () => {
      const res = await fetch(api.expenses.split.path);
      if (!res.ok) throw new Error("Failed to fetch split data");
      return api.expenses.split.responses[200].parse(await res.json());
    },
  });
}
