import { proxyBusinessRequest } from "@/lib/server/business-proxy";

/** HU-GC-11: apuestas de todos los aficionados, o solo las de un partido. */
export function GET(request: Request) {
  const partidoId = new URL(request.url).searchParams.get("partido_id");
  const query = partidoId
    ? `?${new URLSearchParams({ partido_id: partidoId })}`
    : "";
  return proxyBusinessRequest(request, `/apuestas${query}`);
}
