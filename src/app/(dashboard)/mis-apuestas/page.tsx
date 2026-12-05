"use client";

import { useCallback, useEffect, useState } from "react";
import { Dices, Plus, RefreshCw } from "lucide-react";
import { ApostarModal } from "@/components/features/apuestas/ApostarModal";
import { MisApuestasTable } from "@/components/features/apuestas/MisApuestasTable";
import { ResumenApuestasCard } from "@/components/features/apuestas/ResumenApuestasCard";
import {
  formatearPesos,
  mensajeDeError,
  nombrePartido,
} from "@/components/features/boletos/boleto-utils";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/context/ToastContext";
import { useDisclosure } from "@/hooks/useDisclosure";
import { useAccess } from "@/lib/access";
import {
  miAficionadoApi,
  type MiApuestaDTO,
  type MiMetodoPagoDTO,
  type PartidoApostableDTO,
  type ResumenApuestasDTO,
} from "@/lib/api/business-aficionados";
import { BusinessApiError } from "@/lib/api/business-torneos";

/** null = el usuario aún no es aficionado (404 de las rutas de la sesión). */
const noEsAficionado = (caught: unknown) => {
  if (caught instanceof BusinessApiError && caught.status === 404) return null;
  throw caught;
};

export default function MisApuestasPage() {
  const { notify } = useToast();
  const access = useAccess();
  const canApostar =
    access.hasPermission("/aficionados/me/apuestas", "POST") &&
    access.hasPermission("/aficionados/me/partidos-apostables", "GET") &&
    access.hasPermission("/aficionados/me/metodos-pago", "GET");
  const canCancelar = access.hasPermission("/aficionados/me/apuestas/{id}", "DELETE");
  const canResumen = access.hasPermission("/aficionados/me/apuestas/resumen", "GET");

  const [apuestas, setApuestas] = useState<MiApuestaDTO[] | null>(null);
  const [partidos, setPartidos] = useState<PartidoApostableDTO[]>([]);
  const [resumen, setResumen] = useState<ResumenApuestasDTO | null>(null);
  const [metodos, setMetodos] = useState<MiMetodoPagoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const nueva = useDisclosure();
  const cancelacion = useDisclosure<MiApuestaDTO>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mias, apostables, misMetodos, totales] = await Promise.all([
        miAficionadoApi.misApuestas().catch(noEsAficionado),
        canApostar ? miAficionadoApi.partidosApostables().catch(() => []) : [],
        canApostar ? miAficionadoApi.misMetodosPago().catch(() => []) : [],
        canResumen ? miAficionadoApi.resumenApuestas().catch(() => null) : null,
      ]);
      setApuestas(mias);
      setPartidos(apostables);
      setMetodos(misMetodos);
      setResumen(mias ? totales : null);
    } catch (caught) {
      setError(mensajeDeError(caught, "No se pudieron cargar tus apuestas."));
    } finally {
      setLoading(false);
    }
  }, [canApostar, canResumen]);

  useEffect(() => {
    void load();
  }, [load]);

  const sinMetodosActivos = !metodos.some(
    (metodo) => metodo.estado === "ACTIVO" && metodo.metodo_pago_activo !== false,
  );

  return (
    <>
      <PageHeader
        title="Mis apuestas"
        description="Apuesta al resultado de los partidos abiertos a apuestas con tus métodos de pago. Las apuestas se liquidan solas al finalizar el partido."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className="size-4" />}
              onClick={() => void load()}
              disabled={loading}
            >
              Actualizar
            </Button>
            {canApostar && apuestas && !sinMetodosActivos && !error && !loading && (
              <Button leftIcon={<Plus className="size-4" />} onClick={() => nueva.open()}>
                Nueva apuesta
              </Button>
            )}
          </>
        }
      />
      {canApostar && apuestas && sinMetodosActivos && !loading && !error && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-co-yellow/50 bg-co-yellow/10 px-4 py-3 text-sm"
        >
          <span>Para apostar necesitas un método de pago activo.</span>
          <LinkButton href="/mis-metodos-pago" size="sm">
            Ir a Mis métodos de pago
          </LinkButton>
        </div>
      )}
      {resumen && !loading && !error && <ResumenApuestasCard resumen={resumen} />}
      <Card className="overflow-hidden">
        {loading ? (
          <p role="status" className="p-5 text-sm text-zinc-500">
            Cargando apuestas…
          </p>
        ) : error ? (
          <p role="alert" className="p-5 text-sm text-co-red">
            {error}
          </p>
        ) : apuestas ? (
          <MisApuestasTable
            apuestas={apuestas}
            onCancelar={canCancelar ? (apuesta) => cancelacion.open(apuesta) : undefined}
          />
        ) : (
          <EmptyState
            icon={<Dices />}
            title="Primero debes hacerte aficionado"
            description="Completa tu registro en Mis equipos para poder apostar."
            action={<LinkButton href="/mis-equipos">Ir a Mis equipos</LinkButton>}
          />
        )}
      </Card>
      {canApostar && (
        <ApostarModal
          open={nueva.isOpen}
          onClose={nueva.close}
          partidos={partidos}
          metodos={metodos}
          onApostar={async (input) => {
            await miAficionadoApi.apostar(input);
            notify("Apuesta registrada. Te enviamos la confirmación por correo.");
            await load();
          }}
        />
      )}
      {canCancelar && (
        <ConfirmDialog
          open={cancelacion.isOpen}
          onClose={cancelacion.close}
          tone="danger"
          title="Cancelar apuesta"
          confirmLabel="Cancelar apuesta"
          message={
            cancelacion.payload && (
              <>
                Tu apuesta de <strong>{formatearPesos(cancelacion.payload.monto)}</strong> a{" "}
                <strong>{nombrePartido(cancelacion.payload.partido)}</strong> quedará anulada y se te
                devolverá el valor apostado. Esta acción no se puede deshacer y solo es posible
                mientras el partido no haya iniciado.
              </>
            )
          }
          onConfirm={async () => {
            const apuesta = cancelacion.payload;
            if (!apuesta) return;
            try {
              await miAficionadoApi.cancelarApuesta(apuesta.id);
              notify("Apuesta cancelada. Se registró la devolución del valor apostado.");
            } catch (caught) {
              notify(mensajeDeError(caught, "No se pudo cancelar la apuesta."), "error");
            }
            await load();
          }}
        />
      )}
    </>
  );
}
