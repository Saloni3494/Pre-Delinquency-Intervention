import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, DashboardTable, SectionCard } from "@/components/DashboardComponents";
import { BarChart3, Target, Crosshair, Activity } from "lucide-react";

const aucData = [
  { month: "Sep", value: 0.83 },
  { month: "Oct", value: 0.84 },
  { month: "Nov", value: 0.85 },
  { month: "Dec", value: 0.86 },
  { month: "Jan", value: 0.87 },
  { month: "Feb", value: 0.88 },
];

const featureDrift = [
  { name: "Salary delay", status: "Stable", psi: 0.04, level: 3 },
  { name: "Savings decline", status: "Minor drift", psi: 0.12, level: 2 },
  { name: "Failed debits", status: "Severe drift", psi: 0.28, level: 0 },
  { name: "Lending app", status: "Stable", psi: 0.06, level: 3 },
  { name: "Utility delay", status: "Stable", psi: 0.03, level: 4 },
];

const modelVersions = [
  { version: "v2.4.1", deployed: "2026-01-15", auc: 0.88, status: "ACTIVE" },
  { version: "v2.4.0", deployed: "2025-10-12", auc: 0.86, status: "Archived" },
  { version: "v2.3.2", deployed: "2025-07-08", auc: 0.84, status: "Archived" },
  { version: "v2.3.1", deployed: "2025-04-03", auc: 0.82, status: "Archived" },
];

const ModelPerformance = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-foreground">Model Performance Monitoring</h1>
            <p className="text-sm text-text-secondary mt-1">Pre-Delinquency Intervention Engine</p>
          </div>
          <RiskBadge level="success">HEALTHY</RiskBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="AUC Score" value="0.88" subtitle="Target: > 0.85" icon={BarChart3} variant="success" />
          <StatCard title="Precision" value="0.82" subtitle="At 0.6 threshold" icon={Target} variant="accent" />
          <StatCard title="Recall" value="0.76" subtitle="At 0.6 threshold" icon={Crosshair} variant="accent" />
          <StatCard title="F1 Score" value="0.79" subtitle="Balanced performance" icon={Activity} variant="default" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* AUC Trend */}
          <SectionCard title="AUC Score Trend" subtitle="Last 6 months">
            <div className="h-48 flex items-end gap-2 px-2">
              {aucData.map((d) => (
                <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-accent font-medium">{d.value}</span>
                  <div
                    className="w-full rounded-t bg-accent/80 hover:bg-accent transition-colors"
                    style={{ height: `${(d.value - 0.80) * 800}%` }}
                  />
                  <span className="text-xs text-text-muted">{d.month}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-risk-low mt-3 text-center">↑ Model performance stable and improving</p>
          </SectionCard>

          {/* Confusion Matrix */}
          <SectionCard title="Precision-Recall Breakdown">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-risk-low/10 border border-risk-low/20 rounded-lg p-4 text-center">
                  <p className="text-xs text-text-muted mb-1">True Positives</p>
                  <p className="text-xl font-semibold text-risk-low">2,847</p>
                </div>
                <div className="bg-risk-medium/10 border border-risk-medium/20 rounded-lg p-4 text-center">
                  <p className="text-xs text-text-muted mb-1">False Positives</p>
                  <p className="text-xl font-semibold text-risk-medium">624</p>
                </div>
                <div className="bg-risk-high/10 border border-risk-high/20 rounded-lg p-4 text-center">
                  <p className="text-xs text-text-muted mb-1">False Negatives</p>
                  <p className="text-xl font-semibold text-risk-high">897</p>
                </div>
                <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 text-center">
                  <p className="text-xs text-text-muted mb-1">True Negatives</p>
                  <p className="text-xl font-semibold text-accent">48,392</p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Feature Drift */}
          <SectionCard title="Feature Drift Detection" className="lg:col-span-2">
            <div className="space-y-3">
              {featureDrift.map((f) => (
                <div key={f.name} className="flex items-center justify-between p-3 rounded-md bg-background border border-border">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-foreground">{f.name}</span>
                    <RiskBadge level={f.psi > 0.25 ? "critical" : f.psi > 0.1 ? "medium" : "low"}>
                      {f.status}
                    </RiskBadge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted">PSI: {f.psi.toFixed(2)}</span>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className={`h-3 w-3 rounded-sm ${i < f.level ? "bg-risk-low" : "bg-surface-elevated"}`} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between p-3 rounded-md bg-accent/5 border border-accent/20">
              <span className="text-xs text-text-secondary">Overall Drift Index</span>
              <span className="text-sm font-semibold text-risk-low">0.05 — Within acceptable range</span>
            </div>
          </SectionCard>

          {/* Retraining + Version */}
          <div className="space-y-6">
            <SectionCard title="Model Retraining Schedule">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-text-muted">Last Training:</span><span className="text-foreground">2026-01-15</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Next Scheduled:</span><span className="text-foreground">2026-04-15</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Frequency:</span><span className="text-foreground">Quarterly</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Days Until:</span><span className="text-accent font-semibold">61 days</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Auto-trigger:</span><RiskBadge level="success">YES</RiskBadge></div>
              </div>
              <button className="w-full mt-4 px-4 py-2 text-xs rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">
                Trigger Manual Retraining
              </button>
              <p className="text-xs text-text-muted mt-2 text-center">Auto-trigger if drift &gt; 0.15 or AUC &lt; 0.80</p>
            </SectionCard>

            <SectionCard title="Model Version History">
              <div className="space-y-2">
                {modelVersions.map((v) => (
                  <div key={v.version} className="flex items-center justify-between p-2 rounded-md bg-background border border-border">
                    <div>
                      <span className="text-sm font-mono text-foreground">{v.version}</span>
                      <span className="text-xs text-text-muted ml-2">{v.deployed}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-secondary">AUC: {v.auc}</span>
                      <RiskBadge level={v.status === "ACTIVE" ? "success" : "medium"}>
                        {v.status}
                      </RiskBadge>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ModelPerformance;
