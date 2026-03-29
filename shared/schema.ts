import { pgTable, text, serial, integer, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(), // Simple auth for demo
  baseIncome: numeric("base_income").notNull().default("0"),
});

export const incomes = pgTable("incomes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  source: text("source").notNull(),
  amount: numeric("amount").notNull(),
  date: timestamp("date").defaultNow(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(), // User who paid or incurred the expense
  title: text("title").notNull(),
  amount: numeric("amount").notNull(),
  category: text("category").notNull(), // e.g., 'Utilities', 'Rent', 'Food'
  isShared: boolean("is_shared").default(false),
  date: timestamp("date").defaultNow(),
});

export const goals = pgTable("goals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"), // Null for shared goals
  title: text("title").notNull(),
  targetAmount: numeric("target_amount").notNull(),
  currentAmount: numeric("current_amount").default("0"),
  deadline: timestamp("deadline"),
});

export const budgets = pgTable("budgets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"), // Null for shared/household budgets
  title: text("title").notNull(),
  category: text("category").notNull(),
  monthlyLimit: numeric("monthly_limit").notNull(),
  isRecurring: boolean("is_recurring").default(true),
  recurrenceInterval: text("recurrence_interval").default("monthly"), // "weekly" | "monthly" | "yearly"
});

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertIncomeSchema = createInsertSchema(incomes).omit({ id: true, date: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, date: true });
export const insertGoalSchema = createInsertSchema(goals).omit({ id: true });
export const insertBudgetSchema = createInsertSchema(budgets).omit({ id: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Income = typeof incomes.$inferSelect;
export type InsertIncome = z.infer<typeof insertIncomeSchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Goal = typeof goals.$inferSelect;
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Budget = typeof budgets.$inferSelect;
export type InsertBudget = z.infer<typeof insertBudgetSchema>;
