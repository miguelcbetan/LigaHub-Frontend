import { afterEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "./route";

describe("business seguimiento proxy", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["GET", GET],
    ["POST", POST],
    ["DELETE", DELETE],
  ] as const)("reenvía %s al seguimiento del partido con el token", async (method, handler) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const request = new Request("http://localhost/api/business/seguimiento", {
      method,
      headers: { Authorization: "Bearer token", "Content-Type": "application/json" },
      body: method === "GET" ? undefined : "{}",
    });

    const response = await handler(request, {
      params: Promise.resolve({ partidoId: "partido-1" }),
    });

    expect(response.status).toBe(200);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:3030/posiciones-espaciales/partido/partido-1/seguimiento");
    expect(options.method).toBe(method);
    expect(options.headers.get("Authorization")).toBe("Bearer token");
  });
});
