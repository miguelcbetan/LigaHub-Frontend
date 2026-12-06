"use client";

import { MapPin, Pencil, Trash2 } from "lucide-react";
import type { EscenarioTorneoDTO } from "@/lib/api/business-escenarios-torneo";
import type { EscenarioDTO } from "@/lib/api/business-escenarios";
import type { TorneoDTO } from "@/lib/api/business-torneos";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { IconButton } from "@/components/ui/IconButton";

interface EscenariosTorneoTableProps {
  escenariosTorneo: EscenarioTorneoDTO[];
  escenarios: EscenarioDTO[];
  torneos: TorneoDTO[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (escenarioTorneo: EscenarioTorneoDTO) => void;
  onDelete: (escenarioTorneo: EscenarioTorneoDTO) => void;
}

const STATE_LABEL: Record<EscenarioTorneoDTO["estado"], string> = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
};

const STATE_TONE: Record<EscenarioTorneoDTO["estado"], "success" | "neutral"> =
  {
    ACTIVO: "success",
    INACTIVO: "neutral",
  };

export function EscenariosTorneoTable({
  escenariosTorneo,
  escenarios,
  torneos,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: EscenariosTorneoTableProps) {
  const escenariosPorId = new Map(escenarios.map((escenario) => [escenario.id, escenario]));
  const torneosPorId = new Map(torneos.map((torneo) => [torneo.id, torneo]));
  const columns: Column<EscenarioTorneoDTO>[] = [
    {
      key: "escenario_id",
      header: "Escenario",
      cell: (escenarioTorneo) => (
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-co-blue/10 text-co-blue dark:bg-co-blue-light/15 dark:text-co-blue-light">
            <MapPin className="size-4" />
          </span>
          <div className="min-w-0">
            <span className="block truncate font-medium text-zinc-900 dark:text-zinc-100">
              {escenariosPorId.get(escenarioTorneo.escenario_id)?.nombre ?? "Escenario no disponible"}
            </span>
            <span className="block truncate text-xs text-zinc-500">
              {escenariosPorId.get(escenarioTorneo.escenario_id)?.direccion ?? escenarioTorneo.escenario_id}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "torneo_id",
      header: "Torneo",
      hideOnMobile: true,
      cell: (escenarioTorneo) => (
        <div>
          <span className="block font-medium text-zinc-900 dark:text-zinc-100">
            {torneosPorId.get(escenarioTorneo.torneo_id)?.nombre ?? "Torneo no disponible"}
          </span>
          <span className="block text-xs text-zinc-500">{escenarioTorneo.torneo_id}</span>
        </div>
      ),
    },
    {
      key: "fecha_asignacion",
      header: "Fecha",
      cell: (escenarioTorneo) => (
        <time dateTime={escenarioTorneo.fecha_asignacion}>
          {escenarioTorneo.fecha_asignacion}
        </time>
      ),
    },
    {
      key: "estado",
      header: "Estado",
      cell: (escenarioTorneo) => (
        <Badge tone={STATE_TONE[escenarioTorneo.estado]}>
          {STATE_LABEL[escenarioTorneo.estado]}
        </Badge>
      ),
    },
    ...(canEdit || canDelete
      ? [
          {
            key: "actions",
            header: <span className="sr-only">Acciones</span>,
            className: "text-right",
            cell: (escenarioTorneo) => (
              <div className="flex justify-end gap-0.5">
                {canEdit && (
                  <IconButton
                    label="Editar escenario de torneo"
                    tone="blue"
                    onClick={() => onEdit(escenarioTorneo)}
                  >
                    <Pencil />
                  </IconButton>
                )}
                {canDelete && (
                  <IconButton
                    label="Eliminar escenario de torneo"
                    tone="red"
                    onClick={() => onDelete(escenarioTorneo)}
                  >
                    <Trash2 />
                  </IconButton>
                )}
              </div>
            ),
          } satisfies Column<EscenarioTorneoDTO>,
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      data={escenariosTorneo}
      rowKey={(escenarioTorneo) => escenarioTorneo.id}
      emptyTitle="Aún no hay escenarios asignados"
      emptyDescription="Asigna un escenario a un torneo para empezar."
    />
  );
}
