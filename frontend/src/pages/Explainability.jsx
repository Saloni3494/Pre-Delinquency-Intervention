import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, SectionCard } from "@/components/DashboardComponents";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

function Explainability() {
  const geoRiskData = [
    { city: "London", risk: 0.38 },
    { city: "Manchester", risk: 0.45 },
    { city: "Birmingham", risk: 0.41 },
    { city: "Glasgow", risk: 0.48 },
    { city: "Leeds", risk: 0.44 }
  ];

  const shapData = [
    { feature: "Salary delay (days)", value: 0.20 },
    { feature: "Savings decline (%)", value: 0.17 },
    { feature: "Failed debits (count)", value: 0.15 },
    { feature: "Lending app spend (₹)", value: 0.14 },
    { feature: "Utility payment delay", value: 0.11 },
    { feature: "Overdraft utilization", value: 0.09 },
    { feature: "ATM withdrawal freq", value: 0.07 },
    { feature: "Credit utilization", value: 0.03 },
  ];

  const topDrivers = [
    { label: "Salary delay (days)", percent: 22 },
    { label: "Savings decline (%)", percent: 18 },
    { label: "Failed debits (count)", percent: 15 },
    { label: "Lending app spend (₹)", percent: 14 },
    { label: "Utility payment delay", percent: 11 },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Explainability</h1>
          <p className="text-sm text-text-secondary mt-1">Model interpretability and bias monitoring</p>
        </div>

        {/* Top Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SHAP Chart */}
          <SectionCard title="SHAP-Based Feature Importance">
            <div className="w-full h-[300px]">
              <ResponsiveContainer>
                <BarChart layout="vertical" data={shapData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    stroke="#94a3b8"
                    width={150}
                  />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3b82f6" radius={[0,6,6,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-text-muted mt-3 text-center">
              Global feature importance across all predictions
            </p>
          </SectionCard>

          {/* Top 5 Drivers */}
          <SectionCard title="Top 5 Drivers of Risk (Aggregated)">
            <div className="space-y-4">
              {topDrivers.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{index + 1}. {item.label}</span>
                  <div className="flex items-center gap-2 flex-1 ml-4">
                    <div className="h-2 flex-1 rounded-full bg-surface-elevated overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-accent" 
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <span className="text-xs text-text-muted w-8">{item.percent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Plain English Explanation */}
          <SectionCard title="Plain English Explanation (Sample Customer)">
            <div className="p-4 rounded-lg border border-border bg-background">
              <p className="text-sm font-semibold text-foreground mb-2"><strong>Customer ID:</strong> C12345</p>
              <p className="text-sm font-semibold text-risk-high mb-4"><strong>Risk Score:</strong> 0.74 (High)</p>

              <p className="text-sm text-foreground mb-2">This customer's risk increased primarily due to:</p>
              <ul className="space-y-2">
                <li className="text-xs text-text-secondary flex items-start gap-2">
                  <span className="text-risk-high mt-0.5">•</span> Salary delay: 7 days late (+0.18 risk)
                </li>
                <li className="text-xs text-text-secondary flex items-start gap-2">
                  <span className="text-risk-high mt-0.5">•</span> Savings drawdown: -34% in 30 days (+0.15 risk)
                </li>
                <li className="text-xs text-text-secondary flex items-start gap-2">
                  <span className="text-risk-high mt-0.5">•</span> Failed debits: 3 attempts (+0.14 risk)
                </li>
              </ul>
            </div>
          </SectionCard>

          {/* Interpretation Guidelines */}
          <SectionCard title="Interpretation Guidelines">
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-border bg-background">
                <p className="text-sm font-semibold text-foreground mb-3">Risk Band Mapping:</p>
                <div className="space-y-2 text-xs text-text-secondary">
                  <p><span className="text-risk-low font-medium">0.00 - 0.30:</span> Low Risk</p>
                  <p><span className="text-risk-medium font-medium">0.30 - 0.60:</span> Medium Risk</p>
                  <p><span className="text-risk-high font-medium">0.60 - 0.80:</span> High Risk</p>
                  <p><span className="text-risk-critical font-medium">0.80 - 1.00:</span> Critical Risk</p>
                </div>
              </div>

              <div className="p-4 rounded-lg border border-accent/30 bg-accent/5">
                <p className="text-sm font-semibold text-accent mb-2">Regulatory Note:</p>
                <p className="text-xs text-text-secondary">
                  All risk scores are explainable via SHAP values and can be audited.
                  Human override available for automated decisions.
                </p>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Bias Monitoring Panel */}
        <SectionCard title="Bias Monitoring Panel">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Risk by Gender */}
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-sm font-semibold text-foreground mb-4">Risk Distribution by Gender</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-surface-elevated">
                      <th className="px-3 py-2 text-left text-xs font-medium text-text-muted">Gender</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-text-muted">Avg Risk</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-text-muted">Sample Size</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-text-muted">Fairness</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <tr>
                      <td className="px-3 py-2 text-sm text-foreground">Male</td>
                      <td className="px-3 py-2 text-sm text-foreground">0.42</td>
                      <td className="px-3 py-2 text-sm text-foreground">28,400</td>
                      <td className="px-3 py-2"><RiskBadge level="success">✓ FAIR</RiskBadge></td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 text-sm text-foreground">Female</td>
                      <td className="px-3 py-2 text-sm text-foreground">0.39</td>
                      <td className="px-3 py-2 text-sm text-foreground">27,850</td>
                      <td className="px-3 py-2"><RiskBadge level="success">✓ FAIR</RiskBadge></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-text-muted mt-3">
                Risk Δ: 0.03 (within acceptable range {"<"} 0.05)
              </p>
            </div>

            {/* Risk by Geography */}
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-sm font-semibold text-foreground mb-4">Risk Distribution by Geography</p>
              <div className="w-full h-[220px]">
                <ResponsiveContainer>
                  <BarChart
                    data={geoRiskData}
                    margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.15)"
                    />
                    <XAxis
                      dataKey="city"
                      stroke="#94a3b8"
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis
                      domain={[0, 0.6]}
                      stroke="#94a3b8"
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="risk"
                      fill="#3b82f6"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-text-muted mt-3">
                Regional variation monitored for policy compliance
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-1">FAIRNESS INDEX</p>
              <p className="text-2xl font-semibold text-risk-low">0.94</p>
              <p className="text-xs text-text-muted mt-1">Target {" >"} 0.90</p>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-1">DISPARATE IMPACT</p>
              <p className="text-2xl font-semibold text-risk-low">0.97</p>
              <p className="text-xs text-text-muted mt-1">Target {" >"} 0.80</p>
            </div>
            <div className="rounded-lg border border-risk-low/30 bg-risk-low/5 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-1">BIAS ALERT STATUS</p>
              <p className="text-2xl font-semibold text-risk-low">NO ALERTS</p>
              <p className="text-xs text-text-muted mt-1">Last check 2 hours ago</p>
            </div>
          </div>
        </SectionCard>

        {/* Model & Override Section */}
        <SectionCard title="Model & Override Section">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Model Version & Audit Log */}
            <div className="rounded-lg border border-border bg-background p-5">
              <p className="text-sm font-semibold text-foreground mb-4">Model Version & Audit Log</p>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-2 rounded-md bg-surface">
                  <span className="text-xs text-text-muted">Model Version</span>
                  <span className="text-sm font-mono text-foreground">v2.4.1</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-surface">
                  <span className="text-xs text-text-muted">Deployed Date</span>
                  <span className="text-sm text-foreground">2026-01-15</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-surface">
                  <span className="text-xs text-text-muted">Training Dataset</span>
                  <span className="text-sm text-foreground">2024-Q1 to 2025-Q4</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-surface">
                  <span className="text-xs text-text-muted">Last Audit</span>
                  <span className="text-sm text-foreground">2026-02-01</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-md bg-surface">
                  <span className="text-xs text-text-muted">Audit Status</span>
                  <RiskBadge level="success">PASSED</RiskBadge>
                </div>
              </div>
              <button className="w-full mt-4 px-4 py-2 text-sm rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">
                View Full Audit Trail
              </button>
            </div>

            {/* Human Override Controls */}
            <div className="rounded-lg border border-border bg-background p-5">
              <p className="text-sm font-semibold text-foreground mb-4">Human Override Controls</p>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-text-muted block mb-1">Override a model prediction for Customer ID:</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent"
                    placeholder="Enter Customer ID"
                  />
                </div>
                <div>
                  <label className="text-xs text-text-muted block mb-1">Override Reason (Required):</label>
                  <textarea
                    className="w-full px-3 py-2 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent"
                    placeholder="Enter reason for override"
                    rows={3}
                  ></textarea>
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                    Submit Override
                  </button>
                  <button className="px-4 py-2 text-sm rounded-md border border-border text-text-secondary hover:bg-surface-hover transition-colors">
                    Cancel
                  </button>
                </div>
                <p className="text-xs text-text-muted text-center">
                  All overrides logged and require manager approval
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </DashboardLayout>
  );
}

export default Explainability;
