import { useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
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

  const escapeHtml = (value) => {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // Get risk level for styling
  const getRiskLevel = (score) => {
    if (score >= 0.8) return "critical";
    if (score >= 0.6) return "high";
    if (score >= 0.3) return "medium";
    return "low";
  };

  const getReportCss = (scoped = false) => {
    if (scoped) {
      return `
        .pdf-report-root {
          font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
          color: #0b1f2a;
          background: #f7fafc;
        }
        .pdf-report-root * { box-sizing: border-box; }
        .pdf-report-root .page {
          max-width: 980px;
          margin: 24px auto;
          background: #ffffff;
          border: 1px solid #d7e1e8;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
        }
        .pdf-report-root header {
          padding: 28px 40px;
          background: linear-gradient(135deg, #00395d, #00527a);
          color: #ffffff;
        }
        .pdf-report-root header .eyebrow {
          text-transform: uppercase;
          letter-spacing: 0.2em;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.7);
        }
        .pdf-report-root header h1 {
          margin: 8px 0 0;
          font-size: 26px;
          letter-spacing: 0.02em;
        }
        .pdf-report-root header .meta {
          margin-top: 12px;
          font-size: 13px;
          color: rgba(255, 255, 255, 0.8);
        }
        .pdf-report-root .section {
          padding: 24px 40px;
          border-top: 1px solid #d7e1e8;
        }
        .pdf-report-root .section h2 {
          font-size: 16px;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          margin: 0 0 16px;
          color: #00395d;
        }
        .pdf-report-root .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        .pdf-report-root .kpi {
          border: 1px solid #d7e1e8;
          border-radius: 12px;
          padding: 16px;
          background: #e6f1f7;
        }
        .pdf-report-root .kpi .label {
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #4b6575;
        }
        .pdf-report-root .kpi .value {
          font-size: 20px;
          font-weight: 600;
          margin-top: 6px;
          color: #0b1f2a;
        }
        .pdf-report-root .pill {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 12px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #ffffff;
        }
        .pdf-report-root .pill.high { background: #c81e1e; }
        .pdf-report-root .pill.medium { background: #b45309; }
        .pdf-report-root .pill.low { background: #15803d; }
        .pdf-report-root .grid-2 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 16px;
        }
        .pdf-report-root .card {
          border: 1px solid #d7e1e8;
          border-radius: 12px;
          padding: 16px;
          background: #ffffff;
        }
        .pdf-report-root .card h3 {
          margin: 0 0 12px;
          font-size: 14px;
          color: #00395d;
        }
        .pdf-report-root .row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-size: 13px;
          color: #4b6575;
        }
        .pdf-report-root .row span:last-child {
          color: #0b1f2a;
          font-weight: 600;
        }
        .pdf-report-root table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        .pdf-report-root th, .pdf-report-root td {
          padding: 10px 12px;
          border-bottom: 1px solid #d7e1e8;
          text-align: left;
        }
        .pdf-report-root th {
          text-transform: uppercase;
          font-size: 11px;
          letter-spacing: 0.12em;
          color: #4b6575;
          background: #f2f6f8;
        }
        .pdf-report-root .note {
          background: #f9fbfc;
          border: 1px dashed #d7e1e8;
          border-radius: 10px;
          padding: 12px 16px;
          color: #4b6575;
          font-size: 12px;
        }
        .pdf-report-root .footer {
          padding: 18px 40px 28px;
          color: #4b6575;
          font-size: 11px;
          border-top: 1px solid #d7e1e8;
        }
      `;
    }

    return `
      :root {
        --barclays-blue: #00395d;
        --barclays-teal: #00a4a6;
        --barclays-sky: #e6f1f7;
        --ink: #0b1f2a;
        --muted: #4b6575;
        --border: #d7e1e8;
        --risk-high: #c81e1e;
        --risk-medium: #b45309;
        --risk-low: #15803d;
      }
      * { box-sizing: border-box; }
      body {
        font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
        margin: 0;
        color: var(--ink);
        background: #f7fafc;
      }
      .page {
        max-width: 980px;
        margin: 24px auto;
        background: #ffffff;
        border: 1px solid var(--border);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
      }
      header {
        padding: 28px 40px;
        background: linear-gradient(135deg, var(--barclays-blue), #00527a);
        color: #ffffff;
      }
      header .eyebrow {
        text-transform: uppercase;
        letter-spacing: 0.2em;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.7);
      }
      header h1 {
        margin: 8px 0 0;
        font-size: 26px;
        letter-spacing: 0.02em;
      }
      header .meta {
        margin-top: 12px;
        font-size: 13px;
        color: rgba(255, 255, 255, 0.8);
      }
      .section {
        padding: 24px 40px;
        border-top: 1px solid var(--border);
      }
      .section h2 {
        font-size: 16px;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        margin: 0 0 16px;
        color: var(--barclays-blue);
      }
      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
      }
      .kpi {
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 16px;
        background: var(--barclays-sky);
      }
      .kpi .label {
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .kpi .value {
        font-size: 20px;
        font-weight: 600;
        margin-top: 6px;
        color: var(--ink);
      }
      .pill {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #ffffff;
      }
      .pill.high { background: var(--risk-high); }
      .pill.medium { background: var(--risk-medium); }
      .pill.low { background: var(--risk-low); }
      .grid-2 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 16px;
      }
      .card {
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 16px;
        background: #ffffff;
      }
      .card h3 {
        margin: 0 0 12px;
        font-size: 14px;
        color: var(--barclays-blue);
      }
      .row {
        display: flex;
        justify-content: space-between;
        margin-bottom: 8px;
        font-size: 13px;
        color: var(--muted);
      }
      .row span:last-child {
        color: var(--ink);
        font-weight: 600;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      th, td {
        padding: 10px 12px;
        border-bottom: 1px solid var(--border);
        text-align: left;
      }
      th {
        text-transform: uppercase;
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--muted);
        background: #f2f6f8;
      }
      .note {
        background: #f9fbfc;
        border: 1px dashed var(--border);
        border-radius: 10px;
        padding: 12px 16px;
        color: var(--muted);
        font-size: 12px;
      }
      .footer {
        padding: 18px 40px 28px;
        color: var(--muted);
        font-size: 11px;
        border-top: 1px solid var(--border);
      }
      @media print {
        body { background: #ffffff; }
        .page { box-shadow: none; margin: 0; border: none; }
      }
    `;
  };

  const buildReportBody = (payload) => {
    const {
      customer_profile,
      risk_score,
      risk_band,
      default_probability,
      days_to_next_emi,
      stress_signals,
      risk_history
    } = payload;

    const reportDate = new Date();
    const reportDateStr = reportDate.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const nextEmiDate = new Date();
    nextEmiDate.setDate(nextEmiDate.getDate() + (days_to_next_emi || 15));
    const nextEmiDateStr = nextEmiDate.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    const riskLabel = risk_band || "MODERATE";
    const riskScoreStr = risk_score?.toFixed(2) || "N/A";
    const defaultProbStr = default_probability?.toFixed(1) || "0";
    const accountAge = "4.2 years";

    const stressRows = (stress_signals || [])
      .map((signal) => {
        return `
          <tr>
            <td>${escapeHtml(signal.type)}</td>
            <td>${escapeHtml(signal.current_value)}</td>
            <td>${escapeHtml(signal.risk_impact)}</td>
            <td>${escapeHtml(signal.contribution)}%</td>
          </tr>
        `;
      })
      .join("");

    const historyRows = (risk_history || [])
      .map((history) => {
        const label = history.days_ago === 0 ? "Today" : `${history.days_ago} days ago`;
        return `
          <tr>
            <td>${escapeHtml(label)}</td>
            <td>${escapeHtml(history.score?.toFixed(2))}</td>
            <td>${escapeHtml(history.band)}</td>
          </tr>
        `;
      })
      .join("");

    const recommendationText =
      risk_band === "HIGH"
        ? "Immediate intervention suggested. Offer payment restructuring before the next EMI date."
        : risk_band === "MEDIUM"
        ? "Monitor closely and consider proactive outreach to understand the customer situation."
        : "Continue regular monitoring. Customer is within acceptable risk limits.";

    return `
      <div class="page">
        <header>
          <div class="eyebrow">Barclays Retail Banking</div>
          <h1>Customer 360 Risk Profile Report</h1>
          <div class="meta">Customer ID: ${escapeHtml(customer_profile.customer_id)} &nbsp;|&nbsp; Generated: ${escapeHtml(reportDateStr)}</div>
        </header>

        <section class="section">
          <h2>Executive Summary</h2>
          <div class="kpi-grid">
            <div class="kpi">
              <div class="label">Current Risk Score</div>
              <div class="value">${escapeHtml(riskScoreStr)}</div>
            </div>
            <div class="kpi">
              <div class="label">Risk Band</div>
              <div class="value">
                <span class="pill ${escapeHtml(getRiskLevel(risk_score))}">${escapeHtml(riskLabel)} Risk</span>
              </div>
            </div>
            <div class="kpi">
              <div class="label">Default Probability</div>
              <div class="value">${escapeHtml(defaultProbStr)}%</div>
            </div>
            <div class="kpi">
              <div class="label">Next EMI Date</div>
              <div class="value">${escapeHtml(nextEmiDateStr)}</div>
            </div>
          </div>
        </section>

        <section class="section">
          <h2>Customer Snapshot</h2>
          <div class="grid-2">
            <div class="card">
              <h3>Customer Details</h3>
              <div class="row"><span>Age</span><span>${escapeHtml(customer_profile.age || "N/A")}</span></div>
              <div class="row"><span>Gender</span><span>${escapeHtml(customer_profile.gender || "N/A")}</span></div>
              <div class="row"><span>Primary Product</span><span>${escapeHtml(customer_profile.loan_type || "N/A")}</span></div>
              <div class="row"><span>Total Exposure</span><span>${escapeHtml(formatCurrency(customer_profile.loan_amount))}</span></div>
              <div class="row"><span>Monthly EMI</span><span>${escapeHtml(formatCurrency(customer_profile.emi_amount))}</span></div>
              <div class="row"><span>Income</span><span>${escapeHtml(formatCurrency(customer_profile.income))}</span></div>
            </div>
            <div class="card">
              <h3>Account Status</h3>
              <div class="row"><span>Region</span><span>${escapeHtml(customer_profile.region || "N/A")}</span></div>
              <div class="row"><span>Employment Type</span><span>${escapeHtml(customer_profile.employment_type || "N/A")}</span></div>
              <div class="row"><span>Income Group</span><span>${escapeHtml(customer_profile.income_group || "N/A")}</span></div>
              <div class="row"><span>EMI to Income Ratio</span><span>${escapeHtml(customer_profile.emi_to_income_ratio?.toFixed(2) || "N/A")}</span></div>
              <div class="row"><span>Credit Utilization</span><span>${escapeHtml((customer_profile.credit_utilization * 100)?.toFixed(1) || "0")}%</span></div>
              <div class="row"><span>Liquidity Buffer</span><span>${escapeHtml(formatCurrency(customer_profile.liquidity_buffer))}</span></div>
              <div class="row"><span>Account Age</span><span>${escapeHtml(accountAge)}</span></div>
            </div>
          </div>
        </section>

        <section class="section">
          <h2>Stress Signal Breakdown</h2>
          <table>
            <thead>
              <tr>
                <th>Signal Type</th>
                <th>Current Value</th>
                <th>Risk Impact</th>
                <th>Contribution</th>
              </tr>
            </thead>
            <tbody>
              ${stressRows || "<tr><td colspan='4'>No stress signals detected.</td></tr>"}
            </tbody>
          </table>
        </section>

        <section class="section">
          <h2>Risk History</h2>
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Score</th>
                <th>Band</th>
              </tr>
            </thead>
            <tbody>
              ${historyRows || "<tr><td colspan='3'>No history available.</td></tr>"}
            </tbody>
          </table>
        </section>

        <section class="section">
          <h2>Recommended Action</h2>
          <div class="note">${escapeHtml(recommendationText)}</div>
        </section>

        <div class="footer">
          Confidential. For internal Barclays use only. This report is generated from risk analytics systems and should be used alongside professional judgement.
        </div>
      </div>
    `;
  };

  const buildReportHtml = (payload) => {
    return `
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Customer 360 Risk Profile Report</title>
          <style>${getReportCss(false)}</style>
        </head>
        <body>
          ${buildReportBody(payload)}
        </body>
      </html>
    `;
  };

  const buildReportMarkupForPdf = (payload) => {
    return `
      <style>${getReportCss(true)}</style>
      <div class="pdf-report-root">
        ${buildReportBody(payload)}
      </div>
    `;
  };

  const handleDownloadReport = () => {
    if (!customerData || !customerData.customer_profile) return;

    const reportHtml = buildReportHtml(customerData);
    const blob = new Blob([reportHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const safeCustomerId = customerData.customer_profile.customer_id || "customer";
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `Customer360_Report_${safeCustomerId}_${dateStamp}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    if (!customerData || !customerData.customer_profile) return;

    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.style.top = "0";
    container.style.width = "980px";
    container.style.background = "#ffffff";
    container.innerHTML = buildReportMarkupForPdf(customerData);
    document.body.appendChild(container);

    try {
      const reportElement = container.querySelector(".page");
      if (!reportElement) return;

      const canvas = await html2canvas(reportElement, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "pt", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const safeCustomerId = customerData.customer_profile.customer_id || "customer";
      const dateStamp = new Date().toISOString().slice(0, 10);
      pdf.save(`Customer360_Report_${safeCustomerId}_${dateStamp}.pdf`);
    } finally {
      document.body.removeChild(container);
    }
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
            <button
              onClick={handleDownloadReport}
              className="px-4 py-2 text-sm rounded-md border border-accent text-accent hover:bg-accent/10 transition-colors"
            >
              ⬇ Download Report
            </button>
            <button
              onClick={handleDownloadPdf}
              className="px-4 py-2 text-sm rounded-md bg-accent text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              ⬇ Download PDF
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
