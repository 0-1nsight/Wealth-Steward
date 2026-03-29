import { users, incomes, expenses, goals, budgets, type User, type InsertUser, type Income, type InsertIncome, type Expense, type InsertExpense, type Goal, type InsertGoal, type Budget, type InsertBudget } from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  listUsers(): Promise<User[]>;

  // Incomes
  createIncome(income: InsertIncome): Promise<Income>;
  getIncomesByUser(userId: number): Promise<Income[]>;
  getAllIncomes(): Promise<Income[]>;

  // Expenses
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpense(id: number, expense: Partial<InsertExpense>): Promise<Expense | undefined>;
  deleteExpense(id: number): Promise<boolean>;
  listExpenses(): Promise<Expense[]>;

  // Goals
  createGoal(goal: InsertGoal): Promise<Goal>;
  listGoals(): Promise<Goal[]>;

  // Budgets
  createBudget(budget: InsertBudget): Promise<Budget>;
  listBudgets(): Promise<Budget[]>;
  deleteBudget(id: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private incomes: Map<number, Income>;
  private expenses: Map<number, Expense>;
  private goals: Map<number, Goal>;
  private budgets: Map<number, Budget>;
  private currentId: { [key: string]: number };

  constructor() {
    this.users = new Map();
    this.incomes = new Map();
    this.expenses = new Map();
    this.goals = new Map();
    this.budgets = new Map();
    this.currentId = { users: 1, incomes: 1, expenses: 1, goals: 1, budgets: 1 };
  }

  // Users
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId.users++;
    const user: User = { ...insertUser, id, baseIncome: insertUser.baseIncome || "0" };
    this.users.set(id, user);
    return user;
  }

  async listUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Incomes
  async createIncome(insertIncome: InsertIncome): Promise<Income> {
    const id = this.currentId.incomes++;
    const income: Income = { ...insertIncome, id, date: new Date() };
    this.incomes.set(id, income);
    
    // Update user base income logic could go here, but for now we just track specific income entries
    return income;
  }

  async getIncomesByUser(userId: number): Promise<Income[]> {
    return Array.from(this.incomes.values()).filter(i => i.userId === userId);
  }

  async getAllIncomes(): Promise<Income[]> {
    return Array.from(this.incomes.values());
  }

  // Expenses
  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const id = this.currentId.expenses++;
    const expense: Expense = { ...insertExpense, id, date: new Date() };
    this.expenses.set(id, expense);
    return expense;
  }

  async updateExpense(id: number, updates: Partial<InsertExpense>): Promise<Expense | undefined> {
    const existing = this.expenses.get(id);
    if (!existing) return undefined;
    const updated: Expense = { ...existing, ...updates };
    this.expenses.set(id, updated);
    return updated;
  }

  async deleteExpense(id: number): Promise<boolean> {
    return this.expenses.delete(id);
  }

  async listExpenses(): Promise<Expense[]> {
    return Array.from(this.expenses.values());
  }

  // Goals
  async createGoal(insertGoal: InsertGoal): Promise<Goal> {
    const id = this.currentId.goals++;
    const goal: Goal = { 
      ...insertGoal, 
      id, 
      currentAmount: insertGoal.currentAmount || "0",
      deadline: insertGoal.deadline ? new Date(insertGoal.deadline) : null 
    };
    this.goals.set(id, goal);
    return goal;
  }

  async listGoals(): Promise<Goal[]> {
    return Array.from(this.goals.values());
  }

  // Budgets
  async createBudget(insertBudget: InsertBudget): Promise<Budget> {
    const id = this.currentId.budgets++;
    const budget: Budget = {
      ...insertBudget,
      id,
      isRecurring: insertBudget.isRecurring ?? true,
      recurrenceInterval: insertBudget.recurrenceInterval ?? "monthly",
      userId: insertBudget.userId ?? null,
    };
    this.budgets.set(id, budget);
    return budget;
  }

  async listBudgets(): Promise<Budget[]> {
    return Array.from(this.budgets.values());
  }

  async deleteBudget(id: number): Promise<boolean> {
    return this.budgets.delete(id);
  }
}

export const storage = new MemStorage();
