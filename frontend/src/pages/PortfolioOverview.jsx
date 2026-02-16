import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, SectionCard } from "@/components/DashboardComponents";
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

const riskData = [
  { band: "0-0.3", customers: 45000 },
  { band: "0.3-0.6", customers: 9000 },
  { band: "0.6-0.8", customers: 2000 },
  { band: "0.8-1", customers: 800 },
];

const trendData = [
  { day: "D-30", score: 0.11 },
  { day: "D-25", score: 0.13 },
  { day: "D-20", score: 0.14 },
  { day: "D-15", score: 0.16 },
  { day: "D-10", score: 0.17 },
  { day: "D-5", score: 0.18 },
  { day: "Today", score: 0.21 },
];


const productRiskData = [
  { product: "Credit Card", risk: 18 },
  { product: "Personal Loan", risk: 24 },
  { product: "Auto Loan", risk: 12 },
  { product: "MSME", risk: 31 },
];

const geographyData = [
  { city: "London", value: 3.2 },
  { city: "Manchester", value: 5.1 },
  { city: "Birmingham", value: 4.7 },
  { city: "Glasgow", value: 6.3 },
];

function PortfolioOverview() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-foreground">Portfolio Overview</h1>
          <p className="text-sm text-text-secondary mt-1">Risk distribution and key metrics</p>
        </div>

        {/* Top Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Active Customers" 
            value="56,250" 
            subtitle="23% vs Last Month" 
          />
          <StatCard 
            title="Early Stress (0.3–0.6)" 
            value="8,500" 
            subtitle="15.1% of portfolio" 
            variant="warning"
          />
          <StatCard 
            title="High Risk (0.6–0.9)" 
            value="2,100" 
            subtitle="3.7% of portfolio" 
            variant="danger"
          />
          <StatCard 
            title="Critical Risk (0.9+)" 
            value="650" 
            subtitle="1.2% of portfolio" 
            variant="danger"
          />
        </div>

        {/* Secondary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard 
            title="Predicted 30-Day Delinquency" 
            value="4.8%" 
            subtitle="-0.3pp from baseline" 
            variant="warning"
          />
          <StatCard 
            title="Estimated Loss Prevented" 
            value="₹2.4M" 
            subtitle="Based on interventions" 
            variant="success"
          />
          <StatCard 
            title="Collection Cost Saved" 
            value="67%" 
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

          <SectionCard title="Risk Trend - Last 30 Days">
            <div className="w-full h-[250px]">
              <ResponsiveContainer>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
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
                      style={{ width: `${item.value * 10}%` }}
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
