import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertUser } from "@shared/routes";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

// Helper to persist user session simply for this demo
const USER_KEY = "wealth_app_user";

export function useUsers() {
  return useQuery({
    queryKey: [api.users.list.path],
    queryFn: async () => {
      const res = await fetch(api.users.list.path);
      if (!res.ok) throw new Error("Failed to fetch users");
      return api.users.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: InsertUser) => {
      // Ensure numeric fields are coerced if needed, though schema handles it mostly
      // For baseIncome which is numeric in DB but might come as string/number from form
      const payload = {
        ...data,
        baseIncome: String(data.baseIncome || 0) 
      };

      const res = await fetch(api.users.create.path, {
        method: api.users.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create user");
      }
      return api.users.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      toast({ title: "Welcome!", description: "User account created successfully." });
    },
    onError: (err) => {
      toast({ 
        title: "Error", 
        description: err.message, 
        variant: "destructive" 
      });
    }
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const res = await fetch(api.users.login.path, {
        method: api.users.login.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });

      if (!res.ok) {
        if (res.status === 401) throw new Error("Invalid username or password");
        throw new Error("Login failed");
      }
      
      const user = api.users.login.responses[200].parse(await res.json());
      
      // Simple client-side session management for this demo
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      return user;
    },
    onSuccess: (user) => {
      // In a real app, we'd use a proper auth context
      window.location.href = "/dashboard"; 
      toast({ title: "Welcome back!", description: `Logged in as ${user.username}` });
    },
    onError: (err) => {
      toast({ 
        title: "Login Failed", 
        description: err.message, 
        variant: "destructive" 
      });
    }
  });
}

export function useCurrentUser() {
  // Mock hook to get current user from local storage
  const stored = localStorage.getItem(USER_KEY);
  const user = stored ? JSON.parse(stored) : null;
  
  const logout = () => {
    localStorage.removeItem(USER_KEY);
    window.location.href = "/";
  };

  return { user, logout };
}
