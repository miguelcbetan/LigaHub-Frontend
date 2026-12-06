"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, TriangleAlert } from "lucide-react";
import {
  businessEscenariosTorneoApi,
  type EscenarioTorneoDTO,
  type EscenarioTorneoInput,
  type EstadoAsignacionEscenario,
} from "@/lib/api/business-escenarios-torneo";
import type { EscenarioDTO } from "@/lib/api/business-escenarios";
import type { TorneoDTO } from "@/lib/api/business-torneos";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

interface EscenarioTorneoFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: EscenarioTorneoInput) => void | Promise<void>;
  escenarios: EscenarioDTO[];
  torneos: TorneoDTO[];
  escenarioTorneo?: EscenarioTorneoDTO;
}

const ESTADOS: { value: EstadoAsignacionEscenario; label: string }[] = [
  { value: "ACTIVO", label: "Activo" },
  { value: "INACTIVO", label: "Inactivo" },
];

function todayAsDateInput() {
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60_000,
  );
  return localDate.toISOString().slice(0, 10);
}

export function EscenarioTorneoFormModal({
  open,
  onClose,
  onSubmit,
  escenarios,
  torneos,
  escenarioTorneo,
}: EscenarioTorneoFormModalProps) {
  const [fecha, setFecha] = useState("");
  const [estado, setEstado] = useState<EstadoAsignacionEscenario>("ACTIVO");
  const [escenarioId, setEscenarioId] = useState("");
  const [torneoId, setTorneoId] = useState("");
  const [asignacionesTorneo, setAsignacionesTorneo] = useState<EscenarioTorneoDTO[]>([]);
  const [loadingAsignaciones, setLoadingAsignaciones] = useState(false);
  const [asignacionesError, setAsignacionesError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFecha(escenarioTorneo?.fecha_asignacion ?? todayAsDateInput());
    setEstado(escenarioTorneo?.estado ?? "ACTIVO");
    setEscenarioId(escenarioTorneo?.escenario_id ?? "");
    setTorneoId(escenarioTorneo?.torneo_id ?? "");
    setAsignacionesTorneo([]);
    setLoadingAsignaciones(false);
    setAsignacionesError("");
    setError("");
    setSubmitting(false);
  }, [open, escenarioTorneo]);

  useEffect(() => {
    if (!open || !torneoId) {
      setAsignacionesTorneo([]);
      setLoadingAsignaciones(false);
      setAsignacionesError("");
      return;
    }
    let active = true;
    setAsignacionesTorneo([]);
    setLoadingAsignaciones(true);
    setAsignacionesError("");
    void businessEscenariosTorneoApi
      .findByTorneo(torneoId)
      .then((result) => {
        if (active) setAsignacionesTorneo(result);
      })
      .catch((caught: unknown) => {
        if (active) {
          setAsignacionesError(
            caught instanceof Error
              ? caught.message
              : "No se pudieron consultar las asignaciones del torneo.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingAsignaciones(false);
      });

    return () => {
      active = false;
    };
  }, [open, torneoId]);

  const torneosElegibles = useMemo(
    () =>
      torneos.filter(
        (torneo) =>
          torneo.id === escenarioTorneo?.torneo_id ||
          (torneo.activo && torneo.estado !== "FINALIZADO"),
      ),
    [torneos, escenarioTorneo],
  );
  const escenariosDisponibles = useMemo(
    () =>
      escenarios.filter(
        (escenario) =>
          escenario.id === escenarioTorneo?.escenario_id ||
          !asignacionesTorneo.some(
            (asignacion) =>
              asignacion.id !== escenarioTorneo?.id &&
              asignacion.escenario_id === escenario.id,
          ),
      ),
    [escenarios, asignacionesTorneo, escenarioTorneo],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!fecha) {
      setError("Selecciona la fecha de asignación.");
      return;
    }
    if (loadingAsignaciones || asignacionesError) {
      setError(asignacionesError || "Espera a que se carguen las asignaciones del torneo.");
      return;
    }
    if (!torneosElegibles.some(({ id }) => id === torneoId)) {
      setError("Selecciona un torneo activo que no haya finalizado.");
      return;
    }
    if (!escenariosDisponibles.some(({ id }) => id === escenarioId)) {
      setError("Selecciona un escenario disponible para este torneo.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await onSubmit({
        fecha_asignacion: fecha,
        estado,
        escenario_id: escenarioId,
        torneo_id: torneoId,
      });
      onClose();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo guardar la asignación del escenario.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={escenarioTorneo ? <Pencil /> : <Plus />}
      title={
        escenarioTorneo
          ? "Editar escenario de torneo"
          : "Asignar escenario a torneo"
      }
      description="Asocia un escenario registrado con un torneo activo. No se pueden repetir asociaciones."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="escenario-torneo-form"
            loading={submitting}
          >
            {escenarioTorneo ? "Guardar cambios" : "Asignar escenario"}
          </Button>
        </>
      }
    >
      <form
        id="escenario-torneo-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Fecha de asignación"
            type="date"
            value={fecha}
            onChange={(event) => setFecha(event.target.value)}
            required
            autoFocus
          />
          <Select
            label="Estado"
            value={estado}
            onChange={(event) =>
              setEstado(event.target.value as EstadoAsignacionEscenario)
            }
            options={ESTADOS}
          />
        </div>
        <Select
          label="Torneo"
          placeholder={
            torneosElegibles.length
              ? "Selecciona un torneo"
              : "No hay torneos disponibles"
          }
          value={torneoId}
          onChange={(event) => {
            setTorneoId(event.target.value);
            setEscenarioId("");
            setError("");
          }}
          options={torneosElegibles.map((torneo) => ({
            value: torneo.id,
            label: torneo.nombre,
          }))}
          required
        />
        <Select
          label="Escenario"
          placeholder={
            !torneoId
              ? "Primero selecciona un torneo"
              : loadingAsignaciones
                ? "Consultando disponibilidad…"
                : escenariosDisponibles.length
                  ? "Selecciona un escenario"
                  : "No hay escenarios disponibles para este torneo"
          }
          value={escenarioId}
          onChange={(event) => setEscenarioId(event.target.value)}
          options={escenariosDisponibles.map((escenario) => ({
            value: escenario.id,
            label: `${escenario.nombre} · ${escenario.direccion}`,
          }))}
          disabled={!torneoId || loadingAsignaciones || !!asignacionesError}
          required
        />
        {asignacionesError && (
          <p role="alert" className="text-sm text-co-red">
            No se pudo consultar la disponibilidad: {asignacionesError}
          </p>
        )}
      </form>
    </Modal>
  );
}
