"use client";

import { CircleDot, Pencil, Trash2 } from "lucide-react";
import type { PartidoDTO } from "@/lib/api/business-partidos";
import type { PelotaDTO } from "@/lib/api/business-pelotas";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { IconButton } from "@/components/ui/IconButton";

interface PelotasTableProps {
  pelotas: PelotaDTO[];
  partidos: PartidoDTO[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (pelota: PelotaDTO) => void;
  onDelete: (pelota: PelotaDTO) => void;
}

const ESTADO_LABEL: Record<PelotaDTO["estado"], string> = {
  NUEVA: "Nueva",
  USADA: "Usada",
  DESGASTADA: "Desgastada",
};

function nombrePartido(id: string | null, partidos: PartidoDTO[]) {
  if (!id) return null;
  const partido = partidos.find((item) => item.id === id);
  if (!partido) return id;
  return `${partido.equipo_local_nombre ?? "Local"} vs ${partido.equipo_visitante_nombre ?? "Visitante"}`;
}

export function PelotasTable({
  pelotas,
  partidos,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: PelotasTableProps) {
  const columns: Column<PelotaDTO>[] = [
    {
      key: "pelota",
      header: "Pelota",
      cell: (pelota) => (
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-co-blue/10 text-co-blue dark:bg-co-yellow/15 dark:text-co-yellow">
            <CircleDot className="size-4" />
          </span>
          <div>
            <div className="font-medium text-zinc-900 dark:text-zinc-100">{pelota.marca}</div>
            <div className="text-xs text-zinc-500">{pelota.modelo}</div>
          </div>
        </div>
      ),
    },
    {
      key: "talla",
      header: "Talla",
      cell: (pelota) => <span className="tabular-nums">{pelota.talla}</span>,
    },
    {
      key: "estado",
      header: "Estado",
      cell: (pelota) => (
        <Badge tone={pelota.estado === "NUEVA" ? "success" : "neutral"}>
          {ESTADO_LABEL[pelota.estado]}
        </Badge>
      ),
    },
    {
      key: "partido",
      header: "Asignación",
      cell: (pelota) => {
        const partido = nombrePartido(pelota.partido_id, partidos);
        return partido ? (
          <span className="text-sm">{partido}</span>
        ) : (
          <span className="text-zinc-400">Sin asignar</span>
        );
      },
    },
    ...(canEdit || canDelete
      ? [
          {
            key: "actions",
            header: <span className="sr-only">Acciones</span>,
            className: "text-right",
            cell: (pelota) => (
              <div className="flex justify-end gap-0.5">
                {canEdit && (
                  <IconButton
                    label="Editar pelota"
                    tone="blue"
                    onClick={() => onEdit(pelota)}
                  >
                    <Pencil />
                  </IconButton>
                )}
                {canDelete && (
                  pelota.partido_id ? (
                    <IconButton
                      label="Desasigna la pelota desde la edición del partido antes de eliminarla"
                      disabled
                      className="cursor-not-allowed opacity-40"
                    >
                      <Trash2 />
                    </IconButton>
                  ) : (
                    <IconButton
                      label="Eliminar pelota"
                      tone="red"
                      onClick={() => onDelete(pelota)}
                    >
                      <Trash2 />
                    </IconButton>
                  )
                )}
              </div>
            ),
          } satisfies Column<PelotaDTO>,
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      data={pelotas}
      rowKey={(pelota) => pelota.id}
      emptyTitle="Aún no hay pelotas registradas"
      emptyDescription="Registra una pelota para poder asignarla a un partido."
    />
  );
}