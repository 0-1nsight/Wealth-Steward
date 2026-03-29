import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertUserSchema, insertIncomeSchema, insertExpenseSchema, insertGoalSchema, insertBudgetSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Users
  app.get(api.users.list.path, async (req, res) => {
    const users = await storage.listUsers();
    res.json(users);
  });

  app.post(api.users.create.path, async (req, res) => {
    try {
      const input = insertUserSchema.parse(req.body);
      const user = await storage.createUser(input);
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.users.login.path, async (req, res) => {
    const { username, password } = req.body;
    let user = await storage.getUserByUsername(username);
    
    // Auto-create for demo/in-memory simplicity if not exists
    // In a real app, we would validate password
    if (!user) {
      user = await storage.createUser({ username, password, baseIncome: "0" });
    } else if (user.password !== password) {
       return res.status(401).json({ message: "Invalid credentials" });
    }
    
    res.json(user);
  });

  // Incomes
  app.post(api.incomes.create.path, async (req, res) => {
    try {
      const bodySchema = insertIncomeSchema.extend({
        amount: z.coerce.string(),
        userId: z.coerce.number(),
      });
      const input = bodySchema.parse(req.body);
      const income = await storage.createIncome(input);
      res.status(201).json(income);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.incomes.list.path, async (req, res) => {
    const userId = Number(req.params.userId);
    const incomes = await storage.getIncomesByUser(userId);
    res.json(incomes);
  });

  // Expenses
  app.post(api.expenses.create.path, async (req, res) => {
    try {
      const bodySchema = insertExpenseSchema.extend({
        amount: z.coerce.string(),
        userId: z.coerce.number(),
      });
      const input = bodySchema.parse(req.body);
      const expense = await storage.createExpense(input);
      res.status(201).json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.expenses.list.path, async (req, res) => {
    const expenses = await storage.listExpenses();
    res.json(expenses);
  });

  app.patch(api.expenses.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const bodySchema = insertExpenseSchema.partial().extend({
        amount: z.coerce.string().optional(),
        userId: z.coerce.number().optional(),
      });
      const updates = bodySchema.parse(req.body);
      const expense = await storage.updateExpense(id, updates);
      if (!expense) return res.status(404).json({ message: "Expense not found" });
      res.json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.expenses.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await storage.deleteExpense(id);
    if (!deleted) return res.status(404).json({ message: "Expense not found" });
    res.json({ success: true });
  });

  app.get(api.expenses.split.path, async (req, res) => {
    const users = await storage.listUsers();
    const incomes = await storage.getAllIncomes();
    const expenses = await storage.listExpenses();

    // 1. Calculate total income per user
    const userIncomes = new Map<number, number>();
    let totalHouseholdIncome = 0;

    users.forEach(u => userIncomes.set(u.id, 0));
    incomes.forEach(inc => {
      const current = userIncomes.get(inc.userId) || 0;
      const amount = Number(inc.amount);
      userIncomes.set(inc.userId, current + amount);
      totalHouseholdIncome += amount;
    });

    // 2. Calculate Shared Expenses Total
    const sharedExpenses = expenses.filter(e => e.isShared);
    const totalSharedExpenses = sharedExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

    // 3. Calculate Split
    const result = users.map(user => {
      const myIncome = userIncomes.get(user.id) || 0;
      // Avoid division by zero
      const shareRatio = totalHouseholdIncome > 0 ? myIncome / totalHouseholdIncome : (1 / users.length);
      const expectedContribution = totalSharedExpenses * shareRatio;
      
      // Calculate what they actually paid towards shared expenses
      const paidForShared = sharedExpenses
        .filter(e => e.userId === user.id)
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const owedAmount = expectedContribution - paidForShared;

      return {
        userId: user.id,
        username: user.username,
        totalContribution: myIncome,
        sharePercentage: (shareRatio * 100).toFixed(1) + '%',
        owedAmount: Number(owedAmount.toFixed(2)), // Positive means they owe money, Negative means they are owed
      };
    });

    res.json(result);
  });

  // Goals
  app.post(api.goals.create.path, async (req, res) => {
    try {
      const bodySchema = insertGoalSchema.extend({
        targetAmount: z.coerce.string(),
        currentAmount: z.coerce.string().optional(),
        userId: z.coerce.number().nullable(),
      });
      const input = bodySchema.parse(req.body);
      const goal = await storage.createGoal(input);
      res.status(201).json(goal);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.goals.list.path, async (req, res) => {
    const goals = await storage.listGoals();
    res.json(goals);
  });

  // Budgets
  app.post(api.budgets.create.path, async (req, res) => {
    try {
      const bodySchema = insertBudgetSchema.extend({
        monthlyLimit: z.coerce.string(),
        userId: z.coerce.number().nullable().optional(),
      });
      const input = bodySchema.parse(req.body);
      const budget = await storage.createBudget(input);
      res.status(201).json(budget);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.budgets.list.path, async (req, res) => {
    const budgets = await storage.listBudgets();
    res.json(budgets);
  });

  app.delete(api.budgets.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await storage.deleteBudget(id);
    if (!deleted) {
      return res.status(404).json({ message: "Budget not found" });
    }
    res.json({ success: true });
  });

  // Seed Data
  if ((await storage.listUsers()).length === 0) {
    const user1 = await storage.createUser({ username: "alice", password: "password", baseIncome: "0" });
    const user2 = await storage.createUser({ username: "bob", password: "password", baseIncome: "0" });

    await storage.createIncome({ userId: user1.id, source: "Salary", amount: "5000" });
    await storage.createIncome({ userId: user2.id, source: "Freelance", amount: "3000" });

    await storage.createExpense({ userId: user1.id, title: "Rent", amount: "2000", category: "Housing", isShared: true });
    await storage.createExpense({ userId: user2.id, title: "Groceries", amount: "400", category: "Food", isShared: true });
    await storage.createExpense({ userId: user1.id, title: "Coffee", amount: "5", category: "Personal", isShared: false });

    await storage.createGoal({ userId: null, title: "Vacation Fund", targetAmount: "5000", currentAmount: "1200", deadline: new Date("2024-12-31") });

    await storage.createBudget({ userId: null, title: "Monthly Rent", category: "Housing", monthlyLimit: "2000", isRecurring: true, recurrenceInterval: "monthly" });
    await storage.createBudget({ userId: null, title: "Groceries", category: "Food", monthlyLimit: "600", isRecurring: true, recurrenceInterval: "monthly" });
    await storage.createBudget({ userId: user1.id, title: "Personal Entertainment", category: "Personal", monthlyLimit: "150", isRecurring: true, recurrenceInterval: "monthly" });
    await storage.createBudget({ userId: null, title: "Utilities", category: "Utilities", monthlyLimit: "250", isRecurring: true, recurrenceInterval: "monthly" });
  }

  return httpServer;
}
