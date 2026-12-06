import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ torneoId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { torneoId } = await context.params;
  return proxyBusinessRequest(
    _request,
    `/escenarios-torneo/torneo/${encodeURIComponent(torneoId)}`,
  );
}
