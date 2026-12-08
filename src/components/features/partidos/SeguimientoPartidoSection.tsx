"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, CircleStop, Play, Radio } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  businessPosicionesEspacialesApi,
  type ConfiguracionSeguimientoDTO,
  type PosicionEspacialDTO,
} from "@/lib/api/business-posiciones-espaciales";
import {
  businessDeportesApi,
  esPlantillaCancha,
} from "@/lib/api/business-deportes";
import {
  businessEquipoJugadorApi,
  type EquipoJugadorDTO,
} from "@/lib/api/business-equipo-jugador";
import {
  businessJugadoresApi,
  type JugadorDTO,
} from "@/lib/api/business-jugadores";
import { usersApi } from "@/lib/api/users";
import type { UserResponseDTO } from "@/lib/api/types";
import { createPosicionesSocket } from "@/lib/realtime/posiciones-socket";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CanchaSeguimiento, type JugadorEnCancha } from "./CanchaSeguimiento";
import type { PartidoDTO } from "@/lib/api/business-partidos";

type PartidoSeguimientoDTO = Pick<
  PartidoDTO,
  | "id"
  | "estado"
  | "equipo_local_id"
  | "equipo_visitante_id"
  | "equipo_local_nombre"
  | "equipo_visitante_nombre"
  | "pelota"
>;

interface SeguimientoPartidoSectionProps {
  open: boolean;
  partido: PartidoSeguimientoDTO;
  deporteId: string | null;
}

function isAdministradorDeportivo(roleNames: string[]) {
  return roleNames.some((role) =>
    role
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .includes("administrador deportivo"),
  );
}

function claveSujeto(posicion: PosicionEspacialDTO) {
  if (posicion.jugador_id) return `jugador:${posicion.jugador_id}`;
  if (posicion.pelota_id) return `pelota:${posicion.pelota_id}`;
  return `registro:${posicion.id}`;
}

function mergeUltimasPosiciones(
  current: PosicionEspacialDTO[],
  incoming: PosicionEspacialDTO[],
) {
  const bySubject = new Map(current.map((posicion) => [claveSujeto(posicion), posicion]));
  for (const posicion of [...incoming].sort(
    (left, right) => left.tiempo_segundos - right.tiempo_segundos,
  )) {
    const key = claveSujeto(posicion);
    const previous = bySubject.get(key);
    if (!previous || posicion.tiempo_segundos >= previous.tiempo_segundos) {
      bySubject.set(key, posicion);
    }
  }
  return [...bySubject.values()];
}

function replaceLatestPosition(
  current: PosicionEspacialDTO[],
  incoming: PosicionEspacialDTO,
) {
  const bySubject = new Map(current.map((posicion) => [claveSujeto(posicion), posicion]));
  bySubject.set(claveSujeto(incoming), incoming);
  return [...bySubject.values()];
}

function mergeRecentPositions(
  current: PosicionEspacialDTO[],
  incoming: PosicionEspacialDTO[],
) {
  const byId = new Map(current.map((posicion) => [posicion.id, posicion]));
  for (const posicion of incoming) byId.set(posicion.id, posicion);
  return [...byId.values()]
    .sort((left, right) => left.tiempo_segundos - right.tiempo_segundos)
    .slice(-20);
}

export function SeguimientoPartidoSection({
  open,
  partido,
  deporteId,
}: SeguimientoPartidoSectionProps) {
  const {
    id: partidoId,
    estado: estadoPartido,
    equipo_local_id: equipoLocalId,
    equipo_visitante_id: equipoVisitanteId,
    equipo_local_nombre: equipoLocalNombre,
    equipo_visitante_nombre: equipoVisitanteNombre,
    pelota,
  } = partido;
  const { token, user } = useAuth();
  const canControl = isAdministradorDeportivo(user?.roleNames ?? []);
  const [active, setActive] = useState<boolean | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [latestPositions, setLatestPositions] = useState<PosicionEspacialDTO[]>([]);
  const [recentPositions, setRecentPositions] = useState<PosicionEspacialDTO[]>([]);
  const [roster, setRoster] = useState<EquipoJugadorDTO[]>([]);
  const [jugadoresCatalogo, setJugadoresCatalogo] = useState<JugadorDTO[]>([]);
  const [usuarios, setUsuarios] = useState<UserResponseDTO[]>([]);
  const [plantillaDeporte, setPlantillaDeporte] = useState<string | null>(null);
  const [cargandoPlantilla, setCargandoPlantilla] = useState(false);
  const [errorPlantilla, setErrorPlantilla] = useState("");
  const [configuracionCancha, setConfiguracionCancha] =
    useState<ConfiguracionSeguimientoDTO | null>(null);
  const [statusError, setStatusError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [rosterError, setRosterError] = useState("");
  const [nombresError, setNombresError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [socketError, setSocketError] = useState("");
  const [connection, setConnection] = useState<"connecting" | "connected" | "disconnected">(
    "disconnected",
  );
  const joinedRef = useRef(false);
  const jugadoresPorId = useMemo(
    () => new Map(jugadoresCatalogo.map((jugador) => [jugador.id, jugador])),
    [jugadoresCatalogo],
  );
  const usuariosPorId = useMemo(
    () => new Map(usuarios.map((usuario) => [usuario.id, usuario])),
    [usuarios],
  );

  useEffect(() => {
    if (!open || !token) return;
    let current = true;
    setPlantillaDeporte(null);
    setErrorPlantilla("");
    setCargandoPlantilla(true);

    if (!deporteId) {
      setErrorPlantilla("No se pudo determinar el deporte asociado al torneo de este partido.");
      setCargandoPlantilla(false);
      return () => {
        current = false;
      };
    }

    void businessDeportesApi
      .findAll()
      .then((deportes) => {
        if (!current) return;
        const deporte = deportes.find((item) => item.id === deporteId);
        if (!deporte) {
          setErrorPlantilla("No se encontró el deporte asociado al torneo de este partido.");
          return;
        }
        setPlantillaDeporte(deporte.plantilla_cancha ?? null);
      })
      .catch((error: unknown) => {
        if (current) {
          setErrorPlantilla(
            error instanceof Error
              ? `No se pudo cargar la plantilla del deporte: ${error.message}`
              : "No se pudo cargar la plantilla del deporte asociado al torneo.",
          );
        }
      })
      .finally(() => {
        if (current) setCargandoPlantilla(false);
      });

    return () => {
      current = false;
    };
  }, [open, token, deporteId]);

  useEffect(() => {
    if (!open || !token) return;
    let current = true;
    setActive(null);
    setLoadingStatus(true);
    setStatusError("");
    setHistoryError("");
    setRosterError("");
    setNombresError("");
    setActionError("");
    setSocketError("");
    setLatestPositions([]);
    setRecentPositions([]);
    setRoster([]);
    setJugadoresCatalogo([]);
    setUsuarios([]);
    setConfiguracionCancha(null);

    void businessPosicionesEspacialesApi
      .estadoSeguimiento(partidoId)
      .then((result) => {
        if (current) {
          setActive(result.activo);
          setConfiguracionCancha(result);
        }
      })
      .catch((error: unknown) => {
        if (current) {
          setStatusError(
            error instanceof Error ? error.message : "No se pudo consultar el estado del seguimiento.",
          );
        }
      })
      .finally(() => {
        if (current) setLoadingStatus(false);
      });

    void businessPosicionesEspacialesApi
      .findByPartido(partidoId)
      .then((result) => {
        if (current) {
          setLatestPositions((existing) => mergeUltimasPosiciones(existing, result));
          setRecentPositions((existing) => mergeRecentPositions(existing, result));
        }
      })
      .catch((error: unknown) => {
        if (current) {
          setHistoryError(
            error instanceof Error ? error.message : "No se pudo cargar el historial de posiciones.",
          );
        }
      });

    setLoadingRoster(true);
    void Promise.all([
      businessEquipoJugadorApi.findByEquipo(equipoLocalId),
      businessEquipoJugadorApi.findByEquipo(equipoVisitanteId),
    ])
      .then(([locales, visitantes]) => {
        if (current) setRoster([...locales, ...visitantes]);
      })
      .catch((error: unknown) => {
        if (current) {
          setRosterError(
            error instanceof Error ? error.message : "No se pudo cargar la plantilla de los equipos.",
          );
        }
      })
      .finally(() => {
        if (current) setLoadingRoster(false);
      });

    void Promise.all([
      businessJugadoresApi.findAll(),
      usersApi.findAll(),
    ])
      .then(([jugadores, users]) => {
        if (!current) return;
        setJugadoresCatalogo(jugadores);
        setUsuarios(users);
      })
      .catch((error: unknown) => {
        if (current) {
          setNombresError(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar los nombres de los jugadores.",
          );
        }
      });

    return () => {
      current = false;
    };
  }, [open, partidoId, equipoLocalId, equipoVisitanteId, token]);

  useEffect(() => {
    if (!open || !token || active !== true) {
      setConnection("disconnected");
      return;
    }

    const socket = createPosicionesSocket(token);
    joinedRef.current = false;
    setConnection("connecting");

    socket.on("connect", () => {
      setConnection("connected");
      setSocketError("");
      joinedRef.current = true;
      socket
        .timeout(10_000)
        .emit("partido:unirse", { partido_id: partidoId }, (error, response) => {
          if (error) {
            setSocketError("No se recibió confirmación al unirse al seguimiento del partido.");
          } else if (response.ok) {
            setLatestPositions((current) => mergeUltimasPosiciones(current, response.data));
            setRecentPositions((current) => mergeRecentPositions(current, response.data));
          } else {
            setSocketError(response.message ?? "No se pudo unir al seguimiento del partido.");
          }
        });
    });
    socket.on("disconnect", () => {
      joinedRef.current = false;
      setConnection("disconnected");
    });
    socket.on("connect_error", (error) => {
      setConnection("disconnected");
      setSocketError(error.message || "No se pudo conectar al seguimiento en vivo.");
    });
    socket.on("posicion:actualizada", (position) => {
      if (position.partido_id !== partidoId) return;
      setLatestPositions((current) => replaceLatestPosition(current, position));
      setRecentPositions((current) => mergeRecentPositions(current, [position]));
    });

    return () => {
      if (socket.connected && joinedRef.current) {
        socket.emit("partido:salir", { partido_id: partidoId });
      }
      joinedRef.current = false;
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [active, open, partidoId, token]);

  const changeTracking = async (start: boolean) => {
    setLoadingAction(true);
    setActionError("");
    setActionNotice("");
    try {
      if (start) {
        const result = await businessPosicionesEspacialesApi.iniciarSeguimiento(partidoId);
        setActive(result.estado === "activo");
        setConfiguracionCancha(result);
        setActionNotice(
          `Seguimiento iniciado: ${result.jugadores} jugadores${
            result.pelota ? " y pelota asignada." : "; sin pelota asignada."
          }`,
        );
      } else {
        await businessPosicionesEspacialesApi.detenerSeguimiento(partidoId);
        setActive(false);
        setActionNotice("Seguimiento detenido.");
      }
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : `No se pudo ${start ? "iniciar" : "detener"} el seguimiento.`,
      );
    } finally {
      setLoadingAction(false);
    }
  };

  const jugadoresEnCancha = (() => {
    const disponibles = new Map<string, "local" | "visitante">();
    for (const [equipoId, lado] of [
      [equipoLocalId, "local"],
      [equipoVisitanteId, "visitante"],
    ] as const) {
      roster
        .filter((miembro) => miembro.equipo_id === equipoId && miembro.activo)
        .sort((left, right) => left.jugador_id.localeCompare(right.jugador_id))
        .forEach((miembro) => {
          if (!disponibles.has(miembro.jugador_id)) {
            disponibles.set(miembro.jugador_id, lado);
          }
        });
    }

    const numeracion = { local: 0, visitante: 0 };
    const posicionesPorJugador = new Map<string, PosicionEspacialDTO>();
    let posicionPelota: PosicionEspacialDTO | undefined;
    for (const posicion of latestPositions) {
      if (posicion.partido_id !== partidoId) continue;
      if (posicion.jugador_id && disponibles.has(posicion.jugador_id)) {
        posicionesPorJugador.set(posicion.jugador_id, posicion);
      } else if (pelota?.id && posicion.pelota_id === pelota.id) {
        posicionPelota = posicion;
      }
    }

    const jugadores: JugadorEnCancha[] = [...disponibles].map(([jugadorId, equipo]) => {
      const numero = ++numeracion[equipo];
      const jugador = jugadoresPorId.get(jugadorId);
      const nombre = jugador
        ? usuariosPorId.get(jugador.user_id)?.name?.trim()
        : undefined;
      const nombreEquipo =
        equipo === "local" ? equipoLocalNombre ?? "Local" : equipoVisitanteNombre ?? "Visitante";
      return {
        jugadorId,
        nombre: nombre || `${nombreEquipo} · jugador ${numero}`,
        equipo,
        numero,
        posicion: posicionesPorJugador.get(jugadorId),
      };
    });
    const jugadoresPosicionados = jugadores.filter(({ posicion }) => posicion).length;
    const idsJugadores = new Set(disponibles.keys());
    const nombresPorJugador = new Map(
      jugadores.map(({ jugadorId, nombre }) => [jugadorId, nombre]),
    );
    const historial = recentPositions
      .filter(
        (posicion) =>
          posicion.partido_id === partidoId &&
          (Boolean(posicion.jugador_id && idsJugadores.has(posicion.jugador_id)) ||
            Boolean(pelota?.id && posicion.pelota_id === pelota.id)),
      )
      .reverse();

    return {
      jugadores,
      jugadoresPosicionados,
      posicionPelota,
      historial,
      nombresPorJugador,
    };
  })();

  return (
    <section
      aria-labelledby="seguimiento-title"
      className="mt-5 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="seguimiento-title" className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="size-4 text-co-blue" />
            Seguimiento deportivo
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Consulta las posiciones guardadas y las actualizaciones en vivo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {loadingStatus ? (
            <Badge>Consultando estado…</Badge>
          ) : active === null ? (
            <Badge tone="neutral">Estado no disponible</Badge>
          ) : (
            <Badge tone={active ? "success" : "neutral"}>
              {active ? "Seguimiento activo" : "Seguimiento detenido"}
            </Badge>
          )}
          <Badge tone={connection === "connected" ? "success" : "neutral"}>
            <Radio className="size-3" />
            {connection === "connected"
              ? "En vivo"
              : connection === "connecting"
                ? "Conectando"
                : "Sin conexión"}
          </Badge>
        </div>
      </div>

      {canControl && (
        <div className="mt-3 flex flex-wrap gap-2">
          {active !== true ? (
            <Button
              leftIcon={<Play className="size-4" />}
              loading={loadingAction}
              disabled={
                estadoPartido !== "EN_JUEGO" ||
                active === null ||
                loadingStatus ||
                cargandoPlantilla ||
                !esPlantillaCancha(plantillaDeporte)
              }
              onClick={() => void changeTracking(true)}
            >
              Iniciar seguimiento
            </Button>
          ) : (
            <Button
              variant="danger"
              leftIcon={<CircleStop className="size-4" />}
              loading={loadingAction}
              onClick={() => void changeTracking(false)}
            >
              Detener seguimiento
            </Button>
          )}
          {estadoPartido !== "EN_JUEGO" && active !== true && (
            <p className="self-center text-xs text-zinc-500">
              Solo se puede iniciar cuando el partido está en juego.
            </p>
          )}
        </div>
      )}

      {statusError && <p role="alert" className="mt-3 text-sm text-co-red">{statusError}</p>}
      {actionError && <p role="alert" className="mt-3 text-sm text-co-red">{actionError}</p>}
      {actionNotice && <p role="status" className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{actionNotice}</p>}
      {socketError && <p role="alert" className="mt-3 text-sm text-co-red">{socketError}</p>}

      <div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Pizarra espacial
          </h4>
          <span className="text-xs text-zinc-500">
            {jugadoresEnCancha.jugadoresPosicionados} de {jugadoresEnCancha.jugadores.length} jugadores ubicados
            {pelota?.id ? ` · ${jugadoresEnCancha.posicionPelota ? "pelota ubicada" : "esperando pelota"}` : " · sin pelota asignada"}
          </span>
        </div>
        {loadingRoster && <p className="mb-2 text-xs text-zinc-500">Cargando jugadores del partido…</p>}
        {rosterError && <p role="alert" className="mb-2 text-sm text-co-red">{rosterError}</p>}
        {nombresError && (
          <p role="alert" className="mb-2 text-sm text-co-red">
            No se pudieron consultar los nombres de los jugadores: {nombresError}
          </p>
        )}
        <CanchaSeguimiento
          equipoLocal={equipoLocalNombre ?? "Equipo local"}
          equipoVisitante={equipoVisitanteNombre ?? "Equipo visitante"}
          jugadores={jugadoresEnCancha.jugadores}
          posicionPelota={jugadoresEnCancha.posicionPelota}
          plantillaDeporte={plantillaDeporte}
          plantillaSeguimiento={configuracionCancha?.plantilla_cancha ?? null}
          dimensiones={configuracionCancha?.dimensiones_cancha ?? null}
          sistemaCoordenadas={configuracionCancha?.sistema_coordenadas ?? null}
          cargandoPlantilla={cargandoPlantilla || loadingStatus}
          errorPlantilla={errorPlantilla}
        />
        {historyError && <p role="alert" className="mt-3 text-sm text-co-red">{historyError}</p>}
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-semibold text-zinc-600 dark:text-zinc-400">
            Historial reciente ({jugadoresEnCancha.historial.length})
          </summary>
          {jugadoresEnCancha.historial.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-500">Aún no hay posiciones para este partido.</p>
          ) : (
            <ul className="mt-2 max-h-52 space-y-2 overflow-y-auto" aria-live="polite">
              {jugadoresEnCancha.historial.map((position) => (
                <li
                  key={position.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-900"
                >
                  <span className="font-medium">
                    {position.pelota_id
                      ? "Pelota"
                      : jugadoresEnCancha.nombresPorJugador.get(position.jugador_id ?? "") ??
                        "Jugador"}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400">
                    x: {position.x} m · y: {position.y} m · {position.tiempo_segundos} s
                  </span>
                </li>
              ))}
            </ul>
          )}
        </details>
      </div>
    </section>
  );
}
