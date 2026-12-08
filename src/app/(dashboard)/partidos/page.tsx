"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Swords } from "lucide-react";
import { ApuestasPartidoModal } from "@/components/features/apuestas/ApuestasPartidoModal";
import { PartidoDetalleModal } from "@/components/features/partidos/PartidoDetalleModal";
import { PartidoFormModal } from "@/components/features/partidos/PartidoFormModal";
import { PartidosTable } from "@/components/features/partidos/PartidosTable";
import {
  CATALOGOS_VACIOS,
  type PartidoCatalogos,
} from "@/components/features/partidos/partido-utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { useToast } from "@/context/ToastContext";
import { useDisclosure } from "@/hooks/useDisclosure";
import { businessEquiposApi } from "@/lib/api/business-equipos";
import { businessEscenariosApi } from "@/lib/api/business-escenarios";
import { businessEscenariosTorneoApi } from "@/lib/api/business-escenarios-torneo";
import { businessFasesApi } from "@/lib/api/business-fases";
import { businessInscripcionesApi } from "@/lib/api/business-inscripciones";
import {
  businessPartidosApi,
  type PartidoDTO,
} from "@/lib/api/business-partidos";
import {
  businessPelotasApi,
  type PelotaDTO,
} from "@/lib/api/business-pelotas";
import { businessTorneosApi } from "@/lib/api/business-torneos";
import { describeError } from "@/lib/api/http";
import { useAccess } from "@/lib/access";
import { cambiarPelotaAsignada } from "@/components/features/partidos/partido-pelota-utils";

/** Un catálogo que falla (p. ej. sin permiso) se deja vacío en vez de romper la página. */
async function orEmpty<T>(promise: Promise<T[]>): Promise<T[]> {
  try {
    return await promise;
  } catch {
    return [];
  }
}

export default function PartidosPage() {
  const access = useAccess();
  const canCreate = access.hasPermission("/partidos", "POST");
  const canEdit = access.hasPermission("/partidos/{id}", "PATCH");
  const canDelete = access.hasPermission("/partidos/{id}", "DELETE");
  const canListPelotas = access.hasPermission("/pelotas", "GET");
  const canUpdatePelotas = access.hasPermission("/pelotas/{id}", "PATCH");
  // HU-GC-11: apertura de apuestas del partido y reintento de liquidación.
  const permisosApuestas = {
    canVer: access.hasPermission("/partidos/{id}/apuestas", "GET"),
    canConfigurar: access.hasPermission("/partidos/{id}/apuestas", "PATCH"),
    canLiquidar: access.hasPermission("/partidos/{id}/apuestas/liquidacion", "POST"),
  };
  // HU-GC-07: goles (anotaciones) del partido.
  const permisosGoles = {
    canCreate: access.hasPermission("/anotaciones", "POST"),
    canEdit: access.hasPermission("/anotaciones/{id}", "PATCH"),
    canDelete: access.hasPermission("/anotaciones/{id}", "DELETE"),
  };
  const [partidos, setPartidos] = useState<PartidoDTO[]>([]);
  const [pelotas, setPelotas] = useState<PelotaDTO[]>([]);
  const [pelotasError, setPelotasError] = useState("");
  const [catalogos, setCatalogos] = useState<PartidoCatalogos>(CATALOGOS_VACIOS);
  const [torneoFiltro, setTorneoFiltro] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const form = useDisclosure<PartidoDTO>();
  const detalle = useDisclosure<PartidoDTO>();
  const confirmDelete = useDisclosure<PartidoDTO>();
  const apuestas = useDisclosure<PartidoDTO>();
  const { notify } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lista, torneos, fases, equipos, inscripciones, escenarios, escenariosTorneo] =
        await Promise.all([
          businessPartidosApi.findAll(),
          orEmpty(businessTorneosApi.findAll()),
          orEmpty(businessFasesApi.findAll()),
          orEmpty(businessEquiposApi.findAll()),
          orEmpty(businessInscripcionesApi.findAll()),
          orEmpty(businessEscenariosApi.findAll()),
          orEmpty(businessEscenariosTorneoApi.findAll()),
        ]);
      const pelotaResult = canListPelotas
        ? await businessPelotasApi
            .findAll()
            .then((items) => ({ items, error: "" }))
            .catch((caught: unknown) => ({
              items: [],
              error: describeError(caught, "No se pudieron consultar las pelotas."),
            }))
        : {
            items: [],
            error: "No tienes permiso para consultar pelotas.",
          };
      setPartidos(lista);
      setPelotas(pelotaResult.items);
      setPelotasError(pelotaResult.error);
      setCatalogos({ torneos, fases, equipos, inscripciones, escenarios, escenariosTorneo });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "No se pudieron cargar los partidos.",
      );
    } finally {
      setLoading(false);
    }
  }, [canListPelotas]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return partidos.filter(
      (partido) =>
        (!torneoFiltro || partido.torneo_id === torneoFiltro) &&
        (!normalized ||
          [
            partido.equipo_local_nombre,
            partido.equipo_visitante_nombre,
            partido.escenario_nombre,
            partido.estado,
          ].some((value) => value?.toLowerCase().includes(normalized))),
    );
  }, [partidos, query, torneoFiltro]);

  const replace = (updated: PartidoDTO) =>
    setPartidos((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
  const titulo = (partido: PartidoDTO) =>
    `${partido.equipo_local_nombre ?? "Local"} vs ${partido.equipo_visitante_nombre ?? "Visitante"}`;

  return (
    <>
      <PageHeader
        eyebrow="Business"
        title="Gestión de partidos"
        description="Registra, consulta, actualiza y elimina los partidos de las fases de cada torneo."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className="size-4" />}
              onClick={() => void load()}
            >
              Actualizar
            </Button>
            {canCreate && (
              <Button leftIcon={<Plus className="size-4" />} onClick={() => form.open()}>
                Registrar partido
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-co-red/30 bg-co-red/10 px-4 py-3 text-sm text-co-red"
        >
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          icon={<Swords />}
          title="Partidos registrados"
          description={
            loading
              ? "Cargando partidos…"
              : `${filtered.length} de ${partidos.length} partidos`
          }
          action={
            <div className="flex flex-wrap items-end gap-2">
              <Select
                aria-label="Filtrar por torneo"
                value={torneoFiltro}
                onChange={(event) => setTorneoFiltro(event.target.value)}
                options={[
                  { value: "", label: "Todos los torneos" },
                  ...catalogos.torneos.map((torneo) => ({
                    value: torneo.id,
                    label: torneo.nombre,
                  })),
                ]}
              />
              <SearchInput value={query} onChange={setQuery} placeholder="Buscar partido" />
            </div>
          }
        />
        <PartidosTable
          partidos={filtered}
          catalogos={catalogos}
          canEdit={canEdit}
          canDelete={canDelete}
          onView={(partido) => detalle.open(partido)}
          onEdit={(partido) => form.open(partido)}
          onDelete={(partido) => confirmDelete.open(partido)}
          onApuestas={permisosApuestas.canVer ? (partido) => apuestas.open(partido) : undefined}
        />
      </Card>

      <PartidoDetalleModal
        open={detalle.isOpen}
        onClose={detalle.close}
        partido={detalle.payload}
        catalogos={catalogos}
        goles={permisosGoles}
        onPartidoChange={replace}
      />

      {permisosApuestas.canVer && (
        <ApuestasPartidoModal
          open={apuestas.isOpen}
          onClose={apuestas.close}
          partido={apuestas.payload ?? null}
          canConfigurar={permisosApuestas.canConfigurar}
          canLiquidar={permisosApuestas.canLiquidar}
          onNotify={(mensaje) => notify(mensaje)}
          onChange={(estado) =>
            setPartidos((current) =>
              current.map((item) =>
                item.id === estado.partido_id
                  ? { ...item, apuestas_habilitadas: estado.apuestas_habilitadas, cuotas: estado.cuotas }
                  : item,
              ),
            )
          }
        />
      )}

      {(canCreate || canEdit) && (
        <PartidoFormModal
          open={form.isOpen}
          onClose={form.close}
          partido={form.payload}
          catalogos={catalogos}
          pelotas={pelotas}
          canAssignPelota={canListPelotas && canUpdatePelotas && !pelotasError}
          pelotasError={pelotasError || undefined}
          onSubmit={async ({ partido: input, pelotaId }) => {
            if (form.payload) {
              const finaliza =
                form.payload.estado === "EN_JUEGO" && input.estado === "FINALIZADO";
              const cancela = input.estado === "CANCELADO";
              const updated = await businessPartidosApi.update(form.payload.id, input);
              let partidoActualizado = updated;
              if ((form.payload.pelota?.id ?? null) !== pelotaId) {
                try {
                  const asignacion = await cambiarPelotaAsignada(
                    updated.id,
                    form.payload.pelota?.id ?? null,
                    pelotaId,
                  );
                  partidoActualizado = {
                    ...updated,
                    pelota: asignacion.asignada
                      ? {
                          id: asignacion.asignada.id,
                          marca: asignacion.asignada.marca,
                          modelo: asignacion.asignada.modelo,
                          talla: asignacion.asignada.talla,
                          estado: asignacion.asignada.estado,
                          partido_id: updated.id,
                        }
                      : null,
                  };
                  setPelotas((current) =>
                    current.map((pelota) => {
                      if (pelota.id === asignacion.desasignada?.id) {
                        return asignacion.desasignada;
                      }
                      if (pelota.id === asignacion.asignada?.id) {
                        return asignacion.asignada;
                      }
                      return pelota;
                    }),
                  );
                } catch (caught) {
                  notify(
                    `El partido se actualizó, pero no se pudo cambiar su pelota: ${describeError(caught, "Error inesperado.")}`,
                    "error",
                  );
                  await load();
                  return;
                }
              }
              replace(partidoActualizado);
              notify(
                finaliza
                  ? `Partido “${titulo(partidoActualizado)}” finalizado. Sus apuestas quedaron liquidadas y se enviará el resumen a quienes tienen boleta o apuesta.`
                  : cancela
                    ? `Partido “${titulo(partidoActualizado)}” cancelado. Sus apuestas pendientes quedaron anuladas.`
                    : `Partido “${titulo(partidoActualizado)}” actualizado.`,
              );
            } else {
              const created = await businessPartidosApi.create(input);
              let partidoCreado = created;
              let mensaje = `Partido “${titulo(created)}” registrado. Se notificará por correo a los aficionados de ambos equipos.`;
              if (pelotaId) {
                try {
                  const asignada = await businessPelotasApi.update(pelotaId, {
                    partido_id: created.id,
                  });
                  partidoCreado = {
                    ...created,
                    pelota: {
                      id: asignada.id,
                      marca: asignada.marca,
                      modelo: asignada.modelo,
                      talla: asignada.talla,
                      estado: asignada.estado,
                      partido_id: created.id,
                    },
                  };
                  setPelotas((current) =>
                    current.map((pelota) => (pelota.id === asignada.id ? asignada : pelota)),
                  );
                  mensaje += ` Pelota “${asignada.marca} ${asignada.modelo}” asignada.`;
                } catch (caught) {
                  mensaje += ` No se pudo asignar la pelota: ${describeError(caught, "Error inesperado.")} Puedes asignarla después desde la edición del partido.`;
                  notify(mensaje, "error");
                  setPartidos((current) => [created, ...current]);
                  return;
                }
              }
              setPartidos((current) => [partidoCreado, ...current]);
              notify(mensaje);
            }
          }}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={confirmDelete.isOpen}
          onClose={confirmDelete.close}
          title="Eliminar partido"
          confirmLabel="Eliminar partido"
          message={
            <>
              ¿Seguro que deseas eliminar el partido{" "}
              <strong>{confirmDelete.payload && titulo(confirmDelete.payload)}</strong>?
              Esta acción no se puede deshacer.
            </>
          }
          onConfirm={async () => {
            const partido = confirmDelete.payload;
            if (!partido) return;
            try {
              await businessPartidosApi.remove(partido.id);
              setPartidos((current) => current.filter((item) => item.id !== partido.id));
              notify(`Partido “${titulo(partido)}” eliminado.`, "error");
            } catch (caught) {
              notify(
                caught instanceof Error ? caught.message : "No se pudo eliminar el partido.",
                "error",
              );
            }
          }}
        />
      )}
    </>
  );
}
