import { useExpenseSplit, useExpenses, useIncomes } from "@/hooks/use-finances";
import { useCurrentUser } from "@/hooks/use-users";
import { StatCard } from "@/components/ui/stat-card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";
import { DollarSign, Users, CreditCard, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export default function Dashboard() {
  const { user } = useCurrentUser();
  const { data: splitData, isLoading: isSplitLoading } = useExpenseSplit();
  const { data: expenses } = useExpenses();
  
  // We need to fetch incomes for the chart context, but for dashboard summary
  // we might want aggregate data. For now, let's use the split data which has totals.
  
  if (!user) return null; // Should be handled by layout but safety check

  if (isSplitLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Calculate totals from split data
  const totalHouseholdIncome = splitData?.reduce((acc, curr) => acc + Number(curr.totalContribution), 0) || 0;
  const myData = splitData?.find(d => d.userId === user.id);
  const myContribution = myData ? Number(myData.totalContribution) : 0;
  const myOwed = myData ? Number(myData.owedAmount) : 0;
  
  // Calculate total shared expenses
  const totalSharedExpenses = expenses?.filter(e => e.isShared).reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;

  const chartData = splitData?.map(d => ({
    name: d.username,
    value: Number(d.totalContribution)
  })) || [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-display font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-2">Overview of household finances and your contributions.</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <StatCard 
            title="Total Household Income" 
            value={`$${totalHouseholdIncome.toLocaleString()}`}
            icon={<DollarSign size={20} />}
          />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <StatCard 
            title="Shared Expenses" 
            value={`$${totalSharedExpenses.toLocaleString()}`}
            icon={<Users size={20} />}
          />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <StatCard 
            title="Your Income Contribution" 
            value={`$${myContribution.toLocaleString()}`}
            icon={<TrendingUp size={20} />}
          />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <StatCard 
            title="You Owe (Shared)" 
            value={`$${myOwed.toLocaleString()}`}
            icon={<CreditCard size={20} />}
            className="border-primary/20 bg-primary/5"
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Income Split Chart */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900 mb-6">Income Contribution Split</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  formatter={(value: number) => `$${value.toLocaleString()}`}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Quick Split Summary */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ delay: 0.6 }}
          className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900 mb-6">Split Details</h2>
          <div className="space-y-6">
            {splitData?.map((person) => (
              <div key={person.userId} className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-slate-700">{person.username}</span>
                  <span className="text-sm text-slate-500">{Number(person.sharePercentage).toFixed(1)}% Share</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-primary h-full rounded-full" 
                    style={{ width: `${person.sharePercentage}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Contrib: ${Number(person.totalContribution).toLocaleString()}</span>
                  <span>Owes: ${Number(person.owedAmount).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
