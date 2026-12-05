import { proxyBusinessRequest } from "@/lib/server/business-proxy";

/** HU-GC-11: totales y ganancia neta de las apuestas del aficionado. */
export function GET(request: Request) {
  return proxyBusinessRequest(request, "/aficionados/me/apuestas/resumen");
}
