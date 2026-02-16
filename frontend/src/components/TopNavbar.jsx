import { useState, useEffect } from "react";
import { Bell, User, Shield, Sun, Moon } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export function TopNavbar() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Check for saved theme preference or default to dark
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
      setIsDark(savedTheme === "dark");
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } else {
      // Default to dark theme
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = (checked) => {
    setIsDark(!checked);
    if (!checked) {
      // Switch to light mode (remove dark class)
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    } else {
      // Switch to dark mode (add dark class)
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
  };

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-border bg-card/50 backdrop-blur-sm shrink-0">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-accent" />
        <span className="text-sm font-medium text-foreground">Pre-Delinquency Intervention Engine</span>
        <span className="text-xs text-text-muted ml-2">Enterprise Banking System</span>
      </div>
      <div className="flex items-center gap-4">
        {/* Theme Toggle */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-hover/50 border border-border">
          <Sun className="h-4 w-4 text-text-secondary" />
          <Switch 
            checked={isDark} 
            onCheckedChange={toggleTheme}
            className="data-[state=checked]:bg-accent data-[state=unchecked]:bg-primary/50"
          />
          <Moon className="h-4 w-4 text-text-secondary" />
        </div>
        
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-risk-low/10 border border-risk-low/20">
          <div className="h-2 w-2 rounded-full bg-risk-low animate-pulse" />
          <span className="text-xs font-medium text-risk-low">System Healthy</span>
        </div>
        <button className="relative p-2 rounded-md text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-risk-high" />
        </button>
        <div className="flex items-center gap-2 pl-3 border-l border-border">
          <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
            <User className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-medium text-foreground">Admin</div>
            <div className="text-xs text-text-muted">admin@barclays.com</div>
          </div>
        </div>
      </div>
    </header>
  );
}
