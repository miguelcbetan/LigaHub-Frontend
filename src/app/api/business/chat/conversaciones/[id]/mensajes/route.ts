import { proxyBusinessRequest } from "@/lib/server/business-proxy";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function rutaMensajes({ params }: RouteContext): Promise<string> {
  const { id } = await params;
  return `/chat/conversaciones/${encodeURIComponent(id)}/mensajes`;
}

// Solo se reenvían los parámetros de paginación conocidos; Business los valida.
export async function GET(request: Request, context: RouteContext) {
  const params = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const clave of ["antes", "limite"]) {
    const valor = params.get(clave);
    if (valor) query.set(clave, valor);
  }
  const sufijo = query.size ? `?${query.toString()}` : "";
  return proxyBusinessRequest(request, `${await rutaMensajes(context)}${sufijo}`);
}

export async function POST(request: Request, context: RouteContext) {
  return proxyBusinessRequest(request, await rutaMensajes(context));
}
