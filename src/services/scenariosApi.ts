import { mockScenarios, type ScenarioSummary } from "../data/scenarios";
import { apiRequest } from "./apiClient";

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false";

type ScenariosResponse = { scenarios: ScenarioSummary[] };

/** Mock mode is enabled by default. Switch it off when GET /api/scenarios is deployed. */
export async function getScenarios(): Promise<ScenarioSummary[]> {
  if (USE_MOCK_DATA) {
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    return mockScenarios;
  }
  const data = await apiRequest<ScenariosResponse>("/api/scenarios");
  return data.scenarios;
}