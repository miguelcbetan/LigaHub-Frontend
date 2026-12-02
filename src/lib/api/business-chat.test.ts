import { afterEach, expect, it, vi } from "vitest";
import { chatApi } from "./business-chat";
import { misPerfilesApi, tienePerfil } from "./business-perfiles";

afterEach(() => vi.unstubAllGlobals());

it("llama a las rutas del chat y de perfiles sin enviar el id del usuario (HU-GH-01)", async () => {
  const fetchMock = vi.fn().mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  await chatApi.listar();
  await chatApi.iniciar("dairo@liga.test");
  await chatApi.historial("conv/1");
  await chatApi.historial("conv/1", { antes: "2026-12-01T10:00:00.000Z", limite: 20 });
  await chatApi.enviarRest("conv/1", "hola");
  await misPerfilesApi.misPerfiles();
  await misPerfilesApi.miJugador();
  await misPerfilesApi.convertirseJugador({ fecha_nacimiento: "1986-10-08", nacionalidad: "Colombiana" });

  const base = "/api/business/chat/conversaciones";
  expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method, init.body])).toEqual([
    [base, "GET", undefined],
    [base, "POST", JSON.stringify({ email: "dairo@liga.test" })],
    [`${base}/conv%2F1/mensajes`, "GET", undefined],
    [`${base}/conv%2F1/mensajes?antes=2026-12-01T10%3A00%3A00.000Z&limite=20`, "GET", undefined],
    [`${base}/conv%2F1/mensajes`, "POST", JSON.stringify({ contenido: "hola" })],
    ["/api/business/perfiles/me", "GET", undefined],
    ["/api/business/jugadores/me", "GET", undefined],
    [
      "/api/business/jugadores/me",
      "POST",
      JSON.stringify({ fecha_nacimiento: "1986-10-08", nacionalidad: "Colombiana" }),
    ],
  ]);
});

it("una cuenta tiene perfil si es hincha, jugador o ambos", () => {
  const sin = { user_id: 1, aficionado: null, jugador: null };
  expect(tienePerfil(sin)).toBe(false);
  expect(tienePerfil({ ...sin, aficionado: { id: "a", nombre: "Ana" } })).toBe(true);
  expect(tienePerfil({ ...sin, jugador: { id: "j", activo: false } })).toBe(true);
});
