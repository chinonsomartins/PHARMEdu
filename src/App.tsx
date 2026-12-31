import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import WelcomePage from "./pages/Welcome/WelcomePage";
import LoginPage from "./pages/Login/LoginPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import ScenarioBriefingPage from "./pages/ScenarioBriefing/ScenarioBriefingPage";
const PharmacyPage = lazy(() => import("./pages/Pharmacy/PharmacyPage"));
import RecommendationPage from "./pages/Recommendation/RecommendationPage";
import AssessmentLoadingPage from "./pages/AssessmentLoading/AssessmentLoadingPage";
import ResultsPage from "./pages/Results/ResultsPage";

// Demo-only check. The real backend must still verify every request.
function RequireUser() {
  return sessionStorage.getItem("pharmedu_user")
    ? <Outlet />
    : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
            <Route path="/" element={<WelcomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireUser />}>
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route
        path="/scenario/:scenarioId"
        element={<ScenarioBriefingPage />}
      />
      <Route
        path="/consultation/:sessionId"
        element={
  <Suspense fallback={<main className="briefing-screen">Opening the pharmacy...</main>}>
    <PharmacyPage />
  </Suspense>
}
      />
      <Route
        path="/recommendation/:sessionId"
        element={<RecommendationPage />}
      />
      <Route
        path="/consultation/:sessionId/assessing"
              element={<AssessmentLoadingPage />}
      />
      <Route path="/results/:sessionId" element={<ResultsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}