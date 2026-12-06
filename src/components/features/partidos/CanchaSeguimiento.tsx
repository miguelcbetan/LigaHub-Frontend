"use client";

import type { PosicionEspacialDTO } from "@/lib/api/business-posiciones-espaciales";

const ANCHO_CAMPO = 105;
const ALTO_CAMPO = 68;

export interface JugadorEnCancha {
  jugadorId: string;
  equipo: "local" | "visitante";
  numero: number;
  posicion?: PosicionEspacialDTO;
}

interface CanchaSeguimientoProps {
  equipoLocal: string;
  equipoVisitante: string;
  jugadores: JugadorEnCancha[];
  posicionPelota?: PosicionEspacialDTO;
}

const limitar = (valor: number, maximo: number) =>
  Math.min(Math.max(valor, 0), maximo);

function MarcadorJugador({ jugador }: { jugador: JugadorEnCancha }) {
  if (!jugador.posicion) return null;
  const x = limitar(jugador.posicion.x, ANCHO_CAMPO);
  const y = ALTO_CAMPO - limitar(jugador.posicion.y, ALTO_CAMPO);
  const color = jugador.equipo === "local" ? "#2563eb" : "#dc2626";
  const numero = `${jugador.equipo === "local" ? "L" : "V"}${jugador.numero}`;

  return (
    <g
      data-testid={`marcador-${jugador.jugadorId}`}
      role="img"
      aria-label={`${jugador.equipo === "local" ? "Local" : "Visitante"} ${numero}, x ${jugador.posicion.x}, y ${jugador.posicion.y}`}
      transform={`translate(${x} ${y})`}
    >
      <title>
        {`${numero} · jugador ${jugador.jugadorId} · x ${jugador.posicion.x} m, y ${jugador.posicion.y} m`}
      </title>
      <circle r="2.1" fill={color} stroke="white" strokeWidth="0.55" />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fill="white"
        fontSize="2.35"
        fontWeight="700"
      >
        {numero}
      </text>
    </g>
  );
}

function MarcadorPelota({ posicion }: { posicion?: PosicionEspacialDTO }) {
  if (!posicion) return null;
  const x = limitar(posicion.x, ANCHO_CAMPO);
  const y = ALTO_CAMPO - limitar(posicion.y, ALTO_CAMPO);

  return (
    <g
      data-testid="marcador-pelota"
      role="img"
      aria-label={`Pelota, x ${posicion.x}, y ${posicion.y}`}
      transform={`translate(${x} ${y})`}
    >
      <title>{`Pelota · x ${posicion.x} m, y ${posicion.y} m`}</title>
      <circle r="1.75" fill="#facc15" stroke="#18181b" strokeWidth="0.6" />
      <path d="M-0.7 -0.5 0 -0.9 0.7 -0.5 0.45 0.45 -0.45 0.45Z" fill="#18181b" />
    </g>
  );
}

export function CanchaSeguimiento({
  equipoLocal,
  equipoVisitante,
  jugadores,
  posicionPelota,
}: CanchaSeguimientoProps) {
  const jugadoresConPosicion = jugadores.filter((jugador) => jugador.posicion);

  return (
    <div>
      <svg
        viewBox={`0 0 ${ANCHO_CAMPO} ${ALTO_CAMPO}`}
        className="block w-full overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700"
        role="img"
        aria-label={`Cancha de fútbol: ${equipoLocal} contra ${equipoVisitante}`}
      >
        <defs>
          <pattern id="cancha-franjas" width="30" height="68" patternUnits="userSpaceOnUse">
            <rect width="15" height="68" fill="#237a45" />
            <rect x="15" width="15" height="68" fill="#2b854d" />
          </pattern>
        </defs>
        <rect width="105" height="68" fill="url(#cancha-franjas)" />
        <g fill="none" stroke="white" strokeOpacity="0.85" strokeWidth="0.45">
          <rect x="0.5" y="0.5" width="104" height="67" />
          <path d="M52.5 0.5v67" />
          <circle cx="52.5" cy="34" r="9.15" />
          <path d="M0.5 13.84h16v40.32h-16M104.5 13.84h-16v40.32h16" />
          <path d="M0.5 24.84h5.5v18.32H0.5M104.5 24.84H99v18.32h5.5" />
        </g>
        <g fill="white">
          <circle cx="52.5" cy="34" r="0.65" />
          <circle cx="11" cy="34" r="0.55" />
          <circle cx="94" cy="34" r="0.55" />
        </g>
        {jugadoresConPosicion.map((jugador) => (
          <MarcadorJugador key={jugador.jugadorId} jugador={jugador} />
        ))}
        <MarcadorPelota posicion={posicionPelota} />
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
        <span className="text-zinc-500">Escala: 105 × 68 m</span>
      </div>

      <ul className="mt-3 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
        {jugadores.map((jugador) => {
          const label = `${jugador.equipo === "local" ? "L" : "V"}${jugador.numero}`;
          return (
            <li
              key={jugador.jugadorId}
              className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400"
              title={jugador.jugadorId}
            >
              <span
                className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white ${
                  jugador.equipo === "local" ? "bg-blue-600" : "bg-red-600"
                }`}
              >
                {label}
              </span>
              <span className="truncate">
                {jugador.jugadorId}
                {!jugador.posicion && <span className="text-zinc-400"> · esperando posición</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
