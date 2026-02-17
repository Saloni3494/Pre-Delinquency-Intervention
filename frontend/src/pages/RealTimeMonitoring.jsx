import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, SectionCard } from "@/components/DashboardComponents";
import { fetchRealtimeMetrics, fetchRecentTransactions, createTransactionStream } from "@/api/api";

const RealTimeMonitoring = () => {
  const [kpiData, setKpiData] = useState([
    { title: "EVENTS/MINUTE", value: "0", sub: "Loading...", variant: "default" },
    { title: "RISK THRESHOLD CROSSED", value: "0", sub: "Loading...", variant: "danger" },
    { title: "AVG PROCESSING TIME", value: "0ms", sub: "Loading...", variant: "default" },
    { title: "ALERTS TRIGGERED", value: "0", sub: "Loading...", variant: "warning" },
  ]);
  
  const [transactions, setTransactions] = useState([]);
  const [eventDistribution, setEventDistribution] = useState([]);
  const [velocityData, setVelocityData] = useState({
    scoresUpdated: 0,
    avgScoreIncrease: 0,
    customersHighRisk: 0
  });
  const [loading, setLoading] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);

  // Fetch initial data and set up real-time stream
  useEffect(() => {
    // Fetch initial data
    const fetchInitialData = async () => {
      try {
        const [metrics, txns] = await Promise.all([
          fetchRealtimeMetrics(),
          fetchRecentTransactions(50)
        ]);
        
        updateMetrics(metrics);
        setTransactions(txns);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching initial data:", error);
        setLoading(false);
      }
    };

    fetchInitialData();

    // Set up SSE stream for real-time transactions
    const eventSource = createTransactionStream(
      (data) => {
        setTransactions(data);
        setStreamConnected(true);
      },
      (error) => {
        console.error("Stream error:", error);
        setStreamConnected(false);
      }
    );

    // Poll for metrics every 5 seconds
    const metricsInterval = setInterval(async () => {
      try {
        const metrics = await fetchRealtimeMetrics();
        updateMetrics(metrics);
      } catch (error) {
        console.error("Error fetching metrics:", error);
      }
    }, 5000);

    return () => {
      eventSource.close();
      clearInterval(metricsInterval);
    };
  }, []);

  const updateMetrics = (metrics) => {
    // Update KPI data
    setKpiData([
      { 
        title: "EVENTS/MINUTE", 
        value: metrics.events_per_minute?.toString() || "0", 
        sub: `Total: ${metrics.total_events || 0} events`,
        variant: "default" 
      },
      { 
        title: "RISK THRESHOLD CROSSED", 
        value: metrics.risk_threshold_crossed?.toString() || "0", 
        sub: "Last 5 minutes",
        variant: "danger" 
      },
      { 
        title: "AVG PROCESSING TIME", 
        value: metrics.avg_processing_time || "0ms", 
        sub: "End-to-end latency",
        variant: "default" 
      },
      { 
        title: "ALERTS TRIGGERED", 
        value: metrics.alerts_triggered?.toString() || "0", 
        sub: "Awaiting review",
        variant: "warning" 
      },
    ]);

    // Update event distribution
    if (metrics.event_distribution) {
      const distribution = Object.entries(metrics.event_distribution)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
      setEventDistribution(distribution);
    }

    // Update velocity data
    setVelocityData({
      scoresUpdated: metrics.events_per_minute || 0,
      avgScoreIncrease: 0.08,
      customersHighRisk: metrics.high_risk_customers || 0
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Real-Time Monitoring</h1>
          <p className="text-sm text-text-secondary mt-1">
            Live transaction stream and event detection
            {streamConnected && <span className="text-green-500 ml-2">● Connected</span>}
          </p>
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
            {loading ? (
              <div className="text-center py-8 text-text-muted">Loading transactions...</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-elevated">
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Customer ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Event Detected</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Timestamp</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Risk Score</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Change</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Status</th>
                    {/* <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Loan Type</th> */}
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
                        <span className={txn.change?.includes("↑") ? "text-risk-high" : "text-risk-low"}>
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
                      {/* <td className="px-4 py-3 text-sm text-text-secondary">{txn.loanType}</td> */}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="mt-4 p-3 rounded-md bg-accent/5 border border-accent/20 text-center">
            <span className="text-xs text-accent font-medium">
              ⚡ Stream {streamConnected ? "updating in real-time" : "connecting..."}
            </span>
          </div>
        </SectionCard>

        {/* Event & Velocity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Event Type Distribution */}
          <SectionCard title="Event Type Distribution (Last 1 Hour)">
            <div className="space-y-4">
              {eventDistribution.length > 0 ? (
                eventDistribution.map((item, index) => (
                  <div key={index} className="rounded-lg border border-border bg-background p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-foreground">{item.name}</span>
                      <span className="text-sm font-semibold text-accent">{item.value}</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-500"
                        style={{ width: `${Math.min((item.value / 1.5), 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-text-muted">Loading event data...</div>
              )}
            </div>
          </SectionCard>

          {/* Risk Score Update Velocity */}
          <SectionCard title="Risk Score Update Velocity">
            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-lg border border-border bg-background p-4">
                <p className="text-xs text-text-muted font-medium mb-1">SCORES UPDATED (LAST 1 MIN)</p>
                <p className="text-2xl font-semibold text-foreground">{velocityData.scoresUpdated}</p>
              </div>
              <div className="rounded-lg border border-risk-medium/30 bg-risk-medium/5 p-4">
                <p className="text-xs text-text-muted font-medium mb-1">AVG SCORE INCREASE</p>
                <p className="text-2xl font-semibold text-risk-medium">+{velocityData.avgScoreIncrease}</p>
              </div>
              <div className="rounded-lg border border-risk-high/30 bg-risk-high/5 p-4">
                <p className="text-xs text-text-muted font-medium mb-1">CUSTOMERS MOVED TO HIGH RISK</p>
                <p className="text-2xl font-semibold text-risk-high">{velocityData.customersHighRisk}</p>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default RealTimeMonitoring;
