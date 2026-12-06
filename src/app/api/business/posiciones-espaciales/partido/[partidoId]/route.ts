import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ partidoId: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const { partidoId } = await context.params;
  return proxyBusinessRequest(
    request,
    `/posiciones-espaciales/partido/${encodeURIComponent(partidoId)}`,
  );
}
