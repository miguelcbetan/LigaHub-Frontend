import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CanchaSeguimiento, type JugadorEnCancha } from "./CanchaSeguimiento";
import type { PosicionEspacialDTO } from "@/lib/api/business-posiciones-espaciales";

const sistemaCoordenadas = {
  unidad: "m",
  origen: "esquina inferior izquierda",
  eje_x: "largo",
  eje_y: "ancho",
};

function renderCancha(
  plantilla: string,
  dimensiones: {
    largo_m: number;
    ancho_m: number;
    ancho_individuales_m?: number;
    lineas_individuales_y_m?: [number, number];
    lineas_dobles_y_m?: [number, number];
  },
  jugadores: JugadorEnCancha[] = [],
  posicionPelota?: PosicionEspacialDTO,
) {
  return render(
    <CanchaSeguimiento
      equipoLocal="Local"
      equipoVisitante="Visitante"
      jugadores={jugadores}
      posicionPelota={posicionPelota}
      plantillaDeporte={plantilla}
      plantillaSeguimiento={plantilla}
      dimensiones={dimensiones}
      sistemaCoordenadas={sistemaCoordenadas}
    />,
  );
}

describe("CanchaSeguimiento", () => {
  afterEach(cleanup);

  it("dibuja fútbol usando las dimensiones recibidas", () => {
    const { container } = renderCancha("FUTBOL", { largo_m: 105, ancho_m: 68 });
    const cancha = container.querySelector("svg");

    expect(cancha?.getAttribute("viewBox")).toBe("0 0 105 68");
    expect(screen.getByText(/Escala: 105 × 68 m/)).toBeTruthy();
    expect(cancha?.querySelectorAll("circle").length).toBeGreaterThanOrEqual(3);
  });

  it("dibuja baloncesto con su propia escala y demarcaciones", () => {
    renderCancha("BALONCESTO", { largo_m: 28, ancho_m: 15 });

    const cancha = screen.getByRole("img", { name: /Cancha de baloncesto/ });
    expect(cancha.getAttribute("viewBox")).toBe("0 0 28 15");
    expect(cancha.querySelectorAll("path").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/Escala: 28 × 15 m/)).toBeTruthy();
  });

  it("usa las líneas laterales recibidas para la cancha de tenis", () => {
    renderCancha("TENIS", {
      largo_m: 23.77,
      ancho_m: 10.97,
      ancho_individuales_m: 8.23,
      lineas_individuales_y_m: [1.37, 9.6],
      lineas_dobles_y_m: [0, 10.97],
    });

    const cancha = screen.getByRole("img", { name: /Cancha de tenis/ });
    expect(cancha.getAttribute("viewBox")).toBe("0 0 23.77 10.97");
    expect(cancha.querySelector('path[d="M0 1.37h23.77"]')).toBeTruthy();
    expect(cancha.querySelector('path[d="M0 9.6h23.77"]')).toBeTruthy();
    expect(screen.getByText(/Escala: 23,77 × 10,97 m/)).toBeTruthy();
  });

  it("preserves meter coordinates and flips only the vertical SVG axis", () => {
    const position: PosicionEspacialDTO = {
      id: "position-1",
      partido_id: "partido-1",
      x: 5.485,
      y: 1.37,
      tiempo_segundos: 12,
      jugador_id: "player-1",
      pelota_id: null,
    };
    const ball: PosicionEspacialDTO = {
      ...position,
      id: "ball-position",
      x: 18.285,
      y: 9.6,
      jugador_id: null,
      pelota_id: "ball-1",
    };
    renderCancha(
      "TENIS",
      {
        largo_m: 23.77,
        ancho_m: 10.97,
        ancho_individuales_m: 8.23,
        lineas_individuales_y_m: [1.37, 9.6],
        lineas_dobles_y_m: [0, 10.97],
      },
      [{
        jugadorId: "player-1",
        nombre: "Ana García",
        equipo: "local",
        numero: 1,
        posicion: position,
      }],
      ball,
    );

    const jugadorTransform = screen
      .getByTestId("marcador-player-1")
      .getAttribute("transform");
    const [, jugadorX, jugadorY] = jugadorTransform?.match(
      /^translate\(([\d.]+) ([\d.]+)\)$/,
    ) ?? [];
    expect(Number(jugadorX)).toBe(5.485);
    expect(Number(jugadorY)).toBeCloseTo(9.6);
    const pelotaTransform = screen
      .getByTestId("marcador-pelota")
      .getAttribute("transform");
    const [, pelotaX, pelotaY] = pelotaTransform?.match(
      /^translate\(([\d.]+) ([\d.]+)\)$/,
    ) ?? [];
    expect(Number(pelotaX)).toBe(18.285);
    expect(Number(pelotaY)).toBeCloseTo(1.37);
  });

  it("does not render a court for an unsupported or mismatched template", () => {
    const { rerender } = renderCancha("OTRA", { largo_m: 28, ancho_m: 15 });
    expect(screen.queryByRole("img", { name: /Cancha de/ })).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("no tiene una plantilla");

    rerender(
      <CanchaSeguimiento
        equipoLocal="Local"
        equipoVisitante="Visitante"
        jugadores={[]}
        plantillaDeporte="FUTBOL"
        plantillaSeguimiento="TENIS"
        dimensiones={{ largo_m: 23.77, ancho_m: 10.97 }}
        sistemaCoordenadas={sistemaCoordenadas}
      />,
    );
    expect(screen.queryByRole("img", { name: /Cancha de/ })).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("no coincide");
  });
});
