import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, DashboardTable, SectionCard } from "@/components/DashboardComponents";
import { Shield, Send, TrendingUp, CheckCircle, MessageSquare, Mail, Smartphone } from "lucide-react";

const interventionOptions = [
  { title: "Payment Holiday", desc: "Skip next 2 EMI payments", impact: "High acceptance", variant: "accent" },
  { title: "EMI Restructuring", desc: "Extend tenure by 6 months", impact: "Medium acceptance", variant: "default" },
  { title: "Interest Reduction", desc: "Reduce rate by 1.5% for 3 months", impact: "High cost", variant: "default" },
  { title: "Soft Reminder", desc: "Payment due notification", impact: "Low intervention", variant: "default" },
];

const outcomes = [
  { id: "C48392", intervention: "Payment Holiday", channel: "SMS", date: "2026-02-10", response: "Accepted", outcome: "On-time payment", status: "success" },
  { id: "C29481", intervention: "EMI Restructure", channel: "Email", date: "2026-02-09", response: "Accepted", outcome: "Monitoring", status: "pending" },
  { id: "C83921", intervention: "Soft Reminder", channel: "Push", date: "2026-02-08", response: "Read", outcome: "Payment made", status: "success" },
  { id: "C12847", intervention: "Payment Holiday", channel: "SMS", date: "2026-02-07", response: "No response", outcome: "Follow-up sent", status: "pending" },
  { id: "C76234", intervention: "Interest Reduction", channel: "RM Call", date: "2026-02-06", response: "Accepted", outcome: "On-time payment", status: "success" },
  { id: "C45123", intervention: "Soft Reminder", channel: "Email", date: "2026-02-05", response: "Declined", outcome: "Escalated", status: "failed" },
  { id: "C92381", intervention: "EMI Restructure", channel: "SMS", date: "2026-02-04", response: "Accepted", outcome: "Restructured", status: "success" },
];

const channels = [
  { name: "SMS", icon: MessageSquare, delivery: "94%", response: "12%" },
  { name: "Email", icon: Mail, delivery: "89%", response: "8%" },
  { name: "Push Notification", icon: Smartphone, delivery: "18%", response: "5%" },
];

const InterventionManagement = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Intervention Management</h1>
          <p className="text-sm text-text-secondary mt-1">Recommended Actions & Outreach Tracking</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Interventions Pending" value="847" subtitle="Awaiting approval" icon={Shield} variant="accent" />
          <StatCard title="Sent Today" value="1,234" subtitle="Across all channels" icon={Send} variant="default" />
          <StatCard title="Acceptance Rate" value="64%" subtitle="Last 30 days" icon={TrendingUp} variant="success" />
          <StatCard title="Success Rate" value="71%" subtitle="Prevented default" icon={CheckCircle} variant="success" />
        </div>

        {/* Recommended Interventions */}
        <SectionCard title="Recommended Interventions" subtitle="Sample Customer: C12345">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {interventionOptions.map((opt, i) => (
              <div
                key={i}
                className="rounded-lg border border-border bg-background p-4 hover:border-accent/50 hover:bg-surface-hover transition-all duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-text-muted font-medium">Option {i + 1}</span>
                  {i === 0 && <RiskBadge level="success">Recommended</RiskBadge>}
                </div>
                <h3 className="text-sm font-semibold text-foreground mb-1">{opt.title}</h3>
                <p className="text-xs text-text-secondary mb-3">{opt.desc}</p>
                <p className="text-xs text-text-muted">Impact: {opt.impact}</p>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Channel Selection */}
          <SectionCard title="Channel Selection" className="lg:col-span-1">
            <div className="space-y-3">
              {channels.map((ch) => (
                <div key={ch.name} className="flex items-center justify-between p-3 rounded-md bg-background border border-border hover:border-accent/30 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <ch.icon className="h-4 w-4 text-accent" />
                    <span className="text-sm text-foreground">{ch.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-text-secondary">Delivery: {ch.delivery}</div>
                    <div className="text-xs text-text-muted">Response: {ch.response}</div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Message Preview */}
          <SectionCard title="Message Preview" subtitle="Tone: Empathetic | Channel: SMS" className="lg:col-span-2">
            <div className="bg-background rounded-lg border border-border p-4">
              <p className="text-sm text-text-secondary leading-relaxed">
                Hi John,<br /><br />
                We've noticed some recent changes in your financial activity and wanted to reach out to help.<br /><br />
                We can offer you a 2-month payment holiday on your personal loan to give you some breathing room. No fees, no penalties.<br /><br />
                Interested? Reply YES or call us at 0800-XXX-XXXX.<br /><br />
                <span className="text-accent">— Your Barclays Team</span>
              </p>
              <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-xs text-text-muted">Character count: 287 | Segments: 2</span>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 text-xs rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">Edit</button>
                  <button className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">Send</button>
                </div>
              </div>
            </div>
            <div className="mt-4 p-3 rounded-md bg-accent/5 border border-accent/20">
              <p className="text-xs font-medium text-accent mb-1">USP: GenAI Personalization Layer</p>
              <p className="text-xs text-text-secondary">AI-generated personalized message preview • Tone selection • Dynamic script generation • A/B testing engine</p>
            </div>
          </SectionCard>
        </div>

        {/* Outcome Tracking Table */}
        <SectionCard title="Intervention Outcome Tracking">
          <DashboardTable headers={["Customer ID", "Intervention", "Channel", "Sent Date", "Response", "Outcome", "Status"]}>
            {outcomes.map((row) => (
              <tr key={row.id} className="hover:bg-surface-hover transition-colors">
                <td className="px-4 py-3 text-sm font-mono text-accent">{row.id}</td>
                <td className="px-4 py-3 text-sm text-foreground">{row.intervention}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.channel}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.date}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.response}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.outcome}</td>
                <td className="px-4 py-3">
                  <RiskBadge level={row.status}>{row.status === "success" ? "✓ SUCCESS" : row.status === "pending" ? "PENDING" : "✗ FAILED"}</RiskBadge>
                </td>
              </tr>
            ))}
          </DashboardTable>
        </SectionCard>

        {/* Effectiveness Summary */}
        <SectionCard title="Intervention Effectiveness" subtitle="30-day summary">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-foreground">847</p>
              <p className="text-xs text-text-muted mt-1">Awaiting Approval</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-foreground">34,281</p>
              <p className="text-xs text-text-muted mt-1">Total Sent</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-risk-low">21,940</p>
              <p className="text-xs text-text-muted mt-1">Accepted (64%)</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-risk-medium">12,341</p>
              <p className="text-xs text-text-muted mt-1">Declined (36%)</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-accent">15,577</p>
              <p className="text-xs text-text-muted mt-1">Prevented Default (71%)</p>
            </div>
          </div>
        </SectionCard>
      </div>
    </DashboardLayout>
  );
};

export default InterventionManagement;
