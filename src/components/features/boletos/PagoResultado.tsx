import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { formatFechaHora } from "@/components/features/partidos/partido-utils";
import type { MiPagoDTO } from "@/lib/api/business-aficionados";
import {
  ESTADO_BOLETA_LABEL,
  ESTADO_BOLETA_TONE,
  ESTADO_PAGO_LABEL,
  formatearPesos,
  nombrePartido,
} from "./boleto-utils";

interface PagoResultadoProps {
  icon: ReactNode;
  titulo: string;
  mensaje: string;
  pago: MiPagoDTO;
  /** ref_payco que ePayco agrega a la URL de respuesta (solo informativo). */
  refPayco?: string | null;
  accion?: ReactNode;
}

/** HU-GE-04: resultado del pago con los datos del boleto. */
export function PagoResultado({
  icon,
  titulo,
  mensaje,
  pago,
  refPayco,
  accion,
}: PagoResultadoProps) {
  const { boleta } = pago;
  const referencia = pago.ref_payco ?? refPayco ?? null;
  const filas: [string, ReactNode][] = [
    ["Partido", nombrePartido(boleta.partido)],
    ["Fecha", formatFechaHora(boleta.partido.fecha_hora)],
    ["Escenario", boleta.escenario_nombre ?? "—"],
    ["Localidad", boleta.localidad_nombre],
    ["Valor", formatearPesos(pago.monto)],
    ["Estado del pago", ESTADO_PAGO_LABEL[pago.estado]],
    [
      "Estado del boleto",
      <Badge key="estado" tone={ESTADO_BOLETA_TONE[boleta.estado]}>
        {ESTADO_BOLETA_LABEL[boleta.estado]}
      </Badge>,
    ],
    ["Código del boleto", <span key="codigo" className="font-mono text-xs break-all">{boleta.id}</span>],
  ];
  if (referencia) filas.push(["Referencia ePayco", referencia]);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{titulo}</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{mensaje}</p>
        </div>
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta}>
            <dt className="text-zinc-500">{etiqueta}</dt>
            <dd className="font-medium text-zinc-900 dark:text-zinc-100">{valor}</dd>
          </div>
        ))}
      </dl>
      {accion}
    </div>
  );
}
