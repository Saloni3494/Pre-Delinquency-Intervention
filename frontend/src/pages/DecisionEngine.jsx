import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, SectionCard } from "@/components/DashboardComponents";

function DecisionEngine() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Decision Engine</h1>
          <p className="text-sm text-text-secondary mt-1">Risk threshold logic and triggered rules</p>
        </div>

        {/* Risk Threshold Logic */}
        <SectionCard title="Risk Threshold Logic">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Low Risk */}
            <div className="rounded-lg border border-risk-low/30 bg-risk-low/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-risk-low">LOW RISK</span>
              </div>
              <div className="text-lg font-semibold text-foreground mb-2">0.00 - 0.30</div>
              <div className="text-xs text-text-secondary">
                <p className="font-medium mb-1">Action: Monitor only</p>
                <p>No intervention required</p>
              </div>
            </div>

            {/* Medium Risk */}
            <div className="rounded-lg border border-risk-medium/30 bg-risk-medium/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-risk-medium">MEDIUM RISK</span>
              </div>
              <div className="text-lg font-semibold text-foreground mb-2">0.30 - 0.60</div>
              <div className="text-xs text-text-secondary">
                <p className="font-medium mb-1">Action: Soft intervention</p>
                <p>Educational messages</p>
              </div>
            </div>

            {/* High Risk */}
            <div className="rounded-lg border border-risk-high/30 bg-risk-high/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-risk-high">HIGH RISK</span>
              </div>
              <div className="text-lg font-semibold text-foreground mb-2">0.60 - 0.80</div>
              <div className="text-xs text-text-secondary">
                <p className="font-medium mb-1">Action: Active intervention</p>
                <p>Restructuring offers</p>
              </div>
            </div>

            {/* Critical Risk */}
            <div className="rounded-lg border border-risk-critical/30 bg-risk-critical/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-risk-critical">CRITICAL RISK</span>
              </div>
              <div className="text-lg font-semibold text-foreground mb-2">0.80 - 1.00</div>
              <div className="text-xs text-text-secondary">
                <p className="font-medium mb-1">Action: Urgent intervention</p>
                <p>RM escalation</p>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Triggered Rules Table */}
        <SectionCard title="Currently Triggered Rules (Live)">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-elevated">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Rule ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Condition</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Customers Affected</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Action</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="hover:bg-surface-hover transition-colors">
                  <td className="px-4 py-3 text-sm font-mono text-accent">R-001</td>
                  <td className="px-4 py-3 text-sm text-foreground">Risk &gt; 0.60 AND Salary delay &gt; 5 days</td>
                  <td className="px-4 py-3 text-sm text-foreground">347</td>
                  <td className="px-4 py-3 text-sm text-foreground">Payment restructuring offer</td>
                  <td className="px-4 py-3">
                    <RiskBadge level="high">ACTIVE</RiskBadge>
                  </td>
                </tr>
                <tr className="hover:bg-surface-hover transition-colors">
                  <td className="px-4 py-3 text-sm font-mono text-accent">R-002</td>
                  <td className="px-4 py-3 text-sm text-foreground">{"Risk > 0.80"}</td>
                  <td className="px-4 py-3 text-sm text-foreground">142</td>
                  <td className="px-4 py-3 text-sm text-foreground">RM escalation</td>
                  <td className="px-4 py-3">
                    <RiskBadge level="critical">ACTIVE</RiskBadge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </SectionCard>

        {/* Bottom Two Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Band Mapping Diagram */}
          <SectionCard title="Risk Band Mapping Diagram">
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-background p-4 text-center">
                <p className="text-sm text-foreground">Input → Risk Score (0.0 - 1.0)</p>
              </div>
              <div className="flex justify-center">
                <span className="text-2xl text-accent">↓</span>
              </div>
              <div className="rounded-lg border border-border bg-background p-4 text-center">
                <p className="text-sm text-foreground">Compare against thresholds</p>
              </div>
              <div className="flex justify-center">
                <span className="text-2xl text-accent">↓</span>
              </div>
              <div className="rounded-lg border border-border bg-background p-4 text-center">
                <p className="text-sm text-foreground">Assign risk band</p>
              </div>
              <div className="flex justify-center">
                <span className="text-2xl text-accent">↓</span>
              </div>
              <div className="rounded-lg border border-border bg-background p-4 text-center">
                <p className="text-sm text-foreground">Intervention recommendation</p>
              </div>
            </div>
          </SectionCard>

          {/* Intervention Eligibility */}
          <SectionCard title="Intervention Eligibility Criteria">
            <div className="space-y-4">
              <div className="rounded-lg border border-risk-low/30 bg-risk-low/5 p-4">
                <p className="text-sm font-semibold text-risk-low mb-3">Eligible for Intervention</p>
                <ul className="space-y-2">
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-low mt-0.5">•</span> {"Risk score > 0.30"}
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-low mt-0.5">•</span> {"Account age > 3 months"}
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-low mt-0.5">•</span> No recent intervention
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-risk-high/30 bg-risk-high/5 p-4">
                <p className="text-sm font-semibold text-risk-high mb-3">Not Eligible</p>
                <ul className="space-y-2">
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> Already in collections
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> Account frozen
                  </li>
                  <li className="text-xs text-text-secondary flex items-start gap-2">
                    <span className="text-risk-high mt-0.5">•</span> {"Recent intervention (< 30 days)"}
                  </li>
                </ul>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Scenario Simulation Section */}
        <SectionCard title="Scenario Simulation: Impact of No Intervention">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Current State */}
              <div className="rounded-lg border border-border bg-background p-5">
                <p className="text-sm font-semibold text-foreground mb-4">CURRENT STATE (WITH INTERVENTION)</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Customers at risk</span>
                    <span className="text-sm font-semibold text-foreground">11,250</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Expected interventions</span>
                    <span className="text-sm font-semibold text-foreground">2,850</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Estimated success rate</span>
                    <span className="text-sm font-semibold text-foreground">68%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Predicted defaults</span>
                    <span className="text-sm font-semibold text-foreground">912</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="text-xs text-text-muted">Estimated loss</span>
                    <span className="text-sm font-semibold text-risk-medium">₹3.2M</span>
                  </div>
                </div>
              </div>

              {/* Simulated State */}
              <div className="rounded-lg border border-risk-high/30 bg-risk-high/5 p-5">
                <p className="text-sm font-semibold text-risk-high mb-4">SIMULATED (NO INTERVENTION)</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Customers at risk</span>
                    <span className="text-sm font-semibold text-foreground">11,250</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Expected interventions</span>
                    <span className="text-sm font-semibold text-text-muted">0</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Estimated success rate</span>
                    <span className="text-sm font-semibold text-text-muted">N/A</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">Predicted defaults</span>
                    <span className="text-sm font-semibold text-risk-critical">2,475</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-risk-high/30">
                    <span className="text-xs text-text-muted">Estimated loss</span>
                    <span className="text-sm font-semibold text-risk-critical">₹8.9M</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Projected Impact */}
            <div className="rounded-lg border border-risk-low/30 bg-risk-low/5 p-5">
              <p className="text-xs font-medium text-risk-low uppercase tracking-wider mb-2">PROJECTED IMPACT</p>
              <p className="text-2xl font-bold text-risk-low">₹5.7M LOSS PREVENTED</p>
              <p className="text-xs text-text-secondary mt-1">Through proactive intervention (30-day window)</p>
            </div>
          </div>
        </SectionCard>
      </div>
    </DashboardLayout>
  );
}

export default DecisionEngine;
