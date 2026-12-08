import { beforeEach, describe, expect, it, vi } from "vitest";
import { businessPelotasApi } from "./business-pelotas";

describe("businessPelotasApi", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  it("uses the pelotas collection for list and create", async () => {
    await businessPelotasApi.findAll();
    await businessPelotasApi.create({
      marca: "LigaHub",
      modelo: "Pro",
      talla: 5,
      partido_id: "partido-1",
    });

    expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      ["/api/business/pelotas", "GET"],
      ["/api/business/pelotas", "POST"],
    ]);
    expect(fetchMock.mock.calls[1][1].body).toBe(
      JSON.stringify({
        marca: "LigaHub",
        modelo: "Pro",
        talla: 5,
        partido_id: "partido-1",
      }),
    );
  });

  it("encodes the pelota id for detail, partial update and delete", async () => {
    await businessPelotasApi.findOne("ball/1");
    await businessPelotasApi.update("ball/1", { partido_id: null });
    await businessPelotasApi.remove("ball/1");

    expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      ["/api/business/pelotas/ball%2F1", "GET"],
      ["/api/business/pelotas/ball%2F1", "PATCH"],
      ["/api/business/pelotas/ball%2F1", "DELETE"],
    ]);
    expect(fetchMock.mock.calls[1][1].body).toBe(JSON.stringify({ partido_id: null }));
  });
});