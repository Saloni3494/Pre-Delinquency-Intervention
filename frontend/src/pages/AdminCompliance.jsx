import DashboardLayout from "@/components/DashboardLayout";
import { RiskBadge, DashboardTable, SectionCard } from "@/components/DashboardComponents";
import { CheckCircle, FileText, Shield } from "lucide-react";

const complianceChecklist = [
  { requirement: "Model Explainability", regulation: "SR11-7 (Model Risk Mgmt)", lastAudit: "2026-02-01", status: "COMPLIANT" },
  { requirement: "Bias & Fairness Testing", regulation: "ECOA / Fair Lending", lastAudit: "2026-02-01", status: "COMPLIANT" },
  { requirement: "Data Privacy (Customer PI)", regulation: "GDPR/UK DPA", lastAudit: "2026-01-15", status: "COMPLIANT" },
  { requirement: "Consumer Protection", regulation: "FCA CONC / TCF", lastAudit: "2026-02-01", status: "COMPLIANT" },
  { requirement: "Model Validation", regulation: "SR 11-7 / PRA SS1/23", lastAudit: "2026-01-15", status: "COMPLIANT" },
  { requirement: "Audit Trail & Logging", regulation: "SOX / Internal Audit", lastAudit: "2026-02-01", status: "COMPLIANT" },
];

const auditLogs = [
  { timestamp: "2026-02-13 14:23:47", user: "admin@barclays.com", action: "Override Risk Score", entity: "Customer C12345", details: "Manual override: 0.74 → 0.65", ip: "10.0.24.18" },
  { timestamp: "2026-02-13 13:58:12", user: "riskmanager@barclays.com", action: "Update Threshold", entity: "Risk Policy", details: "High risk: 0.60 → 0.62", ip: "10.0.24.19" },
  { timestamp: "2026-02-13 12:45:03", user: "system", action: "Model Deployment", entity: "ML Model v2.4.1", details: "Deployed to production", ip: "SYSTEM" },
  { timestamp: "2026-02-13 11:22:34", user: "compliance@barclays.com", action: "Export Audit Report", entity: "Compliance", details: "Q1 2026 audit report", ip: "10.0.24.22" },
  { timestamp: "2026-02-13 10:17:56", user: "admin@barclays.com", action: "Configure Alert", entity: "Alert Rule R-005", details: "New rule created", ip: "10.0.24.18" },
  { timestamp: "2026-02-13 09:34:21", user: "dataengineer@barclays.com", action: "Feature Update", entity: "Feature Store", details: "Added salary_delay_v2", ip: "10.0.24.45" },
];

const users = [
  { email: "admin@barclays.com", role: "System Admin", permissions: "Full access", lastLogin: "2026-02-13 14:23", status: "ACTIVE" },
  { email: "riskmanager@barclays.com", role: "Risk Manager", permissions: "View + Configure", lastLogin: "2026-02-13 13:58", status: "ACTIVE" },
  { email: "analyst@barclays.com", role: "Risk Analyst", permissions: "View only", lastLogin: "2026-02-13 09:12", status: "ACTIVE" },
  { email: "compliance@barclays.com", role: "Compliance Officer", permissions: "Audit access", lastLogin: "2026-02-13 11:22", status: "ACTIVE" },
];

const thresholds = [
  { label: "Low Risk Threshold", value: "0.30" },
  { label: "Medium Risk Threshold", value: "0.60" },
  { label: "High Risk Threshold", value: "0.80" },
];

const AdminCompliance = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-foreground">Admin & Compliance</h1>
            <p className="text-sm text-text-secondary mt-1">Regulatory compliance, audit logs, and policy configuration</p>
          </div>
          <RiskBadge level="success">COMPLIANCE STATUS: PASSED</RiskBadge>
        </div>

        {/* Regulatory Compliance */}
        <SectionCard title="Regulatory Compliance Checklist" action={<CheckCircle className="h-5 w-5 text-risk-low" />}>
          <DashboardTable headers={["Requirement", "Regulation", "Last Audit", "Status", "Evidence"]}>
            {complianceChecklist.map((row) => (
              <tr key={row.requirement} className="hover:bg-surface-hover transition-colors">
                <td className="px-4 py-3 text-sm text-foreground font-medium">{row.requirement}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.regulation}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.lastAudit}</td>
                <td className="px-4 py-3"><RiskBadge level="success">{row.status}</RiskBadge></td>
                <td className="px-4 py-3">
                  <button className="flex items-center gap-1 text-xs text-accent hover:text-accent/80 transition-colors">
                    <FileText className="h-3 w-3" /> View Docs
                  </button>
                </td>
              </tr>
            ))}
          </DashboardTable>
        </SectionCard>

        {/* Audit Logs */}
        <SectionCard title="Audit Logs" subtitle="Recent Activity">
          <DashboardTable headers={["Timestamp", "User", "Action", "Entity", "Details", "IP Address"]}>
            {auditLogs.map((log, i) => (
              <tr key={i} className="hover:bg-surface-hover transition-colors">
                <td className="px-4 py-3 text-xs font-mono text-text-muted whitespace-nowrap">{log.timestamp}</td>
                <td className="px-4 py-3 text-sm text-accent">{log.user}</td>
                <td className="px-4 py-3 text-sm text-foreground">{log.action}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{log.entity}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{log.details}</td>
                <td className="px-4 py-3 text-xs font-mono text-text-muted">{log.ip}</td>
              </tr>
            ))}
          </DashboardTable>
        </SectionCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Policy Configuration */}
          <SectionCard title="Risk Policy Configuration">
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-foreground mb-3">Threshold Settings</h4>
                <div className="space-y-3">
                  {thresholds.map((t) => (
                    <div key={t.label} className="flex items-center justify-between p-3 rounded-md bg-background border border-border">
                      <span className="text-sm text-text-secondary">{t.label}</span>
                      <span className="text-sm font-semibold text-foreground">{t.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-foreground mb-3">Intervention Triggers</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="h-2 w-2 rounded-full bg-risk-critical" />
                    <span className="text-text-secondary">Auto-trigger for Critical Risk</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="h-2 w-2 rounded-full bg-risk-high" />
                    <span className="text-text-secondary">Manual review for High Risk</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="h-2 w-2 rounded-full bg-risk-medium" />
                    <span className="text-text-secondary">Optional for Medium Risk</span>
                  </div>
                </div>
              </div>

              <button className="w-full px-4 py-2 text-xs rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">
                View Full Policy Document
              </button>
            </div>
          </SectionCard>

          {/* Fairness + Approval */}
          <div className="space-y-6">
            <SectionCard title="Intervention Fairness Policy" action={<Shield className="h-4 w-4 text-accent" />}>
              <div className="space-y-3">
                <div className="p-3 rounded-md bg-background border border-border">
                  <p className="text-sm font-medium text-foreground mb-1">Equal Treatment Principle</p>
                  <p className="text-xs text-text-secondary">All customers with similar risk profiles must be offered equivalent intervention options regardless of demographic attributes.</p>
                </div>
                <div className="p-3 rounded-md bg-background border border-border">
                  <p className="text-sm font-medium text-foreground mb-1">Bias Monitoring</p>
                  <ul className="space-y-1 text-xs text-text-secondary">
                    <li>• Demographic parity check (weekly)</li>
                    <li>• Disparate impact ratio &gt; 0.80</li>
                    <li>• Auto-alert if fairness index &lt; 0.90</li>
                  </ul>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Approval Workflow">
              <div className="p-3 rounded-md bg-risk-medium/5 border border-risk-medium/20">
                <p className="text-sm text-foreground">High-value interventions (&gt;Rs.5,000 impact) require manager approval.</p>
                <p className="text-xs text-text-muted mt-1">Standard interventions auto-approved.</p>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* User Roles */}
        <SectionCard
          title="User Roles"
          action={
            <div className="flex gap-2">
              <button className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">Add User</button>
              <button className="px-3 py-1.5 text-xs rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">Manage Roles</button>
            </div>
          }
        >
          <DashboardTable headers={["User", "Role", "Permissions", "Last Login", "Status"]}>
            {users.map((user) => (
              <tr key={user.email} className="hover:bg-surface-hover transition-colors">
                <td className="px-4 py-3 text-sm text-accent">{user.email}</td>
                <td className="px-4 py-3 text-sm text-foreground">{user.role}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{user.permissions}</td>
                <td className="px-4 py-3 text-xs font-mono text-text-muted">{user.lastLogin}</td>
                <td className="px-4 py-3"><RiskBadge level="success">{user.status}</RiskBadge></td>
              </tr>
            ))}
          </DashboardTable>
        </SectionCard>
      </div>
    </DashboardLayout>
  );
};

export default AdminCompliance;
