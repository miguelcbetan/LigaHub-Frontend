import { beforeEach, describe, expect, it, vi } from "vitest";
import { businessEscenariosTorneoApi } from "./business-escenarios-torneo";

describe("businessEscenariosTorneoApi filtered queries", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  it("queries assignments by tournament", async () => {
    await businessEscenariosTorneoApi.findByTorneo("torneo-123");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/business/escenarios-torneo/torneo/torneo-123",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
  });

  it("queries assignments by venue", async () => {
    await businessEscenariosTorneoApi.findByEscenario("escenario-123");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/business/escenarios-torneo/escenario/escenario-123",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
  });
});
