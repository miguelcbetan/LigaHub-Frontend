import { proxyBusinessRequest } from "@/lib/server/business-proxy";

// HU-GH-01: listar e iniciar conversaciones. El tiempo real va por WebSocket.
export function GET(request: Request) {
  return proxyBusinessRequest(request, "/chat/conversaciones");
}

export function POST(request: Request) {
  return proxyBusinessRequest(request, "/chat/conversaciones");
}
