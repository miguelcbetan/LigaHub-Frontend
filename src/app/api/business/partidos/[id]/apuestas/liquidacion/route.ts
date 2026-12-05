import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** HU-GC-11: reintento de la liquidación de las apuestas del partido. */
export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return proxyBusinessRequest(
    request,
    `/partidos/${encodeURIComponent(id)}/apuestas/liquidacion`,
  );
}
