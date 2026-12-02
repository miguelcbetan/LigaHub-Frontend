import { proxyBusinessRequest } from "@/lib/server/business-proxy";

// HU-GH-01: perfil de jugador propio. El segmento estático "me" tiene
// prioridad sobre /jugadores/[id].
export function GET(request: Request) {
  return proxyBusinessRequest(request, "/jugadores/me");
}

export function POST(request: Request) {
  return proxyBusinessRequest(request, "/jugadores/me");
}
