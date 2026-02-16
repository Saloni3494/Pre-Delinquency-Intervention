import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, DashboardTable, SectionCard } from "@/components/DashboardComponents";
import { AlertTriangle, Clock, Filter, TrendingDown } from "lucide-react";

const alerts = [
  { priority: "critical", id: "C29481", reason: "Risk crossed 0.80 + Failed debit", score: 0.84, time: "5m ago", action: "ESCALATE" },
  { priority: "critical", id: "C83921", reason: "3 failed debits in 7 days", score: 0.82, time: "12m ago", action: "ESCALATE" },
  { priority: "high", id: "C76234", reason: "Salary delay + Savings drop 40%", score: 0.73, time: "28m ago", action: "REVIEW" },
  { priority: "high", id: "C45123", reason: "UPI to 3 lending apps", score: 0.69, time: "45m ago", action: "REVIEW" },
  { priority: "medium", id: "C92381", reason: "Risk increased by 0.15 in 7 days", score: 0.58, time: "1h ago", action: "MONITOR" },
  { priority: "medium", id: "C38471", reason: "Utility payment delayed 8 days", score: 0.54, time: "2h ago", action: "MONITOR" },
];

const priorityLogic = [
  { level: "Critical (Priority 1)", criteria: ["Risk score > 0.80", "Multiple failed debits (>2 in 7 days)", "Rapid risk increase (>0.20 in 7 days)", "EMI due in < 3 days + high risk"] },
  { level: "High (Priority 2)", criteria: ["Risk score 0.60 - 0.80", "Salary delay > 5 days", "Savings decline > 30%"] },
  { level: "Medium (Priority 3)", criteria: ["Risk score 0.30 - 0.60", "Single anomaly detected", "Moderate behavior changes"] },
];

const escalationLevels = [
  { level: "Level 1", role: "Senior Analyst", desc: "For high-priority alerts" },
  { level: "Level 2", role: "Relationship Manager", desc: "For critical alerts" },
  { level: "Level 3", role: "Risk Manager", desc: "For portfolio-level issues" },
];

const AlertManagement = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Alert Management System</h1>
          <p className="text-sm text-text-secondary mt-1">18 Active Alerts</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Critical Alerts" value="7" subtitle="Requires immediate action" icon={AlertTriangle} variant="danger" />
          <StatCard title="High Priority" value="11" subtitle="Review within 24h" icon={AlertTriangle} variant="warning" />
          <StatCard title="Medium Priority" value="34" subtitle="Review within 72h" />
          <StatCard title="Noise Reduction" value="87%" subtitle="vs rule-based system" icon={Filter} variant="success" />
          <StatCard title="Avg Resolution Time" value="4.2h" subtitle="Down from 18.7h" icon={Clock} variant="accent" />
        </div>

        {/* Smart Alerts Queue */}
        <SectionCard title="Smart Alerts Queue">
          <DashboardTable headers={["Priority", "Customer ID", "Trigger Reason", "Risk Score", "Time", "Action"]}>
            {alerts.map((alert) => (
              <tr key={alert.id} className="hover:bg-surface-hover transition-colors">
                <td className="px-4 py-3">
                  <RiskBadge level={alert.priority}>{alert.priority.toUpperCase()}</RiskBadge>
                </td>
                <td className="px-4 py-3 text-sm font-mono text-accent">{alert.id}</td>
                <td className="px-4 py-3 text-sm text-foreground">{alert.reason}</td>
                <td className="px-4 py-3">
                  <span className={`text-sm font-semibold ${alert.score >= 0.8 ? "text-risk-critical" : alert.score >= 0.6 ? "text-risk-high" : "text-risk-medium"}`}>
                    {alert.score.toFixed(2)}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-text-muted">{alert.time}</td>
                <td className="px-4 py-3">
                  <button className={`px-3 py-1.5 text-xs rounded-md font-medium transition-colors ${
                    alert.action === "ESCALATE"
                      ? "bg-risk-critical/15 text-risk-critical border border-risk-critical/30 hover:bg-risk-critical/25"
                      : alert.action === "REVIEW"
                      ? "bg-risk-medium/15 text-risk-medium border border-risk-medium/30 hover:bg-risk-medium/25"
                      : "bg-accent/10 text-accent border border-accent/30 hover:bg-accent/20"
                  }`}>
                    {alert.action}
                  </button>
                </td>
              </tr>
            ))}
          </DashboardTable>
        </SectionCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Priority Logic */}
          <SectionCard title="Alert Priority Logic">
            <div className="space-y-4">
              {priorityLogic.map((p) => (
                <div key={p.level} className="rounded-lg border border-border bg-background p-4">
                  <h4 className="text-sm font-semibold text-foreground mb-2">{p.level}</h4>
                  <ul className="space-y-1">
                    {p.criteria.map((c, i) => (
                      <li key={i} className="text-xs text-text-secondary flex items-start gap-2">
                        <span className="text-accent mt-0.5">•</span> {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Escalation Options + Noise Reduction */}
          <div className="space-y-6">
            <SectionCard title="Escalation Options">
              <div className="grid grid-cols-3 gap-3">
                {escalationLevels.map((e) => (
                  <div key={e.level} className="rounded-lg border border-border bg-background p-4 text-center">
                    <p className="text-xs text-text-muted font-medium mb-1">{e.level}</p>
                    <p className="text-sm font-semibold text-foreground mb-1">{e.role}</p>
                    <p className="text-xs text-text-secondary mb-3">{e.desc}</p>
                    <button className="w-full px-3 py-1.5 text-xs rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">
                      Escalate to {e.level.replace("Level ", "L")}
                    </button>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Noise Reduction Metrics">
              <div className="flex items-center gap-6">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-text-muted">ML-based filtering</span>
                    <span className="text-sm font-semibold text-risk-low">87%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div className="h-full w-[87%] rounded-full bg-risk-low transition-all duration-500" />
                  </div>
                </div>
                <div className="text-center">
                  <TrendingDown className="h-5 w-5 text-risk-low mx-auto mb-1" />
                  <p className="text-xs text-text-muted">False alerts reduced</p>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AlertManagement;
