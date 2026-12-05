import { proxyBusinessRequest } from "@/lib/server/business-proxy";

/** HU-GC-10: catálogo de métodos de pago. */
export function GET(request: Request) {
  return proxyBusinessRequest(request, "/metodos-pago");
}

export function POST(request: Request) {
  return proxyBusinessRequest(request, "/metodos-pago");
}
