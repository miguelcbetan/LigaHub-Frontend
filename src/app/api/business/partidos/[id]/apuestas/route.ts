import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** HU-GC-11: apertura de apuestas del partido y sus cuotas. */
async function forward(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return proxyBusinessRequest(request, `/partidos/${encodeURIComponent(id)}/apuestas`);
}

export function GET(request: Request, context: RouteContext) {
  return forward(request, context);
}

export function PATCH(request: Request, context: RouteContext) {
  return forward(request, context);
}
