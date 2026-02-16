import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import PortfolioOverview from "./pages/PortfolioOverview";
import RealTimeMonitoring from "./pages/RealTimeMonitoring";
import Customer360 from "./pages/Customer360";
import Explainability from "./pages/Explainability";
import DecisionEngine from "./pages/DecisionEngine";
import InterventionManagement from "./pages/InterventionManagement";
import AlertManagement from "./pages/AlertManagement";
import ModelPerformance from "./pages/ModelPerformance";
import AdminCompliance from "./pages/AdminCompliance";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PortfolioOverview />} />
          <Route path="/monitoring" element={<RealTimeMonitoring />} />
          <Route path="/customer" element={<Customer360/>} />
          <Route path="/explainability" element={<Explainability />} />
          <Route path="/decision-engine" element={<DecisionEngine />} />
          <Route path="/intervention" element={<InterventionManagement />} />
          <Route path="/alerts" element={<AlertManagement />} />
          <Route path="/model" element={<ModelPerformance />} />
          <Route path="/admin" element={<AdminCompliance />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
