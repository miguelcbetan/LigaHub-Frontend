import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";
import { DELETE, GET as GET_ONE, PATCH } from "./[id]/route";

describe("business pelotas proxy", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reenvía lista y creación con el token y cuerpo", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("[]", { status: 200 }))
      .mockResolvedValueOnce(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await GET(new Request("http://localhost/api/business/pelotas", {
      headers: { Authorization: "Bearer token" },
    }));
    const body = JSON.stringify({ marca: "LigaHub", modelo: "Pro", talla: 5 });
    await POST(new Request("http://localhost/api/business/pelotas", {
      method: "POST",
      headers: { Authorization: "Bearer token", "Content-Type": "application/json" },
      body,
    }));

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
      ["http://localhost:3030/pelotas", "GET"],
      ["http://localhost:3030/pelotas", "POST"],
    ]);
    expect(fetchMock.mock.calls[0][1].headers.get("Authorization")).toBe("Bearer token");
    expect(fetchMock.mock.calls[1][1].body).toBe(body);
  });

  it("reenvía detalle, cambios de asignación y eliminación al id codificado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const context = { params: Promise.resolve({ id: "ball/1" }) };

    await GET_ONE(new Request("http://localhost/api/business/pelotas/ball%2F1"), context);
    await PATCH(
      new Request("http://localhost/api/business/pelotas/ball%2F1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partido_id: null }),
      }),
      context,
    );
    await DELETE(
      new Request("http://localhost/api/business/pelotas/ball%2F1", { method: "DELETE" }),
      context,
    );

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
      ["http://localhost:3030/pelotas/ball%2F1", "GET"],
      ["http://localhost:3030/pelotas/ball%2F1", "PATCH"],
      ["http://localhost:3030/pelotas/ball%2F1", "DELETE"],
    ]);
  });
});