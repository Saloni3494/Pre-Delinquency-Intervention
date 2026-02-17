import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { StatCard, RiskBadge, SectionCard } from "@/components/DashboardComponents";
import { fetchCustomerDetails, createTransactionStream } from "@/api/api";

function Customer360() {
  const [customerId, setCustomerId] = useState("");
  const [customerData, setCustomerData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [streamConnected, setStreamConnected] = useState(false);

  // Handle customer ID input submission
  const handleSearch = (e) => {
    e.preventDefault();
    if (customerId.trim()) {
      fetchData(customerId.trim());
    }
  };

  // Fetch customer data
  const fetchData = async (id) => {
    setLoading(true);
    setError(null);
    setCustomerData(null);
    
    try {
      const data = await fetchCustomerDetails(id);
      if (data.error) {
        setError(data.error);
      } else {
        setCustomerData(data);
      }
    } catch (err) {
      setError("Failed to fetch customer data. Please check if the backend is running.");
      console.error("Error fetching customer:", err);
    } finally {
      setLoading(false);
    }
  };

  // Set up real-time updates when customer data is loaded
  useEffect(() => {
    if (!customerData || !customerData.customer_profile) return;

    // Track if components is mounted
    let isMounted = true;

    // Set up SSE stream for real-time updates
    const eventSource = createTransactionStream(
      (data) => {
        if (!isMounted) return;
        // Just mark as connected, don't refetch immediately to avoid infinite loop
        setStreamConnected(true);
      },
      (error) => {
        console.error("Stream error:", error);
        if (isMounted) setStreamConnected(false);
      }
    );

    // Poll for updates every 30 seconds (reduced frequency to avoid overload)
    const pollInterval = setInterval(() => {
      if (customerData && customerData.customer_profile && isMounted) {
        // Use a timeout to prevent blocking
        setTimeout(() => {
          if (isMounted) {
            fetchData(customerData.customer_profile.customer_id);
          }
        }, 0);
      }
    }, 30000);

    return () => {
      isMounted = false;
      eventSource.close();
      clearInterval(pollInterval);
      setStreamConnected(false);
    };
  }, [customerData?.customer_profile?.customer_id]);

  // Format currency
  const formatCurrency = (value) => {
    if (!value && value !== 0) return "N/A";
    return `₹${value.toLocaleString('en-IN')}`;
  };

  // Get risk level for styling
  const getRiskLevel = (score) => {
    if (score >= 0.8) return "critical";
    if (score >= 0.6) return "high";
    if (score >= 0.3) return "medium";
    return "low";
  };

  // Show search form if no customer data
  if (!customerData && !loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-foreground">Customer 360° Risk Profile</h1>
            <p className="text-sm text-text-secondary mt-1">Enter a customer ID to view their risk profile</p>
          </div>

          {/* Search Box */}
          <div className="max-w-md mx-auto mt-12">
            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <label htmlFor="customerId" className="block text-sm font-medium text-text-secondary mb-2">
                  Enter Customer ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="customerId"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    placeholder="e.g., CUST_00001"
                    className="flex-1 px-4 py-2 rounded-md border border-border bg-background text-foreground placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-md bg-accent text-accent-foreground hover:bg-accent/90 transition-colors"
                  >
                    Search
                  </button>
                </div>
              </div>
              {error && (
                <p className="text-sm text-risk-high">{error}</p>
              )}
            </form>
            
            {/* Sample Customer IDs hint */}
            <div className="mt-8 p-4 rounded-lg border border-border bg-card">
              <p className="text-xs text-text-muted mb-2">Available Customer IDs (sample):</p>
              <div className="flex flex-wrap gap-2">
                {["CUST_00001", "CUST_00002", "CUST_00003", "CUST_00004", "CUST_00005"].map((id) => (
                  <button
                    key={id}
                    onClick={() => {
                      setCustomerId(id);
                      fetchData(id);
                    }}
                    className="px-3 py-1 text-xs rounded-md bg-surface-elevated text-text-secondary hover:bg-accent/20 hover:text-accent transition-colors"
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Loading state
  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-foreground">Customer 360° Risk Profile</h1>
            <p className="text-sm text-text-secondary mt-1">Loading customer data...</p>
          </div>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-foreground">Customer 360° Risk Profile</h1>
            <p className="text-sm text-text-secondary mt-1">Error loading customer data</p>
          </div>
          <div className="p-4 rounded-lg border border-risk-high/30 bg-risk-high/5">
            <p className="text-risk-high">{error}</p>
            <button
              onClick={() => setCustomerData(null)}
              className="mt-4 px-4 py-2 text-sm rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors"
            >
              ← Back to Search
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const { customer_profile, risk_score, risk_band, default_probability, days_to_next_emi, stress_signals, risk_history } = customerData;

  // Calculate account age (simulated)
  const accountAge = "4.2 years"; // This would come from backend in a real implementation

  // Format next EMI date
  const nextEmiDate = new Date();
  nextEmiDate.setDate(nextEmiDate.getDate() + (days_to_next_emi || 15));
  const nextEmiDateStr = nextEmiDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-foreground">Customer 360° Risk Profile</h1>
            <p className="text-sm text-text-secondary mt-1">
              Customer ID: {customer_profile.customer_id} 
              {streamConnected && <span className="text-green-500 ml-2">● Live</span>}
            </p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => fetchData(customer_profile.customer_id)}
              className="px-4 py-2 text-sm rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors"
            >
              ↻ Refresh
            </button>
            <button className="px-4 py-2 text-sm rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors">
              ⬇ Download Report
            </button>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">CURRENT RISK SCORE</p>
            <p className="text-2xl font-semibold text-foreground mb-2">{risk_score?.toFixed(2) || "N/A"}</p>
            <div className="h-2 rounded-full bg-surface-elevated overflow-hidden mb-2">
              <div 
                className={`h-full rounded-full ${
                  getRiskLevel(risk_score) === 'critical' ? 'bg-risk-critical' :
                  getRiskLevel(risk_score) === 'high' ? 'bg-risk-high' :
                  getRiskLevel(risk_score) === 'medium' ? 'bg-risk-medium' :
                  'bg-risk-low'
                }`} 
                style={{ width: `${(risk_score || 0) * 100}%` }} 
              />
            </div>
            <p className="text-xs text-text-muted">Scale: 0.0 - 1.0</p>
          </div>

          <div className={`rounded-lg border ${
            risk_band === 'HIGH' ? 'border-risk-high/30 bg-risk-high/5' :
            risk_band === 'MEDIUM' ? 'border-risk-medium/30 bg-risk-medium/5' :
            'border-risk-low/30 bg-risk-low/5'
          } p-5`}>
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">RISK BAND</p>
            <p className={`text-2xl font-semibold mb-2 ${
              risk_band === 'HIGH' ? 'text-risk-high' :
              risk_band === 'MEDIUM' ? 'text-risk-medium' :
              'text-risk-low'
            }`}>
              {risk_band || "MODERATE"} RISK
            </p>
            <RiskBadge level={getRiskLevel(risk_score)}>
              {risk_band === 'HIGH' ? '⚠ Threshold Exceeded' : 
               risk_band === 'MEDIUM' ? '◐ Moderate Risk' : 
               '✓ Within Limits'}
            </RiskBadge>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">DEFAULT PROBABILITY</p>
            <p className="text-2xl font-semibold text-risk-medium mb-2">{default_probability?.toFixed(1) || "0"}%</p>
            <p className="text-xs text-text-muted">Next 2-4 weeks</p>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted mb-2">PREDICTED NEXT EMI DATE</p>
            <p className="text-2xl font-semibold text-foreground mb-2">{nextEmiDateStr}</p>
            <p className="text-xs text-text-muted">{days_to_next_emi || 15} days from today</p>
          </div>
        </div>

        {/* Details Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SectionCard title="Customer Details">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Age</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.age || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Gender</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.gender || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Primary Product</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.loan_type || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Total Exposure</span>
                <span className="text-sm font-medium text-foreground">{formatCurrency(customer_profile.loan_amount)}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Monthly EMI</span>
                <span className="text-sm font-medium text-foreground">{formatCurrency(customer_profile.emi_amount)}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Income</span>
                <span className="text-sm font-medium text-foreground">{formatCurrency(customer_profile.income)}</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Account Status">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Region</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.region || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Employment Type</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.employment_type || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Income Group</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.income_group || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">EMI to Income Ratio</span>
                <span className="text-sm font-medium text-foreground">{customer_profile.emi_to_income_ratio?.toFixed(2) || "N/A"}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Credit Utilization</span>
                <span className="text-sm font-medium text-foreground">{(customer_profile.credit_utilization * 100)?.toFixed(1) || "0"}%</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-background">
                <span className="text-sm text-text-muted">Liquidity Buffer</span>
                <span className="text-sm font-medium text-foreground">{formatCurrency(customer_profile.liquidity_buffer)}</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Risk History">
            <div className="space-y-3">
              {risk_history && risk_history.length > 0 ? (
                risk_history.map((history, index) => (
                  <div 
                    key={index} 
                    className={`flex items-center justify-between p-2 rounded-md ${
                      index === 0 ? 'bg-risk-high/5 border border-risk-high/20' : 'bg-background'
                    }`}
                  >
                    <span className="text-sm text-text-muted">
                      {history.days_ago === 0 ? 'Today' : `${history.days_ago} days ago`}
                    </span>
                    <span className={`text-sm font-medium ${
                      history.score >= 0.6 ? 'text-risk-high' :
                      history.score >= 0.3 ? 'text-risk-medium' :
                      'text-foreground'
                    }`}>
                      {history.score?.toFixed(2)} ({history.band})
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-between p-2 rounded-md bg-background">
                  <span className="text-sm text-text-muted">No history available</span>
                  <span className="text-sm font-medium text-foreground">N/A</span>
                </div>
              )}
              {risk_history && risk_history.length > 1 && (
                <div className="flex items-center justify-between p-2 rounded-md bg-background">
                  <span className="text-sm text-text-muted">Trend</span>
                  <span className={`text-sm font-medium ${
                    risk_history[0].score > risk_history[risk_history.length - 1].score ? 'text-risk-high' : 'text-risk-low'
                  }`}>
                    {risk_history[0].score > risk_history[risk_history.length - 1].score ? '↑ Increasing' : '↓ Decreasing'}
                  </span>
                </div>
              )}
            </div>
          </SectionCard>
        </div>

        {/* Stress Signal Breakdown */}
        <SectionCard title="Stress Signal Breakdown">
          <div className="overflow-x-auto">
            {stress_signals && stress_signals.length > 0 ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-elevated">
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Signal Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Current Value</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Risk Impact</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-muted">Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stress_signals.map((signal, index) => (
                    <tr key={index} className="hover:bg-surface-hover transition-colors">
                      <td className="px-4 py-3 text-sm text-foreground">{signal.type}</td>
                      <td className="px-4 py-3 text-sm text-foreground">{signal.current_value}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-risk-high">{signal.risk_impact}</td>
                      <td className="px-4 py-3">
                        <div className="h-2 w-24 rounded-full bg-surface-elevated overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-risk-high" 
                            style={{ width: `${signal.contribution}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-center py-8 text-text-muted">
                No stress signals detected for this customer
              </div>
            )}
          </div>
        </SectionCard>

        {/* Risk Drivers & Explanation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SHAP Drivers */}
          <SectionCard title="Top 5 Drivers of Risk (SHAP Values)">
            <div className="space-y-4">
              {stress_signals && stress_signals.length > 0 ? (
                stress_signals.slice(0, 5).map((signal, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-foreground">{signal.type}</span>
                    <div className="flex items-center gap-2 flex-1 ml-4">
                      <div className="h-2 flex-1 rounded-full bg-surface-elevated overflow-hidden">
                        <div 
                          className="h-full rounded-full bg-accent" 
                          style={{ width: `${signal.contribution}%` }}
                        />
                      </div>
                      <span className="text-xs text-text-muted w-8">{signal.contribution}%</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-text-muted">
                  No risk drivers available
                </div>
              )}
            </div>
          </SectionCard>

          {/* Plain English Explanation */}
          <SectionCard title="Plain English Explanation">
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-border bg-background">
                <p className="text-sm font-semibold text-foreground mb-2">Risk increased due to:</p>
                {stress_signals && stress_signals.length > 0 ? (
                  <ul className="space-y-2">
                    {stress_signals.map((signal, index) => (
                      <li key={index} className="text-xs text-text-secondary flex items-start gap-2">
                        <span className="text-risk-high mt-0.5">•</span> {signal.current_value}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-text-muted">No risk factors identified</p>
                )}
              </div>

              <div className="p-4 rounded-lg border border-risk-high/30 bg-risk-high/5">
                <p className="text-sm font-semibold text-risk-high mb-2">RECOMMENDATION:</p>
                <p className="text-xs text-text-secondary mb-3">
                  {risk_band === 'HIGH' 
                    ? "Immediate intervention suggested. Offer payment restructuring before next EMI date."
                    : risk_band === 'MEDIUM'
                    ? "Monitor closely. Consider proactive outreach to understand customer situation."
                    : "Continue regular monitoring. Customer is within acceptable risk limits."}
                </p>
                {risk_band === 'HIGH' && (
                  <button className="w-full px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                    Start Intervention
                  </button>
                )}
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default Customer360;
