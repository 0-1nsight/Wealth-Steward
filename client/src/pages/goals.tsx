import { useState } from "react";
import { useGoals, useCreateGoal } from "@/hooks/use-goals";
import { useCurrentUser } from "@/hooks/use-users";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertGoalSchema } from "@shared/schema";
import { z } from "zod";
import { Plus, Loader2, Target, Calendar } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { clsx } from "clsx";
import { Progress } from "@/components/ui/progress";

const formSchema = insertGoalSchema.extend({
  targetAmount: z.coerce.number().min(1, "Target must be at least 1"),
  currentAmount: z.coerce.number().default(0),
  userId: z.coerce.number().optional().nullable(),
  deadline: z.coerce.date().optional().nullable(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Goals() {
  const { user } = useCurrentUser();
  const { data: goals, isLoading } = useGoals();
  const { mutate: createGoal, isPending } = useCreateGoal();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      targetAmount: 0,
      currentAmount: 0,
      userId: user?.id // Default to personal goal
    }
  });

  const onSubmit = (data: FormValues) => {
    createGoal(data, {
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
          <h1 className="text-3xl font-display font-bold text-slate-900">Financial Goals</h1>
          <p className="text-slate-500 mt-2">Set targets and track your savings progress.</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-primary/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0">
              <Plus size={20} />
              Set Goal
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New Financial Goal</DialogTitle>
              <DialogDescription>What are you saving for?</DialogDescription>
            </DialogHeader>
            
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
              <input type="hidden" {...form.register("userId")} value={user.id} />
              
              <div className="space-y-2">
                <Label htmlFor="title">Goal Name</Label>
                <Input 
                  id="title" 
                  placeholder="e.g. New Car, Vacation" 
                  {...form.register("title")}
                  className="rounded-xl"
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-red-500">{form.formState.errors.title.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="targetAmount">Target ($)</Label>
                  <Input 
                    id="targetAmount" 
                    type="number" 
                    placeholder="5000" 
                    {...form.register("targetAmount")}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currentAmount">Saved So Far ($)</Label>
                  <Input 
                    id="currentAmount" 
                    type="number" 
                    placeholder="0" 
                    {...form.register("currentAmount")}
                    className="rounded-xl"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                 <Label htmlFor="deadline">Target Date (Optional)</Label>
                 <Input 
                    id="deadline"
                    type="date"
                    {...form.register("deadline")}
                    className="rounded-xl"
                 />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full sm:w-auto px-6 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isPending && <Loader2 className="animate-spin" size={16} />}
                  {isPending ? "Creating..." : "Set Goal"}
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-12 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : goals && goals.length > 0 ? (
          goals.map((goal) => {
            const current = Number(goal.currentAmount || 0);
            const target = Number(goal.targetAmount);
            const percentage = Math.min(100, Math.round((current / target) * 100));
            
            return (
              <div key={goal.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <Target size={20} />
                  </div>
                  {goal.deadline && (
                    <div className="flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-50 px-2 py-1 rounded-full">
                      <Calendar size={12} />
                      {format(new Date(goal.deadline), "MMM d, yyyy")}
                    </div>
                  )}
                </div>
                
                <h3 className="font-bold text-lg text-slate-900 mb-1">{goal.title}</h3>
                <div className="flex justify-between items-end mb-4">
                    <span className="text-2xl font-bold font-display text-primary">
                        ${current.toLocaleString()}
                    </span>
                    <span className="text-sm font-medium text-slate-500 mb-1">
                        of ${target.toLocaleString()}
                    </span>
                </div>

                <div className="space-y-2">
                  <Progress value={percentage} className="h-2" />
                  <div className="flex justify-end">
                    <span className="text-xs font-bold text-slate-700">{percentage}%</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="text-slate-300" size={32} />
                </div>
                <h3 className="text-lg font-medium text-slate-900">No active goals</h3>
                <p className="text-slate-500 mt-1">Set a savings target to motivate your financial journey.</p>
            </div>
        )}
      </div>
    </div>
  );
}
