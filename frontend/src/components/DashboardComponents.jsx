import { cn } from "@/lib/utils";

const variantStyles = {
  default: "border-border",
  accent: "border-l-[3px] border-l-accent border-t-0 border-r-0 border-b-0",
  success: "border-l-[3px] border-l-risk-low border-t-0 border-r-0 border-b-0",
  warning: "border-l-[3px] border-l-risk-medium border-t-0 border-r-0 border-b-0",
  danger: "border-l-[3px] border-l-risk-high border-t-0 border-r-0 border-b-0",
};

export function StatCard({ title, value, subtitle, icon: Icon, variant = "default", className }) {
  return (
    <div
      className={cn(
        "bg-card rounded-lg border shadow-card p-5 transition-colors duration-150",
        variantStyles[variant],
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">{title}</p>
          <p className="text-2xl font-semibold text-foreground">{value}</p>
          {subtitle && <p className="text-xs text-text-secondary mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="p-2 rounded-md bg-surface-elevated">
            <Icon className="h-4 w-4 text-accent" />
          </div>
        )}
      </div>
    </div>
  );
}

const badgeStyles = {
  critical: "bg-risk-critical/15 text-risk-critical border-risk-critical/30",
  high: "bg-risk-high/15 text-risk-high border-risk-high/30",
  medium: "bg-risk-medium/15 text-risk-medium border-risk-medium/30",
  low: "bg-risk-low/15 text-risk-low border-risk-low/30",
  success: "bg-risk-low/15 text-risk-low border-risk-low/30",
  pending: "bg-risk-medium/15 text-risk-medium border-risk-medium/30",
  failed: "bg-risk-high/15 text-risk-high border-risk-high/30",
};

export function RiskBadge({ level, children }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border", badgeStyles[level])}>
      {children}
    </span>
  );
}

export function DashboardTable({ headers, children, className }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-elevated">
            {headers.map((header) => (
              <th key={header} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function SectionCard({ title, subtitle, children, className, action }) {
  return (
    <div className={cn("bg-card rounded-lg border border-border shadow-card", className)}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
