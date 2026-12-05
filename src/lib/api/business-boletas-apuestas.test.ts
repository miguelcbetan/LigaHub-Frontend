import { afterEach, describe, expect, it, vi } from "vitest";
import { businessApuestasApi } from "./business-apuestas";
import { businessBoletasApi } from "./business-boletas";
import { BusinessApiError } from "./business-torneos";

const ok = () =>
  new Response(JSON.stringify({ id: "x" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

describe("clientes de administración de boletas y apuestas", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("usa el proxy del mismo origen en cada operación", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const boleta = { aficionado_id: "a-1", partido_id: "p-1", localidad_id: "l-1" };
    const cuotas = { local: 1.8, empate: 3.2, visitante: 4.5 };

    await businessBoletasApi.findAll();
    await businessBoletasApi.create(boleta);
    await businessBoletasApi.update("b-1", { estado: "USADA" });
    await businessBoletasApi.remove("b-1");
    await businessApuestasApi.findAll();
    await businessApuestasApi.findAll({ partido_id: "p-1" });
    await businessApuestasApi.findOne("ap-1");
    await businessApuestasApi.estadoPartido("p-1");
    await businessApuestasApi.configurarPartido("p-1", { habilitadas: true, cuotas });
    await businessApuestasApi.liquidarPartido("p-1");

    expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method, init.body])).toEqual([
      ["/api/business/boletas", "GET", undefined],
      ["/api/business/boletas", "POST", JSON.stringify(boleta)],
      ["/api/business/boletas/b-1", "PATCH", JSON.stringify({ estado: "USADA" })],
      ["/api/business/boletas/b-1", "DELETE", undefined],
      ["/api/business/apuestas", "GET", undefined],
      ["/api/business/apuestas?partido_id=p-1", "GET", undefined],
      ["/api/business/apuestas/ap-1", "GET", undefined],
      ["/api/business/partidos/p-1/apuestas", "GET", undefined],
      [
        "/api/business/partidos/p-1/apuestas",
        "PATCH",
        JSON.stringify({ habilitadas: true, cuotas }),
      ],
      ["/api/business/partidos/p-1/apuestas/liquidacion", "POST", undefined],
    ]);
  });

  it("propaga el 409 de cupo al reactivar una boleta", async () => {
    const message = 'La localidad "Oriental" está agotada para este partido';
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ statusCode: 409, message }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(businessBoletasApi.update("b-1", { estado: "ACTIVA" })).rejects.toEqual(
      new BusinessApiError(409, message),
    );
  });
});
