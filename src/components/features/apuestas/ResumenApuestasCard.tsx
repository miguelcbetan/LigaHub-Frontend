import { Trophy } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatearPesos } from "@/components/features/boletos/boleto-utils";
import type { ResumenApuestasDTO } from "@/lib/api/business-aficionados";

/**
 * HU-GC-11: total ganado en apuestas, solo visible para su dueño. La ganancia
 * neta suma, por cada apuesta ganada, lo pagado (monto × cuota) menos lo
 * apostado.
 */
export function ResumenApuestasCard({ resumen }: { resumen: ResumenApuestasDTO }) {
  const datos = [
    { label: "Ganadas", valor: resumen.ganadas },
    { label: "Perdidas", valor: resumen.perdidas },
    { label: "Anuladas", valor: resumen.anuladas },
    { label: "Pendientes", valor: resumen.pendientes },
  ];

  return (
    <Card className="mb-4 overflow-hidden">
      <CardHeader
        icon={<Trophy />}
        title="Tus apuestas"
        description="Solo tú ves este resumen."
      />
      <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-zinc-500">Total ganado (neto)</p>
          <p
            data-testid="ganancia-neta"
            className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100"
          >
            {formatearPesos(resumen.ganancia_neta)}
          </p>
          <p className="text-xs text-zinc-500">
            Pagado {formatearPesos(resumen.total_pagado)} en {resumen.ganadas}{" "}
            {resumen.ganadas === 1 ? "apuesta ganada" : "apuestas ganadas"}
          </p>
        </div>
        <dl className="flex flex-wrap gap-4 text-sm">
          {datos.map(({ label, valor }) => (
            <div key={label}>
              <dt className="text-xs text-zinc-500">{label}</dt>
              <dd className="font-semibold tabular-nums">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
