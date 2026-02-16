import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, SectionCard } from "@/components/DashboardComponents";

const kpiData = [
  { title: "EVENTS/MINUTE", value: "247", sub: "+12% vs baseline" },
  { title: "RISK THRESHOLD CROSSED", value: "18", sub: "Last 5 minutes", variant: "danger" },
  { title: "AVG PROCESSING TIME", value: "127ms", sub: "End-to-end latency" },
  { title: "ALERTS TRIGGERED", value: "7", sub: "Awaiting review", variant: "warning" },
];

const transactions = [
  { id: "C48392", loanType: "Credit Card", event: "Salary credit detected", time: "2s ago", score: 0.24, change: "↓ 0.12", status: "Normal" },
  { id: "C29481", loanType: "Personal Loan", event: "Salary delay detected", time: "5s ago", score: 0.67, change: "↑ 0.21", status: "Alert" },
  { id: "C33921", loanType: "Auto Loan", event: "Failed auto-debit", time: "8s ago", score: 0.71, change: "↑ 0.15", status: "Alert" },
  { id: "C12847", loanType: "MSME", event: "Utility payment delay", time: "12s ago", score: 0.58, change: "↑ 0.08", status: "Alert" },
  { id: "C76234", loanType: "Personal Loan", event: "UPI to lending app", time: "15s ago", score: 0.73, change: "↑ 0.19", status: "Alert" },
  { id: "C45123", loanType: "Credit Card", event: "ATM withdrawal spike", time: "18s ago", score: 0.62, change: "↑ 0.11", status: "Alert" },
];

const RealTimeMonitoring = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Real-Time Monitoring</h1>
          <p className="text-sm text-text-secondary mt-1">Live transaction stream and event detection</p>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiData.map((item, index) => (
            <StatCard 
              key={index}
              title={item.title} 
              value={item.value} 
              subtitle={item.sub}
              variant={item.variant || "default"}
            />
          ))}
        </div>

        {/* Live Transaction Table */}
        <SectionCard title="Live Transaction Stream">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-elevated">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Customer ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Event Detected</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Timestamp</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Risk Score</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Change</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Loan Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactions.map((txn, index) => (
                  <tr key={index} className="hover:bg-surface-hover transition-colors">
                    <td className="px-4 py-3 text-sm font-mono text-accent">{txn.id}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{txn.event}</td>
                    <td className="px-4 py-3 text-sm text-text-muted">{txn.time}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`font-semibold ${
                        txn.score >= 0.8 ? "text-risk-critical" :
                        txn.score >= 0.6 ? "text-risk-high" :
                        txn.score >= 0.3 ? "text-risk-medium" :
                        "text-risk-low"
                      }`}>
                        {txn.score}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={txn.change.includes("↑") ? "text-risk-high" : "text-risk-low"}>
                        {txn.change}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {txn.status === "Alert" ? (
                        <RiskBadge level="high">⚠ ALERT</RiskBadge>
                      ) : (
                        <RiskBadge level="low">Normal</RiskBadge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{txn.loanType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 p-3 rounded-md bg-accent/5 border border-accent/20 text-center">
            <span className="text-xs text-accent font-medium">⚡ Stream updating in real-time</span>
          </div>
        </SectionCard>

        {/* Event & Velocity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Event Type Distribution */}
          <SectionCard title="Event Type Distribution (Last 1 Hour)">
            <div className="space-y-4">
              {[
                { name: "Salary delay detected", value: 142 },
                { name: "Failed auto-debit", value: 120 },
                { name: "Savings balance drop", value: 95 },
                { name: "UPI to lending app", value: 63 },
                { name: "ATM withdrawal spike", value: 21 },
              ].map((item, index) => (
                <div key={index} className="rounded-lg border border-border bg-background p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-foreground">{item.name}</span>
                    <span className="text-sm font-semibold text-accent">{item.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${item.value / 1.5}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Risk Score Update Velocity */}
          <SectionCard title="Risk Score Update Velocity">
            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-lg border border-border bg-background p-4">
                <p className="text-xs text-text-muted font-medium mb-1">SCORES UPDATED (LAST 1 MIN)</p>
                <p className="text-2xl font-semibold text-foreground">247</p>
              </div>
              <div className="rounded-lg border border-risk-medium/30 bg-risk-medium/5 p-4">
                <p className="text-xs text-text-muted font-medium mb-1">AVG SCORE INCREASE</p>
                <p className="text-2xl font-semibold text-risk-medium">+0.08</p>
              </div>
              <div className="rounded-lg border border-risk-high/30 bg-risk-high/5 p-4">
                <p className="text-xs text-text-muted font-medium mb-1">CUSTOMERS MOVED TO HIGH RISK</p>
                <p className="text-2xl font-semibold text-risk-high">12</p>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default RealTimeMonitoring;
