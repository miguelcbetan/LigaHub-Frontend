import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { formatFechaHora } from "@/components/features/partidos/partido-utils";
import { formatearPesos, nombrePartido } from "@/components/features/boletos/boleto-utils";
import type { MiApuestaDTO } from "@/lib/api/business-aficionados";
import {
  ESTADO_APUESTA_LABEL,
  ESTADO_APUESTA_TONE,
  MOTIVO_ANULACION_LABEL,
  PRONOSTICO_LABEL,
  etiquetaLiquidacion,
} from "./apuesta-utils";

interface MisApuestasTableProps {
  apuestas: MiApuestaDTO[];
  /** HU-GC-11: cancela una apuesta pendiente de un partido que no ha iniciado. */
  onCancelar?: (apuesta: MiApuestaDTO) => void;
}

export function MisApuestasTable({ apuestas, onCancelar }: MisApuestasTableProps) {
  const columns: Column<MiApuestaDTO>[] = [
    {
      key: "partido",
      header: "Partido",
      cell: (item) => (
        <div>
          <p className="font-medium">{nombrePartido(item.partido)}</p>
          <p className="text-xs text-zinc-500">{formatFechaHora(item.partido.fecha_hora)}</p>
        </div>
      ),
    },
    { key: "pronostico", header: "Pronóstico", cell: (item) => PRONOSTICO_LABEL[item.pronostico] },
    {
      key: "monto",
      header: "Monto y cuota",
      cell: (item) => (
        <div>
          <p>{`${formatearPesos(item.monto)} × ${item.cuota.toFixed(2)}`}</p>
          <p className="text-xs text-zinc-500">
            Ganancia potencial {formatearPesos(item.ganancia_potencial)}
          </p>
        </div>
      ),
    },
    {
      key: "metodo",
      header: "Método de pago",
      hideOnMobile: true,
      cell: (item) =>
        [item.metodo_pago_nombre ?? "Método", item.metodo_pago_referencia]
          .filter(Boolean)
          .join(" · "),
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
          <span className="text-xs text-zinc-500">Se liquida al finalizar el partido</span>
        ) : (
          <div>
            <p className="font-medium">
              {etiquetaLiquidacion(item.estado)} {formatearPesos(item.valor_liquidado)}
            </p>
            {item.motivo_anulacion && (
              <p className="text-xs text-zinc-500">{MOTIVO_ANULACION_LABEL[item.motivo_anulacion]}</p>
            )}
          </div>
        ),
    },
  ];

  if (onCancelar) {
    columns.push({
      key: "acciones",
      header: <span className="sr-only">Acciones</span>,
      className: "text-right",
      cell: (item) =>
        item.cancelable ? (
          <Button size="sm" variant="ghost" onClick={() => onCancelar(item)}>
            Cancelar apuesta
          </Button>
        ) : null,
    });
  }

  return (
    <DataTable
      columns={columns}
      data={apuestas}
      rowKey={(item) => item.id}
      emptyTitle="Aún no tienes apuestas"
      emptyDescription="Apuesta al resultado de un partido abierto a apuestas."
    />
  );
}
