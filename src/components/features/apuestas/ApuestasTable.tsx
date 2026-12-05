import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { formatFechaHora } from "@/components/features/partidos/partido-utils";
import { formatearPesos } from "@/components/features/boletos/boleto-utils";
import type { ApuestaDTO } from "@/lib/api/business-apuestas";
import {
  ESTADO_APUESTA_LABEL,
  ESTADO_APUESTA_TONE,
  MOTIVO_ANULACION_LABEL,
  PRONOSTICO_LABEL,
  etiquetaLiquidacion,
  gananciaPotencial,
} from "./apuesta-utils";

export interface ApuestaFila extends ApuestaDTO {
  aficionado: string;
  partido: string;
}

/**
 * HU-GC-11: apuestas vistas por el administrador. Son de solo lectura: se
 * liquidan solas al finalizar o cancelarse el partido.
 */
export function ApuestasTable({ apuestas }: { apuestas: ApuestaFila[] }) {
  const columns: Column<ApuestaFila>[] = [
    { key: "aficionado", header: "Aficionado", cell: (item) => item.aficionado },
    { key: "partido", header: "Partido", cell: (item) => item.partido },
    { key: "pronostico", header: "Pronóstico", cell: (item) => PRONOSTICO_LABEL[item.pronostico] },
    {
      key: "monto",
      header: "Monto × cuota",
      cell: (item) => (
        <div>
          <p>{`${formatearPesos(item.monto)} × ${item.cuota.toFixed(2)}`}</p>
          <p className="text-xs text-zinc-500">
            Si gana paga {formatearPesos(gananciaPotencial(item.monto, item.cuota))}
          </p>
        </div>
      ),
    },
    {
      key: "fecha",
      header: "Fecha",
      hideOnMobile: true,
      cell: (item) => formatFechaHora(item.fecha_apuesta),
    },
    {
      key: "estado",
      header: "Estado",
      cell: (item) => (
        <Badge tone={ESTADO_APUESTA_TONE[item.estado]}>{ESTADO_APUESTA_LABEL[item.estado]}</Badge>
      ),
    },
    {
      key: "liquidacion",
      header: "Liquidación",
      cell: (item) =>
        item.valor_liquidado === null ? (
          <span className="text-xs text-zinc-500">Pendiente</span>
        ) : (
          <div>
            <p className="font-medium">
              {etiquetaLiquidacion(item.estado)} {formatearPesos(item.valor_liquidado)}
            </p>
            {item.motivo_anulacion && (
              <p className="text-xs text-zinc-500">
                {item.motivo_anulacion === "CANCELADA_POR_AFICIONADO"
                  ? "Cancelada por el aficionado"
                  : MOTIVO_ANULACION_LABEL[item.motivo_anulacion]}
              </p>
            )}
          </div>
        ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={apuestas}
      rowKey={(item) => item.id}
      emptyTitle="No hay apuestas"
      emptyDescription="Las apuestas de los aficionados aparecerán aquí."
    />
  );
}
