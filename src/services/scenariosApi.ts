import { mockScenarios, type ScenarioSummary } from "../data/scenarios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false";

type ScenariosResponse = { scenarios: ScenarioSummary[] };

/** Mock mode is enabled by default. Switch it off when GET /api/scenarios is deployed. */
export async function getScenarios(): Promise<ScenarioSummary[]> {
  if (USE_MOCK_DATA) {
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    return mockScenarios;
  }
  if (!API_BASE_URL) throw new Error("VITE_API_BASE_URL is missing. Add it to your .env file.");

  const response = await fetch(`${API_BASE_URL}/api/scenarios`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    // Add the Cognito bearer token here through the shared auth service when connected.
  });
  if (!response.ok) throw new Error(`Could not load scenarios (HTTP ${response.status}).`);
  const data = (await response.json()) as ScenariosResponse;
  return data.scenarios;
}
