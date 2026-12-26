import { Navigate, Route, Routes } from "react-router-dom";
import WelcomePage from "./pages/Welcome/WelcomePage";
import LoginPage from "./pages/Login/LoginPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import ScenarioBriefingPage from "./pages/ScenarioBriefing/ScenarioBriefingPage";
import ConsultationPage from "./pages/Consultation/ConsultationPage";
import RecommendationPage from "./pages/Recommendation/RecommendationPage";
import AssessmentLoadingPage from "./pages/AssessmentLoading/AssessmentLoadingPage";



export default function App() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route
        path="/scenario/:scenarioId"
        element={<ScenarioBriefingPage />}
      />
      <Route
        path="/consultation/:sessionId"
        element={<ConsultationPage />}
      />
      <Route
        path="/recommendation/:sessionId"
        element={<RecommendationPage />}
      />
      <Route
        path="/consultation/:sessionId/assessing"
        element={<AssessmentLoadingPage />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}