"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Dices, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { mensajeDeError } from "@/components/features/boletos/boleto-utils";
import type { Pronostico } from "@/lib/api/business-aficionados";
import {
  businessApuestasApi,
  type ApuestasPartidoDTO,
  type ResultadoLiquidacionDTO,
} from "@/lib/api/business-apuestas";
import type { PartidoDTO } from "@/lib/api/business-partidos";
import {
  CUOTAS_POR_DEFECTO,
  CUOTA_MAXIMA,
  CUOTA_MINIMA,
  PRONOSTICOS,
  PRONOSTICO_LABEL,
  esCuotaValida,
} from "./apuesta-utils";

interface ApuestasPartidoModalProps {
  open: boolean;
  onClose: () => void;
  partido: PartidoDTO | null;
  canConfigurar: boolean;
  canLiquidar: boolean;
  /** Avisa el nuevo estado de las apuestas del partido. */
  onChange: (estado: ApuestasPartidoDTO) => void;
  onNotify: (mensaje: string) => void;
}

type CuotasTexto = Record<Pronostico, string>;

const aTexto = (cuotas: Record<Pronostico, number>): CuotasTexto => ({
  LOCAL: cuotas.LOCAL.toFixed(2),
  EMPATE: cuotas.EMPATE.toFixed(2),
  VISITANTE: cuotas.VISITANTE.toFixed(2),
});

/**
 * HU-GC-11: el administrador abre o cierra las apuestas del partido y fija sus
 * cuotas (las fijas de la liga o las suyas). Con apuestas registradas las
 * cuotas ya no cambian.
 */
export function ApuestasPartidoModal({
  open,
  onClose,
  partido,
  canConfigurar,
  canLiquidar,
  onChange,
  onNotify,
}: ApuestasPartidoModalProps) {
  const [estado, setEstado] = useState<ApuestasPartidoDTO | null>(null);
  const [cuotas, setCuotas] = useState<CuotasTexto>(aTexto(CUOTAS_POR_DEFECTO));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorCuotas, setErrorCuotas] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [liquidacion, setLiquidacion] = useState<ResultadoLiquidacionDTO | null>(null);

  useEffect(() => {
    if (!open || !partido) return;
    let active = true;
    setEstado(null);
    setError("");
    setErrorCuotas("");
    setLiquidacion(null);
    setLoading(true);
    businessApuestasApi
      .estadoPartido(partido.id)
      .then((actual) => {
        if (!active) return;
        setEstado(actual);
        setCuotas(aTexto(actual.cuotas ?? CUOTAS_POR_DEFECTO));
      })
      .catch((caught) => {
        if (active) setError(mensajeDeError(caught, "No se pudo consultar las apuestas del partido."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, partido]);

  const sinIniciar =
    partido?.estado === "PROGRAMADO" && new Date(partido.fecha_hora).getTime() > Date.now();
  const cerrado = partido?.estado === "FINALIZADO" || partido?.estado === "CANCELADO";
  const cuotasBloqueadas = (estado?.total_apuestas ?? 0) > 0;

  const guardar = async (habilitadas: boolean) => {
    if (!partido || submitting) return;
    let input: Parameters<typeof businessApuestasApi.configurarPartido>[1] = { habilitadas };
    if (habilitadas && !cuotasBloqueadas) {
      if (!PRONOSTICOS.every((pronostico) => esCuotaValida(cuotas[pronostico]))) {
        setErrorCuotas(
          `Cada cuota debe estar entre ${CUOTA_MINIMA.toFixed(2)} y ${CUOTA_MAXIMA} con máximo 2 decimales.`,
        );
        return;
      }
      input = {
        habilitadas,
        cuotas: {
          local: Number(cuotas.LOCAL),
          empate: Number(cuotas.EMPATE),
          visitante: Number(cuotas.VISITANTE),
        },
      };
    }
    setErrorCuotas("");
    setError("");
    setSubmitting(true);
    try {
      const actualizado = await businessApuestasApi.configurarPartido(partido.id, input);
      setEstado(actualizado);
      onChange(actualizado);
      onNotify(habilitadas ? "Apuestas habilitadas para el partido." : "Apuestas cerradas para el partido.");
      onClose();
    } catch (caught) {
      setError(mensajeDeError(caught, "No se pudo actualizar las apuestas del partido."));
    } finally {
      setSubmitting(false);
    }
  };

  const liquidar = async () => {
    if (!partido || submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const resultado = await businessApuestasApi.liquidarPartido(partido.id);
      setLiquidacion(resultado);
      onNotify(`Se liquidaron ${resultado.liquidadas} apuestas pendientes.`);
    } catch (caught) {
      setError(mensajeDeError(caught, "No se pudo liquidar las apuestas."));
    } finally {
      setSubmitting(false);
    }
  };

  const habilitadas = estado?.apuestas_habilitadas ?? false;

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={<Dices />}
      title="Apuestas del partido"
      description={
        partido
          ? `${partido.equipo_local_nombre ?? "Local"} vs ${partido.equipo_visitante_nombre ?? "Visitante"}`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
          {canLiquidar && cerrado && estado && (
            <Button onClick={() => void liquidar()} loading={submitting}>
              Reintentar liquidación
            </Button>
          )}
          {canConfigurar && estado && habilitadas && (
            <Button variant="danger" onClick={() => void guardar(false)} loading={submitting}>
              Cerrar apuestas
            </Button>
          )}
          {canConfigurar && estado && sinIniciar && (
            <Button type="submit" form="apuestas-partido-form" loading={submitting}>
              {habilitadas ? "Guardar cuotas" : "Habilitar apuestas"}
            </Button>
          )}
        </>
      }
    >
      <form
        id="apuestas-partido-form"
        className="space-y-4"
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          void guardar(true);
        }}
      >
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-co-red/30 bg-co-red/10 px-3 py-2.5 text-sm text-co-red"
          >
            <TriangleAlert className="size-4 shrink-0" />
            {error}
          </div>
        )}
        {loading || !estado ? (
          !error && <p className="text-sm text-zinc-500">Consultando las apuestas del partido…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={habilitadas ? "success" : "neutral"}>
                {habilitadas ? "Apuestas abiertas" : "Apuestas cerradas"}
              </Badge>
              <span className="text-zinc-500">
                {estado.total_apuestas} {estado.total_apuestas === 1 ? "apuesta registrada" : "apuestas registradas"}
              </span>
            </div>
            <fieldset disabled={!canConfigurar || !sinIniciar || cuotasBloqueadas}>
              <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">Cuotas</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {PRONOSTICOS.map((pronostico) => (
                  <Input
                    key={pronostico}
                    label={PRONOSTICO_LABEL[pronostico]}
                    type="number"
                    min={CUOTA_MINIMA}
                    max={CUOTA_MAXIMA}
                    step="0.01"
                    value={cuotas[pronostico]}
                    onChange={(event) =>
                      setCuotas((actual) => ({ ...actual, [pronostico]: event.target.value }))
                    }
                  />
                ))}
              </div>
              {errorCuotas && <p className="mt-1.5 text-xs text-co-red">{errorCuotas}</p>}
            </fieldset>
            {canConfigurar && sinIniciar && !cuotasBloqueadas && (
              <button
                type="button"
                className="text-xs font-medium text-co-blue hover:underline dark:text-co-yellow"
                onClick={() => setCuotas(aTexto(CUOTAS_POR_DEFECTO))}
              >
                Usar las cuotas fijas de la liga
              </button>
            )}
            <p className="text-xs text-zinc-500">
              {cuotasBloqueadas
                ? "El partido ya tiene apuestas: las cuotas no se pueden cambiar."
                : "Cada apuesta guarda la cuota vigente al registrarse; con la primera apuesta las cuotas quedan fijas."}{" "}
              {!sinIniciar && !cerrado && "El partido ya inició: no se reciben más apuestas."}
              {cerrado && "Las apuestas se liquidaron al cerrar el partido."}
            </p>
            {liquidacion && (
              <p role="status" className="text-sm">
                Liquidadas: {liquidacion.liquidadas} (ganadas {liquidacion.ganadas}, perdidas{" "}
                {liquidacion.perdidas}, anuladas {liquidacion.anuladas}).
              </p>
            )}
          </>
        )}
      </form>
    </Modal>
  );
}
