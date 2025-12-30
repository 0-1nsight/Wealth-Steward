import { useState } from "react";
import { useLogin, useUsers, useCreateUser } from "@/hooks/use-users";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { insertUserSchema } from "@shared/schema";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const signupSchema = insertUserSchema.extend({
  baseIncome: z.coerce.number().min(0),
});

type LoginForm = z.infer<typeof loginSchema>;
type SignupForm = z.infer<typeof signupSchema>;

export default function Login() {
  const { mutate: login, isPending: isLoginPending } = useLogin();
  const { mutate: signup, isPending: isSignupPending } = useCreateUser();
  const [activeTab, setActiveTab] = useState("login");

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const signupForm = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      baseIncome: 0,
    }
  });

  const onLogin = (data: LoginForm) => {
    login(data);
  };

  const onSignup = (data: SignupForm) => {
    signup(data, {
      onSuccess: () => {
        setActiveTab("login");
        loginForm.setValue("username", data.username);
        // We don't autofill password for security typically, but this is a demo
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
            <div className="w-12 h-12 bg-primary text-white rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/30">
                <span className="font-display font-bold text-2xl">W</span>
            </div>
            <h1 className="text-3xl font-display font-bold text-slate-900">WealthShare</h1>
            <p className="text-slate-500 mt-2">Harmonize your household finances.</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-black/5 border border-slate-100 p-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Register</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input 
                    id="username" 
                    placeholder="Enter username" 
                    {...loginForm.register("username")}
                    className="rounded-xl"
                  />
                  {loginForm.formState.errors.username && (
                    <p className="text-sm text-red-500">{loginForm.formState.errors.username.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input 
                    id="password" 
                    type="password"
                    placeholder="Enter password" 
                    {...loginForm.register("password")}
                    className="rounded-xl"
                  />
                  {loginForm.formState.errors.password && (
                    <p className="text-sm text-red-500">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoginPending}
                  className="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2"
                >
                  {isLoginPending && <Loader2 className="animate-spin" size={18} />}
                  {isLoginPending ? "Signing in..." : "Sign In"}
                </button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="s-username">Username</Label>
                  <Input 
                    id="s-username" 
                    placeholder="Choose a username" 
                    {...signupForm.register("username")}
                    className="rounded-xl"
                  />
                  {signupForm.formState.errors.username && (
                    <p className="text-sm text-red-500">{signupForm.formState.errors.username.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="s-password">Password</Label>
                  <Input 
                    id="s-password" 
                    type="password"
                    placeholder="Create a password" 
                    {...signupForm.register("password")}
                    className="rounded-xl"
                  />
                  {signupForm.formState.errors.password && (
                    <p className="text-sm text-red-500">{signupForm.formState.errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="baseIncome">Base Monthly Income Estimate ($)</Label>
                  <Input 
                    id="baseIncome" 
                    type="number"
                    placeholder="e.g. 5000" 
                    {...signupForm.register("baseIncome")}
                    className="rounded-xl"
                  />
                  <p className="text-xs text-slate-400">Used for initial split calculations before actual income is tracked.</p>
                </div>

                <button
                  type="submit"
                  disabled={isSignupPending}
                  className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold shadow-lg shadow-slate-900/20 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2"
                >
                  {isSignupPending && <Loader2 className="animate-spin" size={18} />}
                  {isSignupPending ? "Creating Account..." : "Create Account"}
                </button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
        
        <div className="text-center mt-8 text-slate-400 text-sm">
            <p>Demo Credentials:</p>
            <p>user: demo / pass: demo</p>
        </div>
      </div>
    </div>
  );
}
