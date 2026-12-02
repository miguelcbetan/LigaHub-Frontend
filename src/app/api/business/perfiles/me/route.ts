import { proxyBusinessRequest } from "@/lib/server/business-proxy";

// HU-GH-01: perfiles (hincha y jugador) de la cuenta de la sesión.
export function GET(request: Request) {
  return proxyBusinessRequest(request, "/perfiles/me");
}
