import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ partidoId: string }>;
}

async function forward(request: Request, context: RouteContext) {
  const { partidoId } = await context.params;
  return proxyBusinessRequest(
    request,
    `/posiciones-espaciales/partido/${encodeURIComponent(partidoId)}/seguimiento`,
  );
}

export function GET(request: Request, context: RouteContext) {
  return forward(request, context);
}

export function POST(request: Request, context: RouteContext) {
  return forward(request, context);
}

export function DELETE(request: Request, context: RouteContext) {
  return forward(request, context);
}
