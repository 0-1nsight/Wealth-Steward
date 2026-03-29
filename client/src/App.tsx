import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { LayoutShell } from "@/components/layout-shell";
import { useCurrentUser } from "@/hooks/use-users";

// Pages
import Dashboard from "@/pages/dashboard";
import Incomes from "@/pages/incomes";
import Expenses from "@/pages/expenses";
import Goals from "@/pages/goals";
import Budget from "@/pages/budget";
import Login from "@/pages/login";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user } = useCurrentUser();
  
  if (!user) {
    return <Redirect to="/" />;
  }
  
  return <Component />;
}

function Router() {
  const { user } = useCurrentUser();

  return (
    <LayoutShell>
      <Switch>
        <Route path="/">
          {user ? <Redirect to="/dashboard" /> : <Login />}
        </Route>
        
        <Route path="/dashboard">
          <ProtectedRoute component={Dashboard} />
        </Route>
        
        <Route path="/incomes">
          <ProtectedRoute component={Incomes} />
        </Route>
        
        <Route path="/expenses">
          <ProtectedRoute component={Expenses} />
        </Route>
        
        <Route path="/goals">
          <ProtectedRoute component={Goals} />
        </Route>

        <Route path="/budget">
          <ProtectedRoute component={Budget} />
        </Route>

        <Route component={NotFound} />
      </Switch>
    </LayoutShell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
