import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeguimientoPartidoSection } from "./SeguimientoPartidoSection";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  findAllDeportes: vi.fn(),
  findAllJugadores: vi.fn(),
  findAllUsuarios: vi.fn(),
  estadoSeguimiento: vi.fn(),
  findByPartido: vi.fn(),
  findByEquipo: vi.fn(),
  iniciarSeguimiento: vi.fn(),
  detenerSeguimiento: vi.fn(),
  createSocket: vi.fn(),
  socket: {
    connected: false,
    on: vi.fn().mockReturnThis(),
    timeout: vi.fn().mockReturnValue({ emit: vi.fn() }),
    emit: vi.fn(),
    removeAllListeners: vi.fn(),
    disconnect: vi.fn(),
  },
}));

vi.mock("@/context/AuthContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/api/business-posiciones-espaciales", () => ({
  businessPosicionesEspacialesApi: {
    estadoSeguimiento: mocks.estadoSeguimiento,
    findByPartido: mocks.findByPartido,
    iniciarSeguimiento: mocks.iniciarSeguimiento,
    detenerSeguimiento: mocks.detenerSeguimiento,
  },
}));
vi.mock("@/lib/api/business-deportes", () => ({
  businessDeportesApi: { findAll: mocks.findAllDeportes },
  esPlantillaCancha: (value: string | null) =>
    value === "FUTBOL" || value === "BALONCESTO" || value === "TENIS",
}));
vi.mock("@/lib/api/business-jugadores", () => ({
  businessJugadoresApi: { findAll: mocks.findAllJugadores },
}));
vi.mock("@/lib/api/users", () => ({
  usersApi: { findAll: mocks.findAllUsuarios },
}));
vi.mock("@/lib/api/business-equipo-jugador", () => ({
  businessEquipoJugadorApi: { findByEquipo: mocks.findByEquipo },
}));
vi.mock("@/lib/realtime/posiciones-socket", () => ({
  createPosicionesSocket: mocks.createSocket,
}));

const position = {
  id: "pos-1",
  partido_id: "partido-1",
  x: 12.5,
  y: 8,
  tiempo_segundos: 42,
  jugador_id: "player-1",
  pelota_id: null,
};

const ballPosition = {
  id: "pos-ball",
  partido_id: "partido-1",
  x: 54,
  y: 34,
  tiempo_segundos: 42,
  jugador_id: null,
  pelota_id: "ball-1",
};

const visitorPosition = {
  id: "pos-visitor",
  partido_id: "partido-1",
  x: 90,
  y: 30,
  tiempo_segundos: 42,
  jugador_id: "player-4",
  pelota_id: null,
};

const partido = {
  id: "partido-1",
  estado: "EN_JUEGO" as const,
  equipo_local_id: "team-local",
  equipo_visitante_id: "team-visitor",
  equipo_local_nombre: "Once Caldas",
  equipo_visitante_nombre: "Manizales FC",
  pelota: { id: "ball-1", marca: "LigaHub", modelo: "Pro" },
};

const configuracionCancha = {
  plantilla_cancha: "FUTBOL",
  dimensiones_cancha: { largo_m: 105, ancho_m: 68 },
  sistema_coordenadas: {
    unidad: "m",
    origen: "esquina inferior izquierda",
    eje_x: "largo",
    eje_y: "ancho",
  },
};

function renderSection() {
  return render(
    <SeguimientoPartidoSection
      open
      partido={partido}
      deporteId="sport-1"
    />,
  );
}

describe("SeguimientoPartidoSection", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.resetAllMocks();
    mocks.socket.on.mockReturnThis();
    mocks.socket.timeout.mockReturnValue({ emit: vi.fn() });
    mocks.useAuth.mockReturnValue({
      token: "jwt",
      user: { roleNames: ["Aficionado"] },
    });
    mocks.findAllDeportes.mockResolvedValue([
      { id: "sport-1", nombre: "Fútbol", plantilla_cancha: "FUTBOL" },
    ]);
    mocks.findAllJugadores.mockResolvedValue([
      { id: "player-1", user_id: 1 },
      { id: "player-2", user_id: 2 },
      { id: "player-4", user_id: 4 },
    ]);
    mocks.findAllUsuarios.mockResolvedValue([
      { id: 1, name: "Ana García" },
      { id: 2, name: "Luis Pérez" },
      { id: 4, name: "Tomás Gómez" },
    ]);
    mocks.estadoSeguimiento.mockResolvedValue({
      partido_id: "partido-1",
      activo: true,
      ...configuracionCancha,
    });
    mocks.findByPartido.mockResolvedValue([position, visitorPosition, ballPosition]);
    mocks.findByEquipo.mockImplementation(async (equipoId: string) =>
      equipoId === "team-local"
        ? [
            { id: "member-1", equipo_id: "team-local", jugador_id: "player-1", activo: true },
            { id: "member-2", equipo_id: "team-local", jugador_id: "player-2", activo: true },
            { id: "member-3", equipo_id: "team-local", jugador_id: "player-3", activo: false },
          ]
        : [
            { id: "member-4", equipo_id: "team-visitor", jugador_id: "player-4", activo: true },
          ],
    );
    mocks.createSocket.mockReturnValue(mocks.socket);
  });

  it("permite consultar el estado y las posiciones a usuarios autenticados", async () => {
    renderSection();

    expect(await screen.findByText("Seguimiento activo")).toBeTruthy();
    expect(
      (await screen.findByTestId("marcador-player-1")).getAttribute("transform"),
    ).toBe("translate(12.5 60)");
    expect(screen.getByTestId("marcador-pelota").getAttribute("transform")).toBe(
      "translate(54 34)",
    );
    expect(screen.getByTestId("marcador-player-4").querySelector("circle")?.getAttribute("fill")).toBe(
      "#dc2626",
    );
    expect(screen.queryByTestId("marcador-player-2")).toBeNull();
    expect(screen.getByText("Luis Pérez")).toBeTruthy();
    expect(screen.queryByText("player-2")).toBeNull();
    const history = screen.getByText(/Historial reciente/).closest("details");
    if (!history) throw new Error("No se encontró el historial del seguimiento.");
    const historySummary = history.querySelector("summary");
    if (!historySummary) throw new Error("No se encontró el control del historial.");
    fireEvent.click(historySummary);
    expect(within(history).getByText("Ana García")).toBeTruthy();
    expect(within(history).queryByText("Jugador · player-1")).toBeNull();
    expect(screen.queryByRole("button", { name: /seguimiento/i })).toBeNull();
    expect(mocks.estadoSeguimiento).toHaveBeenCalledWith("partido-1");
    expect(mocks.findByPartido).toHaveBeenCalledWith("partido-1");
    expect(mocks.findByEquipo).toHaveBeenCalledWith("team-local");
    expect(mocks.findByEquipo).toHaveBeenCalledWith("team-visitor");
  });

  it("mueve el marcador cuando llega una actualización Socket.IO", async () => {
    renderSection();
    await screen.findByTestId("marcador-player-1");
    await waitFor(() => expect(mocks.createSocket).toHaveBeenCalled());

    const positionListener = mocks.socket.on.mock.calls.find(
      ([event]) => event === "posicion:actualizada",
    )?.[1] as ((value: typeof position) => void) | undefined;
    expect(positionListener).toBeTruthy();

    act(() => {
      positionListener?.({
        ...position,
        id: "pos-2",
        x: 80,
        y: 15,
        tiempo_segundos: 43,
      });
    });

    expect(screen.getByTestId("marcador-player-1").getAttribute("transform")).toBe(
      "translate(80 53)",
    );
  });

  it("solo muestra controles de inicio y detención al administrador deportivo", async () => {
    mocks.useAuth.mockReturnValue({
      token: "jwt",
      user: { roleNames: ["Administrador deportivo"] },
    });
    mocks.estadoSeguimiento.mockResolvedValue({
      partido_id: "partido-1",
      activo: false,
    });
    mocks.iniciarSeguimiento.mockResolvedValue({
      partido_id: "partido-1",
      estado: "activo",
      jugadores: 22,
      pelota: true,
      ...configuracionCancha,
    });

    renderSection();
    const startButton = await screen.findByRole("button", { name: "Iniciar seguimiento" });
    startButton.click();

    await waitFor(() =>
      expect(mocks.iniciarSeguimiento).toHaveBeenCalledWith("partido-1"),
    );
    expect(await screen.findByText("Seguimiento activo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Detener seguimiento" })).toBeTruthy();
    expect(await screen.findByText("Seguimiento iniciado: 22 jugadores y pelota asignada.")).toBeTruthy();
  });

  it("no permite iniciar el seguimiento antes de que el partido esté en juego", async () => {
    mocks.useAuth.mockReturnValue({
      token: "jwt",
      user: { roleNames: ["Administrador deportivo"] },
    });
    mocks.estadoSeguimiento.mockResolvedValue({
      partido_id: "partido-1",
      activo: false,
      ...configuracionCancha,
    });

    render(
      <SeguimientoPartidoSection
        open
        partido={{ ...partido, estado: "PROGRAMADO" as const }}
        deporteId="sport-1"
      />,
    );

    expect(
      await screen.findByRole("button", { name: "Iniciar seguimiento" }),
    ).toHaveProperty("disabled", true);
    expect(mocks.iniciarSeguimiento).not.toHaveBeenCalled();
  });

  it("does not draw a court when the tournament sport has an unsupported template", async () => {
    mocks.findAllDeportes.mockResolvedValue([
      { id: "sport-1", nombre: "Deporte personalizado", plantilla_cancha: "OTRA" },
    ]);

    renderSection();

    expect(
      await screen.findByText(/no tiene una plantilla de cancha válida/i),
    ).toBeTruthy();
    expect(screen.queryByRole("img", { name: /Cancha de/ })).toBeNull();
  });

  it("uses readable player labels instead of UUIDs when names cannot be loaded", async () => {
    mocks.findAllJugadores.mockRejectedValue(new Error("Acceso denegado"));

    renderSection();

    expect(await screen.findAllByText("Once Caldas · jugador 1")).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toContain(
      "No se pudieron consultar los nombres",
    );
    expect(screen.queryByText("player-1")).toBeNull();
  });
});
