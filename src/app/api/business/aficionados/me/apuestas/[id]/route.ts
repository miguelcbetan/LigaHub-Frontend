import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** HU-GC-11: el aficionado cancela su apuesta antes de que inicie el partido. */
export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return proxyBusinessRequest(
    request,
    `/aficionados/me/apuestas/${encodeURIComponent(id)}`,
  );
}
