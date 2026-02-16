import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, SectionCard } from "@/components/DashboardComponents";

function Customer360() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-foreground">Customer 360° Risk Profile</h1>
            <p className="text-sm text-text-secondary mt-1">Customer ID: C12345 | John M. Doe</p>
          </div>
          <button className="px-4 py-2 text-sm rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">
            ⬇ Download Report
          </button>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">CURRENT RISK SCORE</p>
            <p className="text-2xl font-semibold text-foreground mb-2">0.74</p>
            <div className="h-2 rounded-full bg-surface-elevated overflow-hidden mb-2">
              <div className="h-full w-[74%] rounded-full bg-risk-high" />
            </div>
            <p className="text-xs text-text-muted">Scale: 0.0 - 1.0</p>
          </div>

          <div className="rounded-lg border border-risk-high/30 bg-risk-high/5 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">RISK BAND</p>
            <p className="text-2xl font-semibold text-risk-high mb-2">HIGH RISK</p>
            <RiskBadge level="high">⚠ Threshold Exceeded</RiskBadge>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">DEFAULT PROBABILITY</p>
            <p className="text-2xl font-semibold text-risk-medium mb-2">23.4%</p>
            <p className="text-xs text-text-muted">Next 2-4 weeks</p>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">PREDICTED NEXT EMI DATE</p>
            <p className="text-2xl font-semibold text-foreground mb-2">Feb 28</p>
            <p className="text-xs text-text-muted">15 days from today</p>
          </div>
        </div>

        {/* Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SectionCard title="Customer Details">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Account Age</span>
                <span className="text-sm font-medium text-foreground">4.2 years</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Primary Product</span>
                <span className="text-sm font-medium text-foreground">Personal Loan</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Total Exposure</span>
                <span className="text-sm font-medium text-foreground">₹18,500</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Monthly EMI</span>
                <span className="text-sm font-medium text-foreground">₹425</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Last Payment</span>
                <span className="text-sm font-medium text-foreground">Jan 28, 2026</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Account Status">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Current Status</span>
                <RiskBadge level="success">ACTIVE</RiskBadge>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">DPD (Days Past Due)</span>
                <span className="text-sm font-medium text-foreground">0</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Payment History</span>
                <span className="text-sm font-medium text-foreground">96% on-time</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Overdraft Usage</span>
                <span className="text-sm font-medium text-foreground">84% utilized</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Avg Balance</span>
                <span className="text-sm font-medium text-foreground">₹320</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Risk History">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">30 days ago</span>
                <span className="text-sm font-medium text-foreground">0.42 (Medium)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">15 days ago</span>
                <span className="text-sm font-medium text-foreground">0.56 (Medium)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">7 days ago</span>
                <span className="text-sm font-medium text-risk-medium">0.63 (High)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-risk-high/5 border border-risk-high/20">
                <span className="text-sm text-text-muted">Today</span>
                <span className="text-sm font-semibold text-risk-high">0.74 (High)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Trend</span>
                <span className="text-sm font-medium text-risk-high">↑ Increasing</span>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Stress Signal Breakdown */}
        <SectionCard title="Stress Signal Breakdown">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-elevated">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Signal Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Current Value</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Risk Impact</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="hover:bg-surface-hover transition-colors">
                  <td className="px-4 py-3 text-sm text-foreground">Salary timing shift</td>
                  <td className="px-4 py-3 text-sm text-foreground">Delayed +7 days</td>
                  <td className="px-4 py-3 text-sm font-semibold text-risk-high">+0.18</td>
                  <td className="px-4 py-3">
                    <div className="h-2 w-24 rounded-full bg-surface-elevated overflow-hidden">
                      <div className="h-full w-[60%] rounded-full bg-risk-high" />
                    </div>
                  </td>
                </tr>
                <tr className="hover:bg-surface-hover transition-colors">
                  <td className="px-4 py-3 text-sm text-foreground">% Savings decline</td>
                  <td className="px-4 py-3 text-sm text-foreground">-34% in 30 days</td>
                  <td className="px-4 py-3 text-sm font-semibold text-risk-high">+0.15</td>
                  <td className="px-4 py-3">
                    <div className="h-2 w-24 rounded-full bg-surface-elevated overflow-hidden">
                      <div className="h-full w-[50%] rounded-full bg-risk-high" />
                    </div>
                  </td>
                </tr>
                <tr className="hover:bg-surface-hover transition-colors">
                  <td className="px-4 py-3 text-sm text-foreground">Failed debit attempts</td>
                  <td className="px-4 py-3 text-sm text-foreground">3 in last 14 days</td>
                  <td className="px-4 py-3 text-sm font-semibold text-risk-high">+0.14</td>
                  <td className="px-4 py-3">
                    <div className="h-2 w-24 rounded-full bg-surface-elevated overflow-hidden">
                      <div className="h-full w-[45%] rounded-full bg-risk-high" />
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </SectionCard>

        {/* Risk Drivers & Explanation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SHAP Drivers */}
          <SectionCard title="Top 5 Drivers of Risk (SHAP Values)">
            <div className="space-y-4">
              {[
                { label: "Salary delay", value: 80 },
                { label: "Savings drawdown", value: 65 },
                { label: "Failed debits", value: 55 },
                { label: "Lending app usage", value: 50 },
                { label: "Utility delays", value: 40 },
              ].map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{item.label}</span>
                  <div className="flex items-center gap-2 flex-1 ml-4">
                    <div className="h-2 flex-1 rounded-full bg-surface-elevated overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-accent" 
                        style={{ width: `${item.value}%` }}
                      />
                    </div>
                    <span className="text-xs text-text-muted w-8">{item.value}%</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Plain English Explanation */}
          <SectionCard title="Plain English Explanation">
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-border bg-background">
                <p className="text-sm font-semibold text-foreground mb-2">Risk increased due to:</p>
                <ul className="space-y-2">
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> Salary payment delayed by 7 days
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> Significant savings account drawdown (-34%)
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> 3 failed direct debit attempts in 2 weeks
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> Increased lending app transactions (₹780)
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-risk-high/30 bg-risk-high/5">
                <p className="text-sm font-semibold text-risk-high mb-2">RECOMMENDATION:</p>
                <p className="text-xs text-text-secondary mb-3">Immediate intervention suggested. Offer payment restructuring before next EMI date.</p>
                <button className="w-full px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Start Intervention
                </button>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default Customer360;
