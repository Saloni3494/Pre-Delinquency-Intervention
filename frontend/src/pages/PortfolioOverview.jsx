import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, SectionCard } from "@/components/DashboardComponents";
import { fetchPortfolioMetrics, createTransactionStream } from "@/api/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line
} from "recharts";

// Default fallback data
const defaultRiskData = [
  { band: "0-0.3", customers: 0 },
  { band: "0.3-0.6", customers: 0 },
  { band: "0.6-0.8", customers: 0 },
  { band: "0.8-1", customers: 0 },
];

const defaultTrendData = [
  { day: "D-30", score: 0 },
  { day: "D-25", score: 0 },
  { day: "D-20", score: 0 },
  { day: "D-15", score: 0 },
  { day: "D-10", score: 0 },
  { day: "D-5", score: 0 },
  { day: "Today", score: 0 },
];

const staticProductRiskData = [
  { product: "Credit Card", risk: 18 },
  { product: "Personal Loan", risk: 24 },
  { product: "Auto Loan", risk: 12 },
  { product: "MSME", risk: 31 },
];

const staticGeographyData = [
  { city: "London", value: 3.2 },
  { city: "Manchester", value: 5.1 },
  { city: "Birmingham", value: 4.7 },
  { city: "Glasgow", value: 6.3 },
];

function PortfolioOverview() {
  const [kpiData, setKpiData] = useState({
    totalActiveCustomers: 0,
    earlyStressCount: 0,
    highRiskCount: 0,
    criticalRiskCount: 0,
    totalCustomers: 0
  });
  
  const [secondaryMetrics, setSecondaryMetrics] = useState({
    predictedDelinquency: 0,
    estimatedLossPrevented: 0,
    collectionCostSaved: 0
  });
  
  const [riskData, setRiskData] = useState(defaultRiskData);
  const [trendData, setTrendData] = useState(defaultTrendData);
  const [productRiskData, setProductRiskData] = useState(staticProductRiskData);
  const [geographyData, setGeographyData] = useState(staticGeographyData);
  
  const [loading, setLoading] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);

  // Fetch initial data and set up real-time stream
  useEffect(() => {
    // Fetch initial portfolio metrics
    const fetchInitialData = async () => {
      try {
        const metrics = await fetchPortfolioMetrics();
        updatePortfolioData(metrics);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching portfolio metrics:", error);
        setLoading(false);
      }
    };

    fetchInitialData();

    // Set up SSE stream for real-time updates
    const eventSource = createTransactionStream(
      (data) => {
        // When we receive new transaction data, refresh the portfolio metrics
        fetchPortfolioMetrics()
          .then(metrics => updatePortfolioData(metrics))
          .catch(err => console.error("Error refreshing portfolio:", err));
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
        const metrics = await fetchPortfolioMetrics();
        updatePortfolioData(metrics);
      } catch (error) {
        console.error("Error fetching portfolio metrics:", error);
      }
    }, 5000);

    return () => {
      eventSource.close();
      clearInterval(metricsInterval);
    };
  }, []);

  const updatePortfolioData = (metrics) => {
    const totalCustomers = metrics.total_active_customers || 0;
    const earlyStress = metrics.early_stress_count || 0;
    const highRisk = metrics.high_risk_count || 0;
    const criticalRisk = metrics.critical_risk_count || 0;
    
    // Update KPI data
    setKpiData({
      totalActiveCustomers: totalCustomers,
      earlyStressCount: earlyStress,
      highRiskCount: highRisk,
      criticalRiskCount: criticalRisk,
      totalCustomers: totalCustomers
    });

    // Update secondary metrics
    setSecondaryMetrics({
      predictedDelinquency: metrics.predicted_30day_delinquency || 0,
      estimatedLossPrevented: metrics.estimated_loss_prevented || 2400000, // Default ₹2.4M
      collectionCostSaved: 67 // Keep default for now
    });

    // Update charts data
    if (metrics.risk_distribution && metrics.risk_distribution.length > 0) {
      setRiskData(metrics.risk_distribution);
    }

    if (metrics.risk_trend && metrics.risk_trend.length > 0) {
      // If we have trend data from API, use it; otherwise use default
      if (metrics.risk_trend.length >= 7) {
        setTrendData(metrics.risk_trend);
      } else {
        // Pad with default data if not enough points
        const paddedTrend = [...defaultTrendData.slice(0, 7 - metrics.risk_trend.length), ...metrics.risk_trend];
        setTrendData(paddedTrend);
      }
    }

    // Keep Product-Wise Risk Segmentation and Geography Risk View static
    // Uncomment below lines if you want to make them dynamic in the future
    // if (metrics.product_risk && metrics.product_risk.length > 0) {
    //   setProductRiskData(metrics.product_risk);
    // }
    // if (metrics.geography_risk && metrics.geography_risk.length > 0) {
    //   setGeographyData(metrics.geography_risk);
    // }
  };

  // Calculate percentages
  const calculatePercentage = (count, total) => {
    if (!total || total === 0) return "0%";
    return `${((count / total) * 100).toFixed(1)}%`;
  };

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + "M";
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + "K";
    }
    return num.toString();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Portfolio Overview</h1>
          <p className="text-sm text-text-secondary mt-1">
            Risk distribution and key metrics
            {streamConnected && <span className="text-green-500 ml-2">● Live</span>}
          </p>
        </div>

        {/* Top Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Active Customers" 
            value={loading ? "..." : formatNumber(kpiData.totalActiveCustomers)} 
            subtitle="Real-time from Kafka"
          />
          <StatCard 
            title="Early Stress (0.3–0.6)" 
            value={loading ? "..." : formatNumber(kpiData.earlyStressCount)} 
            subtitle={loading ? "Loading..." : `${calculatePercentage(kpiData.earlyStressCount, kpiData.totalCustomers)} of portfolio`}
            variant="warning"
          />
          <StatCard 
            title="High Risk (0.6–0.9)" 
            value={loading ? "..." : formatNumber(kpiData.highRiskCount)} 
            subtitle={loading ? "Loading..." : `${calculatePercentage(kpiData.highRiskCount, kpiData.totalCustomers)} of portfolio`}
            variant="danger"
          />
          <StatCard 
            title="Critical Risk (0.9+)" 
            value={loading ? "..." : formatNumber(kpiData.criticalRiskCount)} 
            subtitle={loading ? "Loading..." : `${calculatePercentage(kpiData.criticalRiskCount, kpiData.totalCustomers)} of portfolio`}
            variant="danger"
          />
        </div>

        {/* Secondary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard 
            title="Predicted 30-Day Delinquency" 
            value={loading ? "..." : `${secondaryMetrics.predictedDelinquency}%`} 
            subtitle="Based on current risk profile"
            variant="warning"
          />
          <StatCard 
            title="Estimated Loss Prevented" 
            value={loading ? "..." : `₹${formatNumber(secondaryMetrics.estimatedLossPrevented)}`} 
            subtitle="Based on interventions"
            variant="success"
          />
          <StatCard 
            title="Collection Cost Saved" 
            value={`${secondaryMetrics.collectionCostSaved}%`} 
            subtitle="vs reactive collections"
            variant="accent"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SectionCard title="Risk Distribution Heatmap">
            <div className="w-full h-[250px]">
              <ResponsiveContainer>
                <BarChart data={riskData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="band" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Bar dataKey="customers" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title="Risk Trend - Real-time">
            <div className="w-full h-[250px]">
              <ResponsiveContainer>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" domain={[0, 1]} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#22c55e"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SectionCard title="Product-Wise Risk Segmentation">
            <div className="w-full h-[250px]">
              <ResponsiveContainer>
                <BarChart
                  layout="vertical"
                  data={productRiskData}
                  margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis
                    type="category"
                    dataKey="product"
                    stroke="#94a3b8"
                  />
                  <Tooltip />
                  <Bar
                    dataKey="risk"
                    fill="#3b82f6"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>


          <SectionCard title="Geography Risk View">
            <div className="space-y-4">
              {geographyData.map((item, index) => (
                <div key={index} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground">{item.city}</span>
                    <span className="text-sm font-semibold text-accent">{item.value}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${Math.min(item.value * 10, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default PortfolioOverview;
