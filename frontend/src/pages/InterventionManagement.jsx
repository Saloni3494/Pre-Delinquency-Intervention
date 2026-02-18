import { useState, useEffect, useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, DashboardTable, SectionCard } from "@/components/DashboardComponents";
import { Shield, Send, TrendingUp, CheckCircle, MessageSquare, Mail, Smartphone, AlertTriangle } from "lucide-react";
import { 
  fetchInterventionRecommendations, 
  fetchInterventionMetrics, 
  fetchRecentInterventions,
  sendIntervention,
  createInterventionStream 
} from "@/api/api";

const interventionOptions = [
  { title: "Payment Holiday", desc: "Skip next 2 EMI payments", impact: "High acceptance", variant: "accent" },
  { title: "EMI Restructuring", desc: "Extend tenure by 6 months", impact: "Medium acceptance", variant: "default" },
  { title: "Interest Reduction", desc: "Reduce rate by 1.5% for 3 months", impact: "High cost", variant: "default" },
  { title: "Soft Reminder", desc: "Payment due notification", impact: "Low intervention", variant: "default" },
];

const channels = [
  { name: "SMS", icon: MessageSquare, delivery: "94%", response: "12%" },
  { name: "Email", icon: Mail, delivery: "89%", response: "8%" },
  { name: "Push Notification", icon: Smartphone, delivery: "18%", response: "5%" },
];

const InterventionManagement = () => {
  const defaultMetrics = {
    total_sent: 0,
    pending: 0,
    accepted_today: 0,
    rejected_today: 0,
    success_rate: 0,
    acceptance_rate: 0,
    by_channel: {},
    by_type: {}
  };

  const normalizeMetrics = (payload = {}, fallback = defaultMetrics) => {
    const source = payload?.metrics || payload;

    return {
      total_sent: Number(source?.total_sent ?? source?.totalSent ?? fallback.total_sent) || 0,
      pending: Number(source?.pending ?? source?.pending_count ?? fallback.pending) || 0,
      accepted_today: Number(source?.accepted_today ?? source?.acceptedToday ?? source?.accepted ?? fallback.accepted_today) || 0,
      rejected_today: Number(source?.rejected_today ?? source?.rejectedToday ?? source?.rejected ?? fallback.rejected_today) || 0,
      success_rate: Number(source?.success_rate ?? source?.successRate ?? fallback.success_rate) || 0,
      acceptance_rate: Number(source?.acceptance_rate ?? source?.acceptanceRate ?? fallback.acceptance_rate) || 0,
      by_channel: source?.by_channel ?? source?.byChannel ?? fallback.by_channel,
      by_type: source?.by_type ?? source?.byType ?? fallback.by_type
    };
  };

  const [recommendations, setRecommendations] = useState([]);
  const [metrics, setMetrics] = useState(defaultMetrics);
  const [interventions, setInterventions] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);

  // Fetch initial data
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [recs, metricsData, recentInterventions] = await Promise.all([
          fetchInterventionRecommendations(20),
          fetchInterventionMetrics(),
          fetchRecentInterventions(50)
        ]);
        
        setRecommendations(recs.recommendations || []);
        setMetrics(normalizeMetrics(metricsData, defaultMetrics));
        setInterventions(recentInterventions || []);
        
        // Set first customer as selected if available
        if (recs.recommendations && recs.recommendations.length > 0) {
          setSelectedCustomer(recs.recommendations[0]);
        }
        
        setLoading(false);
      } catch (error) {
        console.error("Error fetching intervention data:", error);
        setLoading(false);
      }
    };

    fetchInitialData();

    // Set up SSE stream for real-time intervention alerts
    const eventSource = createInterventionStream(
      (data) => {
        if (data && data.length > 0) {
          setRecommendations(prev => {
            const newRecs = [...data, ...prev].slice(0, 20);
            return newRecs;
          });
          if (!selectedCustomer) {
            setSelectedCustomer(data[0]);
          }
          setStreamConnected(true);
        }
      },
      (error) => {
        console.error("Intervention stream error:", error);
        setStreamConnected(false);
      }
    );

    // Poll for metrics every 10 seconds
    const metricsInterval = setInterval(async () => {
      try {
        const [metricsData, recentInterventions] = await Promise.all([
          fetchInterventionMetrics(),
          fetchRecentInterventions(50)
        ]);
        setMetrics((prev) => normalizeMetrics(metricsData, prev));
        setInterventions(recentInterventions || []);
      } catch (error) {
        console.error("Error fetching metrics:", error);
      }
    }, 10000);

    return () => {
      eventSource.close();
      clearInterval(metricsInterval);
    };
  }, []);

  const handleSendIntervention = async (customerId, interventionType, channel = "SMS") => {
    try {
      await sendIntervention({
        customer_id: customerId,
        type: interventionType,
        channel: channel
      });
      
      // Refresh data after sending
      const [recs, metricsData, recentInterventions] = await Promise.all([
        fetchInterventionRecommendations(20),
        fetchInterventionMetrics(),
        fetchRecentInterventions(50)
      ]);
      
      setRecommendations(recs.recommendations || []);
      setMetrics(normalizeMetrics(metricsData, defaultMetrics));
      setInterventions(recentInterventions || []);
      
      // Move to next customer
      const currentIndex = recommendations.findIndex(r => r.customer_id === customerId);
      if (currentIndex >= 0 && currentIndex < recommendations.length - 1) {
        setSelectedCustomer(recommendations[currentIndex + 1]);
      }
    } catch (error) {
      console.error("Error sending intervention:", error);
    }
  };

  const getRecommendedOptions = (customer) => {
    if (!customer || !customer.recommended_interventions) {
      return interventionOptions;
    }
    return customer.recommended_interventions.map((rec, i) => ({
      title: rec.type,
      desc: rec.description,
      impact: rec.impact,
      priority: rec.priority,
      variant: i === 0 ? "accent" : "default"
    }));
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    const date = new Date(timestamp * 1000);
    return date.toISOString().split('T')[0];
  };

  const displayMetrics = useMemo(() => {
    const safeInterventions = interventions || [];
    const acceptedFromRows = safeInterventions.filter((i) => i?.response === "Accepted").length;
    const rejectedFromRows = safeInterventions.filter((i) => i?.response === "Declined").length;
    const pendingFromRows = safeInterventions.filter((i) => !["Accepted", "Declined"].includes(i?.response)).length;
    const pendingFromRecommendations = (recommendations || []).length;

    const totalSent = Number(metrics.total_sent || 0) || safeInterventions.length;
    const accepted = Number(metrics.accepted_today || 0) || acceptedFromRows;
    const rejected = Number(metrics.rejected_today || 0) || rejectedFromRows;
    const derivedPending = Math.max(totalSent - accepted - rejected, pendingFromRows, pendingFromRecommendations, 0);
    const pending = Number(metrics.pending || 0) || derivedPending;

    const resolved = accepted + rejected;
    const acceptanceRate = Number(metrics.acceptance_rate || 0) || (resolved > 0 ? Math.round((accepted / resolved) * 100) : 0);
    const successRate = Number(metrics.success_rate || 0) || (totalSent > 0 ? Math.round((resolved / totalSent) * 100) : 0);

    return {
      total_sent: totalSent,
      pending,
      accepted_today: accepted,
      rejected_today: rejected,
      acceptance_rate: acceptanceRate,
      success_rate: successRate,
      by_channel: metrics.by_channel || {},
      by_type: metrics.by_type || {}
    };
  }, [interventions, recommendations, metrics]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Intervention Management</h1>
          <p className="text-sm text-text-secondary mt-1">Recommended Actions & Outreach Tracking</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Interventions Pending" 
            value={displayMetrics.pending || 0} 
            subtitle="Awaiting response" 
            icon={Shield} 
            variant="accent" 
          />
          <StatCard 
            title="Sent Today" 
            value={displayMetrics.total_sent || 0} 
            subtitle="Across all channels" 
            icon={Send} 
            variant="default" 
          />
          <StatCard 
            title="Acceptance Rate" 
            value={`${displayMetrics.acceptance_rate || 0}%`} 
            subtitle="Last 30 days" 
            icon={TrendingUp} 
            variant="success" 
          />
          <StatCard 
            title="Success Rate" 
            value={`${displayMetrics.success_rate || 0}%`} 
            subtitle="Prevented default" 
            icon={CheckCircle} 
            variant="success" 
          />
        </div>

        {/* Recommended Interventions */}
        <SectionCard 
          title="Recommended Interventions" 
          subtitle={selectedCustomer ? `Customer: ${selectedCustomer.customer_id} | Risk: ${(selectedCustomer.risk_score * 100).toFixed(0)}%` : "Loading recommendations..."}
        >
          {loading ? (
            <div className="text-center py-8 text-text-muted">Loading recommendations...</div>
          ) : recommendations.length === 0 ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-text-muted mx-auto mb-3" />
              <p className="text-text-muted">No high-risk alerts requiring intervention</p>
              <p className="text-xs text-text-muted mt-1">New alerts will appear here in real-time</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {getRecommendedOptions(selectedCustomer).map((opt, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-border bg-background p-4 hover:border-accent/50 hover:bg-surface-hover transition-all duration-150 cursor-pointer"
                  onClick={() => selectedCustomer && handleSendIntervention(selectedCustomer.customer_id, opt.title)}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-text-muted font-medium">Option {i + 1}</span>
                    {i === 0 && <RiskBadge level="success">Recommended</RiskBadge>}
                    {opt.priority && <RiskBadge level={opt.priority === "Critical" ? "danger" : opt.priority === "High" ? "warning" : "default"}>{opt.priority}</RiskBadge>}
                  </div>
                  <h3 className="text-sm font-semibold text-foreground mb-1">{opt.title}</h3>
                  <p className="text-xs text-text-secondary mb-3">{opt.desc}</p>
                  <p className="text-xs text-text-muted">Impact: {opt.impact}</p>
                </div>
              ))}
            </div>
          )}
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
            {displayMetrics.by_channel && Object.keys(displayMetrics.by_channel).length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-xs text-text-muted mb-2">Actual Performance:</p>
                <div className="space-y-2">
                  {Object.entries(displayMetrics.by_channel).map(([channel, count]) => (
                    <div key={channel} className="flex justify-between text-xs">
                      <span className="text-text-secondary">{channel}</span>
                      <span className="text-foreground font-medium">{count} sent</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                  <button 
                    className="px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    onClick={() => selectedCustomer && handleSendIntervention(selectedCustomer.customer_id, "Payment Holiday", "SMS")}
                    disabled={!selectedCustomer}
                  >
                    Send
                  </button>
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
            {(interventions.length > 0 ? interventions : []).map((row, idx) => (
              <tr key={idx} className="hover:bg-surface-hover transition-colors">
                <td className="px-4 py-3 text-sm font-mono text-accent">{row.customer_id || "N/A"}</td>
                <td className="px-4 py-3 text-sm text-foreground">{row.type || row.intervention || "N/A"}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.channel || "N/A"}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{formatDate(row.timestamp)}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.response || "Pending"}</td>
                <td className="px-4 py-3 text-sm text-text-secondary">{row.status || "N/A"}</td>
                <td className="px-4 py-3">
                  <RiskBadge level={row.response === "Accepted" ? "success" : row.response === "Declined" ? "danger" : "warning"}>
                    {row.response === "Accepted" ? "✓ SUCCESS" : row.response === "Declined" ? "✗ FAILED" : "PENDING"}
                  </RiskBadge>
                </td>
              </tr>
            ))}
          </DashboardTable>
        </SectionCard>

        {/* Effectiveness Summary */}
        <SectionCard title="Intervention Effectiveness" subtitle="30-day summary">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-foreground">{displayMetrics.pending || 0}</p>
              <p className="text-xs text-text-muted mt-1">Awaiting Response</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-foreground">{displayMetrics.total_sent || 0}</p>
              <p className="text-xs text-text-muted mt-1">Total Sent</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-risk-low">{displayMetrics.accepted_today || 0}</p>
              <p className="text-xs text-text-muted mt-1">Accepted ({displayMetrics.acceptance_rate || 0}%)</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-risk-medium">{displayMetrics.rejected_today || 0}</p>
              <p className="text-xs text-text-muted mt-1">Declined ({100 - (displayMetrics.acceptance_rate || 0)}%)</p>
            </div>
            <div className="text-center p-3">
              <p className="text-2xl font-semibold text-accent">{Math.round((displayMetrics.accepted_today || 0) * (displayMetrics.success_rate || 0) / 100) || 0}</p>
              <p className="text-xs text-text-muted mt-1">Prevented Default ({displayMetrics.success_rate || 0}%)</p>
            </div>
          </div>
        </SectionCard>
      </div>
    </DashboardLayout>
  );
};

export default InterventionManagement;
