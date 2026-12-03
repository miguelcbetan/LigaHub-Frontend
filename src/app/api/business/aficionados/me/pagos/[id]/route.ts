import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** HU-GE-04: estado del pago en ePayco de una boleta del aficionado de la sesión. */
export async function GET(request: Request, { params }: RouteContext) {
  const { id } = await params;
  return proxyBusinessRequest(request, `/aficionados/me/pagos/${encodeURIComponent(id)}`);
}
