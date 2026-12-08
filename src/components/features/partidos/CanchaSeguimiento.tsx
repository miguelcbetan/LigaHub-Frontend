"use client";

import { useId } from "react";
import type { PosicionEspacialDTO } from "@/lib/api/business-posiciones-espaciales";
import {
  esPlantillaCancha,
  type PlantillaCancha,
} from "@/lib/api/business-deportes";
import type {
  DimensionesCanchaDTO,
  SistemaCoordenadasDTO,
} from "@/lib/api/business-posiciones-espaciales";

export interface JugadorEnCancha {
  jugadorId: string;
  nombre: string;
  equipo: "local" | "visitante";
  numero: number;
  posicion?: PosicionEspacialDTO;
}

interface CanchaSeguimientoProps {
  equipoLocal: string;
  equipoVisitante: string;
  jugadores: JugadorEnCancha[];
  posicionPelota?: PosicionEspacialDTO;
  plantillaDeporte: string | null;
  plantillaSeguimiento: string | null;
  dimensiones: DimensionesCanchaDTO | null;
  sistemaCoordenadas: SistemaCoordenadasDTO | null;
  cargandoPlantilla?: boolean;
  errorPlantilla?: string;
}

const NOMBRE_PLANTILLA: Record<PlantillaCancha, string> = {
  FUTBOL: "fútbol",
  BALONCESTO: "baloncesto",
  TENIS: "tenis",
};

const DIMENSIONES_ESPERADAS: Record<PlantillaCancha, [number, number]> = {
  FUTBOL: [105, 68],
  BALONCESTO: [28, 15],
  TENIS: [23.77, 10.97],
};

function esParValido(
  lineas: unknown,
  ancho: number,
): lineas is [number, number] {
  return (
    Array.isArray(lineas) &&
    lineas.length === 2 &&
    lineas.every(
      (linea: unknown) =>
        typeof linea === "number" &&
        Number.isFinite(linea) &&
        linea >= 0 &&
        linea <= ancho,
    ) &&
    lineas[0] < lineas[1]
  );
}

function mensajeConfiguracionInvalida({
  plantillaDeporte,
  plantillaSeguimiento,
  dimensiones,
  sistemaCoordenadas,
}: Pick<
  CanchaSeguimientoProps,
  "plantillaDeporte" | "plantillaSeguimiento" | "dimensiones" | "sistemaCoordenadas"
>) {
  if (!esPlantillaCancha(plantillaDeporte)) {
    return "El deporte asociado al torneo no tiene una plantilla de cancha válida. Configura FUTBOL, BALONCESTO o TENIS en Deportes.";
  }
  if (plantillaSeguimiento !== plantillaDeporte) {
    return "La plantilla del deporte no coincide con la configuración del seguimiento. No se puede dibujar la cancha.";
  }
  if (
    !dimensiones ||
    !Number.isFinite(dimensiones.largo_m) ||
    !Number.isFinite(dimensiones.ancho_m) ||
    dimensiones.largo_m <= 0 ||
    dimensiones.ancho_m <= 0
  ) {
    return "No se recibieron dimensiones válidas de la cancha para este seguimiento.";
  }
  const [largoEsperado, anchoEsperado] = DIMENSIONES_ESPERADAS[plantillaDeporte];
  if (
    Math.abs(dimensiones.largo_m - largoEsperado) > 0.01 ||
    Math.abs(dimensiones.ancho_m - anchoEsperado) > 0.01
  ) {
    return `Las dimensiones recibidas no corresponden a la plantilla de ${NOMBRE_PLANTILLA[plantillaDeporte]}. No se puede dibujar la cancha.`;
  }
  if (plantillaDeporte === "TENIS") {
    const anchoIndividuales = dimensiones.ancho_individuales_m;
    const lineasIndividuales = dimensiones.lineas_individuales_y_m;
    const lineasDobles = dimensiones.lineas_dobles_y_m;
    if (
      typeof anchoIndividuales !== "number" ||
      !Number.isFinite(anchoIndividuales) ||
      anchoIndividuales <= 0 ||
      !esParValido(lineasIndividuales, dimensiones.ancho_m) ||
      !esParValido(lineasDobles, dimensiones.ancho_m)
    ) {
      return "La configuración de líneas de la cancha de tenis está incompleta o no es válida.";
    }
    if (
      Math.abs(lineasIndividuales[1] - lineasIndividuales[0] - anchoIndividuales) > 0.01 ||
      Math.abs(lineasDobles[0]) > 0.01 ||
      Math.abs(lineasDobles[1] - dimensiones.ancho_m) > 0.01
    ) {
      return "Las líneas de la cancha de tenis no coinciden con sus dimensiones.";
    }
  }
  if (
    sistemaCoordenadas?.unidad !== "m" ||
    sistemaCoordenadas.origen !== "esquina inferior izquierda" ||
    sistemaCoordenadas.eje_x !== "largo" ||
    sistemaCoordenadas.eje_y !== "ancho"
  ) {
    return "El sistema de coordenadas recibido no es compatible. No se puede dibujar la cancha.";
  }
  return null;
}

function LineasFutbol({ largo, ancho }: { largo: number; ancho: number }) {
  const centroY = ancho / 2;
  const areaAncho = 40.32;
  const areaChicaAncho = 18.32;

  return (
    <>
      <rect x="0" y="0" width={largo} height={ancho} />
      <path d={`M${largo / 2} 0v${ancho}`} />
      <circle cx={largo / 2} cy={centroY} r="9.15" />
      <circle cx={largo / 2} cy={centroY} r="0.22" fill="white" />
      <rect x="0" y={centroY - areaAncho / 2} width="16.5" height={areaAncho} />
      <rect
        x={largo - 16.5}
        y={centroY - areaAncho / 2}
        width="16.5"
        height={areaAncho}
      />
      <rect x="0" y={centroY - areaChicaAncho / 2} width="5.5" height={areaChicaAncho} />
      <rect
        x={largo - 5.5}
        y={centroY - areaChicaAncho / 2}
        width="5.5"
        height={areaChicaAncho}
      />
      <circle cx="11" cy={centroY} r="0.22" fill="white" />
      <circle cx={largo - 11} cy={centroY} r="0.22" fill="white" />
    </>
  );
}

function arcoTriple(
  lado: "local" | "visitante",
  largo: number,
  ancho: number,
) {
  const radio = 6.75;
  const centroX = lado === "local" ? 1.575 : largo - 1.575;
  const centroY = ancho / 2;
  const distanciaLateral = Math.min(0.9, ancho / 2);
  const desplazamientoX = Math.sqrt(
    Math.max(0, radio ** 2 - (centroY - distanciaLateral) ** 2),
  );
  const x = lado === "local" ? centroX + desplazamientoX : centroX - desplazamientoX;
  const barrido = lado === "local" ? 1 : 0;
  return `M${x} ${distanciaLateral} A${radio} ${radio} 0 0 ${barrido} ${x} ${ancho - distanciaLateral}`;
}

function LineasBaloncesto({ largo, ancho }: { largo: number; ancho: number }) {
  const centroY = ancho / 2;
  const anchoArea = Math.min(4.9, ancho);
  const fondoArea = Math.min(5.8, largo / 2);
  const tiroLibre = 1.8;

  return (
    <>
      <rect x="0" y="0" width={largo} height={ancho} />
      <path d={`M${largo / 2} 0v${ancho}`} />
      <circle cx={largo / 2} cy={centroY} r="1.8" />
      {[0, largo].map((x, index) => {
        const xArea = index === 0 ? x : x - fondoArea;
        const xTiro = index === 0 ? fondoArea : largo - fondoArea;
        const xCanasta = index === 0 ? 1.575 : largo - 1.575;
        return (
          <g key={index}>
            <rect
              x={xArea}
              y={centroY - anchoArea / 2}
              width={fondoArea}
              height={anchoArea}
            />
            <circle cx={xTiro} cy={centroY} r={tiroLibre} />
            <circle cx={xCanasta} cy={centroY} r="0.45" fill="white" />
            <path d={arcoTriple(index === 0 ? "local" : "visitante", largo, ancho)} />
          </g>
        );
      })}
    </>
  );
}

function LineasTenis({
  largo,
  ancho,
  dimensiones,
}: {
  largo: number;
  ancho: number;
  dimensiones: DimensionesCanchaDTO;
}) {
  const individuales = dimensiones.lineas_individuales_y_m;
  const dobles = dimensiones.lineas_dobles_y_m;
  if (!individuales || !dobles) return null;
  const centroY = (dobles[0] + dobles[1]) / 2;
  const distanciaServicio = 6.4;
  const xServicioIzquierda = largo / 2 - distanciaServicio;
  const xServicioDerecha = largo / 2 + distanciaServicio;

  return (
    <>
      <rect x="0" y="0" width={largo} height={ancho} />
      <path d={`M0 ${individuales[0]}h${largo}`} />
      <path d={`M0 ${individuales[1]}h${largo}`} />
      <path d={`M${xServicioIzquierda} ${individuales[0]}v${individuales[1] - individuales[0]}`} />
      <path d={`M${xServicioDerecha} ${individuales[0]}v${individuales[1] - individuales[0]}`} />
      <path d={`M${xServicioIzquierda} ${centroY}h${distanciaServicio * 2}`} />
      <path d={`M${largo / 2} ${dobles[0]}v${dobles[1] - dobles[0]}`} strokeDasharray="0.3 0.3" />
    </>
  );
}

function MarcadorJugador({
  jugador,
  ancho,
  radio,
}: {
  jugador: JugadorEnCancha;
  ancho: number;
  radio: number;
}) {
  if (!jugador.posicion) return null;
  const y = ancho - jugador.posicion.y;
  const color = jugador.equipo === "local" ? "#2563eb" : "#dc2626";
  const numero = `${jugador.equipo === "local" ? "L" : "V"}${jugador.numero}`;

  return (
    <g
      data-testid={`marcador-${jugador.jugadorId}`}
      role="img"
      aria-label={`${jugador.nombre}, ${jugador.equipo === "local" ? "local" : "visitante"} ${numero}, x ${jugador.posicion.x}, y ${jugador.posicion.y}`}
      transform={`translate(${jugador.posicion.x} ${y})`}
    >
      <title>
        {`${jugador.nombre} · ${numero} · x ${jugador.posicion.x} m, y ${jugador.posicion.y} m`}
      </title>
      <circle r={radio} fill={color} stroke="white" strokeWidth={radio * 0.22} />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fill="white"
        fontSize={radio * 1.15}
        fontWeight="700"
      >
        {numero}
      </text>
    </g>
  );
}

function MarcadorPelota({
  posicion,
  ancho,
  radio,
}: {
  posicion?: PosicionEspacialDTO;
  ancho: number;
  radio: number;
}) {
  if (!posicion) return null;
  const y = ancho - posicion.y;

  return (
    <g
      data-testid="marcador-pelota"
      role="img"
      aria-label={`Pelota, x ${posicion.x}, y ${posicion.y}`}
      transform={`translate(${posicion.x} ${y})`}
    >
      <title>{`Pelota · x ${posicion.x} m, y ${posicion.y} m`}</title>
      <circle r={radio} fill="#facc15" stroke="#18181b" strokeWidth={radio * 0.3} />
      <path d={`M${-radio * 0.4} ${-radio * 0.28} 0 ${-radio * 0.5} ${radio * 0.4} ${-radio * 0.28} ${radio * 0.25} ${radio * 0.25} ${-radio * 0.25} ${radio * 0.25}Z`} fill="#18181b" />
    </g>
  );
}

export function CanchaSeguimiento({
  equipoLocal,
  equipoVisitante,
  jugadores,
  posicionPelota,
  plantillaDeporte,
  plantillaSeguimiento,
  dimensiones,
  sistemaCoordenadas,
  cargandoPlantilla = false,
  errorPlantilla,
}: CanchaSeguimientoProps) {
  const idFranjas = `cancha-franjas-${useId().replace(/:/g, "")}`;
  if (cargandoPlantilla) {
    return <p className="py-8 text-center text-sm text-zinc-500">Cargando plantilla de cancha del deporte…</p>;
  }
  if (errorPlantilla) {
    return <p role="alert" className="py-8 text-center text-sm text-co-red">{errorPlantilla}</p>;
  }

  const mensaje = mensajeConfiguracionInvalida({
    plantillaDeporte,
    plantillaSeguimiento,
    dimensiones,
    sistemaCoordenadas,
  });
  if (mensaje || !dimensiones || !esPlantillaCancha(plantillaDeporte)) {
    return <p role="status" className="py-8 text-center text-sm text-zinc-500">{mensaje}</p>;
  }

  const plantilla = plantillaDeporte;
  const { largo_m: largo, ancho_m: ancho } = dimensiones;
  const jugadoresConPosicion = jugadores.filter((jugador) => jugador.posicion);
  const radioJugador = Math.min(largo, ancho) * 0.024;
  const nombreCancha = NOMBRE_PLANTILLA[plantilla];
  const escala = `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(largo)} × ${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(ancho)} m`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${largo} ${ancho}`}
        className="block w-full overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700"
        role="img"
        aria-label={`Cancha de ${nombreCancha}: ${equipoLocal} contra ${equipoVisitante}`}
      >
        <defs>
          <pattern id={idFranjas} width={largo / 7} height={ancho} patternUnits="userSpaceOnUse">
            <rect width={largo / 14} height={ancho} fill="#237a45" />
            <rect x={largo / 14} width={largo / 14} height={ancho} fill="#2b854d" />
          </pattern>
        </defs>
        {plantilla === "FUTBOL" && (
          <rect width={largo} height={ancho} fill={`url(#${idFranjas})`} />
        )}
        {plantilla === "BALONCESTO" && <rect width={largo} height={ancho} fill="#b8793e" />}
        {plantilla === "TENIS" && <rect width={largo} height={ancho} fill="#237a45" />}
        <g
          fill="none"
          stroke="white"
          strokeOpacity="0.9"
          strokeWidth={Math.min(largo, ancho) * 0.006}
          strokeLinejoin="round"
        >
          <g transform={`translate(0 ${ancho}) scale(1 -1)`}>
            {plantilla === "FUTBOL" && <LineasFutbol largo={largo} ancho={ancho} />}
            {plantilla === "BALONCESTO" && <LineasBaloncesto largo={largo} ancho={ancho} />}
            {plantilla === "TENIS" && (
              <LineasTenis largo={largo} ancho={ancho} dimensiones={dimensiones} />
            )}
          </g>
        </g>
        {jugadoresConPosicion.map((jugador) => (
          <MarcadorJugador
            key={jugador.jugadorId}
            jugador={jugador}
            ancho={ancho}
            radio={radioJugador}
          />
        ))}
        <MarcadorPelota
          posicion={posicionPelota}
          ancho={ancho}
          radio={radioJugador * 0.68}
        />
      </svg>

      {jugadoresConPosicion.length === 0 && !posicionPelota && (
        <p className="mt-2 text-center text-xs text-zinc-500">
          Esperando coordenadas del simulador para ubicar jugadores y pelota.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-blue-600 ring-2 ring-white" />
          {equipoLocal}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-red-600 ring-2 ring-white" />
          {equipoVisitante}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full border border-zinc-900 bg-yellow-400" />
          Pelota
        </span>
        <span className="text-zinc-500">Cancha de {nombreCancha} · Escala: {escala}</span>
      </div>

      <ul className="mt-3 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
        {jugadores.map((jugador) => {
          const label = `${jugador.equipo === "local" ? "L" : "V"}${jugador.numero}`;
          return (
            <li
              key={jugador.jugadorId}
              className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400"
              title={jugador.nombre}
            >
              <span
                className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white ${
                  jugador.equipo === "local" ? "bg-blue-600" : "bg-red-600"
                }`}
              >
                {label}
              </span>
              <span className="truncate">
                {jugador.nombre}
                {!jugador.posicion && <span className="text-zinc-400"> · esperando posición</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
