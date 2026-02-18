import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, DashboardTable, SectionCard } from "@/components/DashboardComponents";
import { AlertTriangle, Clock, Filter, TrendingDown } from "lucide-react";
import { createTransactionStream, fetchAlertMetrics, fetchRecentTransactions } from "@/api/api";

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
  const defaultMetrics = {
    critical_count: 0,
    high_count: 0,
    medium_count: 0,
    noise_reduction: 0,
    avg_resolution_time: "N/A",
    active_alerts: 0,
  };

  const normalizeMetrics = (payload = {}, fallback = defaultMetrics) => {
    const source = payload?.metrics || payload;

    return {
      critical_count: Number(
        source?.critical_count ?? source?.critical ?? source?.criticalAlerts ?? fallback.critical_count
      ) || 0,
      high_count: Number(
        source?.high_count ?? source?.high ?? source?.highPriority ?? fallback.high_count
      ) || 0,
      medium_count: Number(
        source?.medium_count ?? source?.medium ?? source?.mediumPriority ?? fallback.medium_count
      ) || 0,
      noise_reduction: Number(source?.noise_reduction ?? source?.noiseReduction ?? fallback.noise_reduction) || 0,
      avg_resolution_time: source?.avg_resolution_time ?? source?.avgResolutionTime ?? fallback.avg_resolution_time,
      active_alerts: Number(source?.active_alerts ?? source?.activeAlerts ?? fallback.active_alerts) || 0,
    };
  };

  const [transactions, setTransactions] = useState([]);
  const [metrics, setMetrics] = useState(defaultMetrics);
  const [loading, setLoading] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [metricsData, txns] = await Promise.all([
          fetchAlertMetrics(),
          fetchRecentTransactions(50),
        ]);

        setMetrics(normalizeMetrics(metricsData, defaultMetrics));
        setTransactions(txns || []);
      } catch (error) {
        console.error("Error fetching alert management data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();

    const eventSource = createTransactionStream(
      (data) => {
        setTransactions(data || []);
        setStreamConnected(true);
      },
      (error) => {
        console.error("Transaction stream error:", error);
        setStreamConnected(false);
      }
    );

    const metricsInterval = setInterval(async () => {
      try {
        const metricsData = await fetchAlertMetrics();
        setMetrics((prev) => normalizeMetrics(metricsData, prev));
      } catch (error) {
        console.error("Error refreshing alert metrics:", error);
      }
    }, 10000);

    return () => {
      eventSource.close();
      clearInterval(metricsInterval);
    };
  }, []);

  const alerts = useMemo(() => {
    return (transactions || [])
      .map((txn) => {
        const score = Number(txn.score ?? 0);

        let priority = "low";
        let action = "MONITOR";

        if (score >= 0.8) {
          priority = "critical";
          action = "ESCALATE";
        } else if (score >= 0.6) {
          priority = "high";
          action = "REVIEW";
        } else if (score >= 0.3) {
          priority = "medium";
          action = "MONITOR";
        }

        return {
          priority,
          id: txn.id || "N/A",
          reason: txn.event || "Normal transaction",
          score,
          time: txn.time || "Now",
          action,
        };
      })
      .filter((alert) => alert.score >= 0.3)
      .slice(0, 50);
  }, [transactions]);

  const displayMetrics = useMemo(() => {
    const fromTransactions = (transactions || []).reduce(
      (acc, txn) => {
        const score = Number(txn?.score ?? txn?.risk_score ?? 0);

        if (score >= 0.8) acc.critical_count += 1;
        else if (score >= 0.6) acc.high_count += 1;
        else if (score >= 0.3) acc.medium_count += 1;
        else acc.low_count += 1;

        return acc;
      },
      { critical_count: 0, high_count: 0, medium_count: 0, low_count: 0 }
    );

    const hasTransactionCounts =
      fromTransactions.critical_count + fromTransactions.high_count + fromTransactions.medium_count > 0;

    const hasApiCounts =
      Number(metrics.critical_count || 0) + Number(metrics.high_count || 0) + Number(metrics.medium_count || 0) > 0;

    const totalTxn =
      fromTransactions.critical_count +
      fromTransactions.high_count +
      fromTransactions.medium_count +
      fromTransactions.low_count;

    const fallbackNoiseReduction = totalTxn > 0 ? Math.round((fromTransactions.low_count / totalTxn) * 100) : 0;

    const fallbackResolutionTime = fromTransactions.critical_count + fromTransactions.high_count + fromTransactions.medium_count > 0
      ? "0 min"
      : "0 min";

    const normalizedResolutionTime =
      metrics.avg_resolution_time && metrics.avg_resolution_time !== "N/A"
        ? metrics.avg_resolution_time
        : fallbackResolutionTime;

    return {
      critical_count: hasApiCounts ? Number(metrics.critical_count || 0) : fromTransactions.critical_count,
      high_count: hasApiCounts ? Number(metrics.high_count || 0) : fromTransactions.high_count,
      medium_count: hasApiCounts ? Number(metrics.medium_count || 0) : fromTransactions.medium_count,
      noise_reduction: Number(metrics.noise_reduction || 0) || fallbackNoiseReduction,
      avg_resolution_time: normalizedResolutionTime,
      active_alerts:
        Number(metrics.active_alerts || 0) ||
        (hasTransactionCounts
          ? fromTransactions.critical_count + fromTransactions.high_count + fromTransactions.medium_count
          : 0),
    };
  }, [metrics, transactions]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Alert Management System</h1>
          <p className="text-sm text-text-secondary mt-1">
            {displayMetrics.active_alerts || 0} Active Alerts
            {streamConnected && <span className="text-green-500 ml-2">● Connected</span>}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Critical Alerts" value={displayMetrics.critical_count || 0} subtitle="Requires immediate action" icon={AlertTriangle} variant="danger" />
          <StatCard title="High Priority" value={displayMetrics.high_count || 0} subtitle="Review within 24h" icon={AlertTriangle} variant="warning" />
          <StatCard title="Medium Priority" value={displayMetrics.medium_count || 0} subtitle="Review within 72h" />
          <StatCard title="Noise Reduction" value={`${displayMetrics.noise_reduction || 0}%`} subtitle="vs rule-based system" icon={Filter} variant="success" />
          <StatCard title="Avg Resolution Time" value={displayMetrics.avg_resolution_time || "N/A"} subtitle="Kafka-driven queue" icon={Clock} variant="accent" />
        </div>

        {/* Smart Alerts Queue */}
        <SectionCard title="Smart Alerts Queue">
          <DashboardTable headers={["Priority", "Customer ID", "Trigger Reason", "Risk Score", "Time", "Action"]}>
            {loading ? (
              <tr>
                <td className="px-4 py-8 text-center text-text-muted" colSpan={6}>Loading alerts...</td>
              </tr>
            ) : alerts.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-text-muted" colSpan={6}>No medium/high-risk transactions yet. Waiting for Kafka stream...</td>
              </tr>
            ) : alerts.map((alert) => (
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
                    <span className="text-sm font-semibold text-risk-low">{displayMetrics.noise_reduction || 0}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full bg-risk-low transition-all duration-500"
                      style={{ width: `${Math.min(displayMetrics.noise_reduction || 0, 100)}%` }}
                    />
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
