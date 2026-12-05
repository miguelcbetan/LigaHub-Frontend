import { proxyBusinessRequest } from "@/lib/server/business-proxy";

/** HU-GC-11: partidos habilitados para apostar, con sus cuotas. */
export function GET(request: Request) {
  return proxyBusinessRequest(request, "/aficionados/me/partidos-apostables");
}
