import { Navigate, Route, Routes } from "react-router-dom";
import WelcomePage from "./pages/Welcome/WelcomePage";
import LoginPage from "./pages/Login/LoginPage";
import DashboardPage from "./pages/Dashboard/DashboardPage";
import ScenarioBriefingPage from "./pages/ScenarioBriefing/ScenarioBriefingPage";
import ConsultationPage from "./pages/Consultation/ConsultationPage";


function DashboardPlaceholder() {
  return (
    <main className="min-h-screen grid place-items-center px-5 text-center">
      <section className="glass-panel max-w-lg p-9">
        <h1 className="text-3xl font-extrabold text-pharm-navy">You're in!</h1>
        <p className="mt-3 text-slate-600">
          Dashboard navigation is ready. We'll build the dashboard screen next.
        </p>
        <a className="primary-button mt-7 inline-flex" href="/">
          Back to welcome
        </a>
      </section>
    </main>
  );
}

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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}