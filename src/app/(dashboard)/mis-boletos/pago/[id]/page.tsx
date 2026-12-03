"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CircleCheck, CircleX, Clock, LoaderCircle, RefreshCw, Ticket } from "lucide-react";
import { PagoResultado } from "@/components/features/boletos/PagoResultado";
import { mensajeDeError } from "@/components/features/boletos/boleto-utils";
import { usePagoEpayco } from "@/components/features/boletos/usePagoEpayco";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";

/**
 * HU-GE-04: página de respuesta de ePayco. El resultado se consulta a
 * Business, que lo registró al recibir la confirmación firmada de ePayco;
 * los parámetros de la URL no se toman como prueba del pago.
 */
export default function PagoBoletoPage() {
  const { id } = useParams<{ id: string }>();
  // ePayco agrega ?ref_payco=... al volver; solo se muestra como referencia.
  const [refPayco, setRefPayco] = useState<string | null>(null);
  useEffect(() => {
    setRefPayco(new URLSearchParams(window.location.search).get("ref_payco"));
  }, []);
  const { pago, error, esperando, agotado, reintentar } = usePagoEpayco(id);

  return (
    <>
      <PageHeader
        title="Pago del boleto"
        description="Resultado del pago con ePayco."
        actions={
          <LinkButton href="/mis-boletos" variant="secondary" leftIcon={<Ticket className="size-4" />}>
            Ir a Mis boletos
          </LinkButton>
        }
      />
      <Card className="p-6">
        {error ? (
          <p role="alert" className="text-sm text-co-red">
            {mensajeDeError(error, "No se pudo consultar el pago.")}
          </p>
        ) : !pago ? (
          <p role="status" className="flex items-center gap-2 text-sm text-zinc-500">
            <LoaderCircle className="size-4 animate-spin" /> Consultando el pago…
          </p>
        ) : pago.estado === "APROBADO" ? (
          <PagoResultado
            icon={<CircleCheck className="size-8 text-emerald-600" />}
            titulo="¡Pago aprobado! Tu boleto fue generado"
            mensaje="ePayco confirmó el pago. Te enviamos la confirmación a tu correo."
            pago={pago}
          />
        ) : pago.estado === "PENDIENTE" ? (
          <PagoResultado
            icon={
              esperando ? (
                <LoaderCircle className="size-8 animate-spin text-co-blue" />
              ) : (
                <Clock className="size-8 text-amber-500" />
              )
            }
            titulo={esperando ? "Esperando la confirmación de ePayco…" : "El pago sigue pendiente"}
            mensaje={
              agotado
                ? "ePayco aún no confirma el pago. Tu boleto queda reservado mientras tanto; vuelve a consultar en unos minutos."
                : "Tu boleto está reservado. Esta página se actualiza sola cuando ePayco confirme el pago."
            }
            pago={pago}
            refPayco={refPayco}
            accion={
              agotado ? (
                <Button
                  variant="secondary"
                  leftIcon={<RefreshCw className="size-4" />}
                  onClick={reintentar}
                >
                  Consultar de nuevo
                </Button>
              ) : undefined
            }
          />
        ) : (
          <PagoResultado
            icon={<CircleX className="size-8 text-co-red" />}
            titulo={
              pago.estado === "EXPIRADO"
                ? "La reserva del boleto venció"
                : "El pago no se completó"
            }
            mensaje={
              pago.estado === "EXPIRADO"
                ? "No recibimos la confirmación del pago a tiempo y el cupo se liberó. Puedes intentar la compra de nuevo."
                : `ePayco no aprobó el pago${pago.respuesta ? `: ${pago.respuesta}` : ""}. No se generó el boleto; puedes intentarlo de nuevo.`
            }
            pago={pago}
            refPayco={refPayco}
          />
        )}
      </Card>
    </>
  );
}
