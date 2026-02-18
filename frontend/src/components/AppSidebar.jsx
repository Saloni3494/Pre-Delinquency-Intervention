import { useLocation, Link } from "react-router-dom";
import {
  Lightbulb,
  GitBranch,
  Shield,
  AlertTriangle,
  BarChart3,
  Settings,
  Activity,
  Users,
  Database,
  Cpu,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { title: "Portfolio Overview", url: "/", icon: Activity },
  { title: "Real-Time Monitoring", url: "/monitoring", icon: Cpu },
  { title: "Customer 360°", url: "/customer", icon: Users },
  { title: "Explainability", url: "/explainability", icon: Lightbulb },
  { title: "Decision Engine", url: "/decision-engine", icon: GitBranch },
  { title: "AI Interventions", url: "/intervention", icon: Shield },
  { title: "Alert Management", url: "/alerts", icon: AlertTriangle },
  { title: "Model Performance", url: "/model", icon: BarChart3 },
  { title: "Admin & Compliance", url: "/admin", icon: Settings },
];

// const secondaryItems = [
//   { title: "Portfolio Overview", icon: Activity },
//   { title: "Real-Time Monitoring", icon: Cpu },
//   { title: "Customer 360", icon: Users },
//   { title: "Feature Store", icon: Database },
// ];

export function AppSidebar() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "flex flex-col bg-sidebar border-r border-border transition-all duration-150 ease-in-out shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b border-border">
        {!collapsed && (
          <span className="text-lg font-semibold tracking-tight text-foreground">
            BarclayShield AI
          </span>
        )}
        {collapsed && (
          <span className="text-lg font-bold text-accent mx-auto">B</span>
        )}
      </div>

      {/* Main Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1">
        <div className={cn("px-2 mb-3", collapsed && "text-center")}>
          {!collapsed && (
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Main Modules
            </span>
          )}
        </div>
        {navItems.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <Link
              key={item.title}
              to={item.url}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors duration-150",
                isActive
                  ? "bg-card text-foreground border-l-[3px] border-accent"
                  : "text-text-secondary hover:bg-surface-hover hover:text-foreground border-l-[3px] border-transparent"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.title}</span>}
            </Link>
          );
        })}

        {/* <div className={cn("px-2 mt-6 mb-3", collapsed && "text-center")}>
          {!collapsed && (
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Analytics
            </span>
          )}
        </div> */}
        {/* {secondaryItems.map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-text-muted cursor-default border-l-[3px] border-transparent"
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.title}</span>}
          </div>
        ))} */}
      </nav>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="h-10 flex items-center justify-center border-t border-border text-text-muted hover:text-foreground transition-colors"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </aside>
  );
}
