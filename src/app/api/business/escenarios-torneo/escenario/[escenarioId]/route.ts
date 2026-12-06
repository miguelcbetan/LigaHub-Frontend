import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ escenarioId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { escenarioId } = await context.params;
  return proxyBusinessRequest(
    _request,
    `/escenarios-torneo/escenario/${encodeURIComponent(escenarioId)}`,
  );
}
