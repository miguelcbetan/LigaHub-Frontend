import { afterEach, expect, it, vi } from "vitest";
import { GET as getPerfiles } from "../../perfiles/me/route";
import { GET as getJugador, POST as postJugador } from "../../jugadores/me/route";
import { GET as getMensajes, POST as postMensaje } from "./[id]/mensajes/route";
import { GET, POST } from "./route";

afterEach(() => vi.unstubAllGlobals());

it("reenvía perfiles, jugador propio y chat con token, cuerpo y paginación (HU-GH-01)", async () => {
  const fetchMock = vi.fn().mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  const base = "http://localhost/api/business";
  const headers = { Authorization: "Bearer token", "Content-Type": "application/json" };
  const jugador = JSON.stringify({ fecha_nacimiento: "1986-10-08", nacionalidad: "Colombiana" });
  const inicio = JSON.stringify({ email: "dairo@liga.test" });
  const mensaje = JSON.stringify({ contenido: "hola" });
  const context = { params: Promise.resolve({ id: "conv/1" }) };

  await getPerfiles(new Request(`${base}/perfiles/me`, { headers }));
  await getJugador(new Request(`${base}/jugadores/me`, { headers }));
  await postJugador(new Request(`${base}/jugadores/me`, { method: "POST", headers, body: jugador }));
  await GET(new Request(`${base}/chat/conversaciones`, { headers }));
  await POST(new Request(`${base}/chat/conversaciones`, { method: "POST", headers, body: inicio }));
  await getMensajes(
    new Request(`${base}/chat/conversaciones/x/mensajes?antes=2026-12-01T10:00:00Z&limite=20&otro=1`, { headers }),
    context,
  );
  await getMensajes(new Request(`${base}/chat/conversaciones/x/mensajes`, { headers }), context);
  await postMensaje(
    new Request(`${base}/chat/conversaciones/x/mensajes`, { method: "POST", headers, body: mensaje }),
    context,
  );

  const mensajes = "/chat/conversaciones/conv%2F1/mensajes";
  expect(
    fetchMock.mock.calls.map(([target, init]) => {
      const url = new URL(target);
      return [url.pathname + url.search, init.method, init.body, init.headers.get("Authorization")];
    }),
  ).toEqual([
    ["/perfiles/me", "GET", undefined, "Bearer token"],
    ["/jugadores/me", "GET", undefined, "Bearer token"],
    ["/jugadores/me", "POST", jugador, "Bearer token"],
    ["/chat/conversaciones", "GET", undefined, "Bearer token"],
    ["/chat/conversaciones", "POST", inicio, "Bearer token"],
    [`${mensajes}?antes=2026-12-01T10%3A00%3A00Z&limite=20`, "GET", undefined, "Bearer token"],
    [mensajes, "GET", undefined, "Bearer token"],
    [mensajes, "POST", mensaje, "Bearer token"],
  ]);
});
