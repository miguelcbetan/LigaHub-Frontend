"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Plus, RefreshCw } from "lucide-react";
import { EscenarioTorneoFormModal } from "@/components/features/escenarios-torneo/EscenarioTorneoFormModal";
import { EscenariosTorneoTable } from "@/components/features/escenarios-torneo/EscenariosTorneoTable";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Field";
import { useToast } from "@/context/ToastContext";
import { useDisclosure } from "@/hooks/useDisclosure";
import {
  businessEscenariosTorneoApi,
  type EscenarioTorneoDTO,
} from "@/lib/api/business-escenarios-torneo";
import { businessEscenariosApi, type EscenarioDTO } from "@/lib/api/business-escenarios";
import { businessTorneosApi, type TorneoDTO } from "@/lib/api/business-torneos";
import { useAccess } from "@/lib/access";

export default function EscenariosTorneoPage() {
  const access = useAccess();
  const canCreate = access.hasPermission("/escenarios-torneo", "POST");
  const canEdit = access.hasPermission("/escenarios-torneo/{id}", "PATCH");
  const canDelete = access.hasPermission("/escenarios-torneo/{id}", "DELETE");
  const [escenariosTorneo, setEscenariosTorneo] = useState<
    EscenarioTorneoDTO[]
  >([]);
  const [escenarios, setEscenarios] = useState<EscenarioDTO[]>([]);
  const [torneos, setTorneos] = useState<TorneoDTO[]>([]);
  const [torneoFiltro, setTorneoFiltro] = useState("");
  const [escenarioFiltro, setEscenarioFiltro] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingCatalogos, setLoadingCatalogos] = useState(true);
  const [catalogosError, setCatalogosError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const form = useDisclosure<EscenarioTorneoDTO>();
  const confirmDelete = useDisclosure<EscenarioTorneoDTO>();
  const { notify } = useToast();

  const loadCatalogos = useCallback(async () => {
    setLoadingCatalogos(true);
    setCatalogosError(null);
    try {
      const [listaEscenarios, listaTorneos] = await Promise.all([
        businessEscenariosApi.findAll(),
        businessTorneosApi.findAll(),
      ]);
      setEscenarios(listaEscenarios);
      setTorneos(listaTorneos);
    } catch (caught) {
      setCatalogosError(
        caught instanceof Error
          ? caught.message
          : "No se pudieron cargar los escenarios y torneos.",
      );
    } finally {
      setLoadingCatalogos(false);
    }
  }, []);

  const loadEscenariosTorneo = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = torneoFiltro
        ? await businessEscenariosTorneoApi.findByTorneo(torneoFiltro)
        : escenarioFiltro
          ? await businessEscenariosTorneoApi.findByEscenario(escenarioFiltro)
          : await businessEscenariosTorneoApi.findAll();
      if (currentRequest !== requestId.current) return;
      setEscenariosTorneo(
        torneoFiltro && escenarioFiltro
          ? result.filter((asignacion) => asignacion.escenario_id === escenarioFiltro)
          : result,
      );
    } catch (caught) {
      if (currentRequest === requestId.current) {
        setError(
          caught instanceof Error
            ? caught.message
            : "No se pudieron cargar las asignaciones de escenarios.",
        );
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [torneoFiltro, escenarioFiltro]);

  useEffect(() => {
    void loadEscenariosTorneo();
  }, [loadEscenariosTorneo]);

  useEffect(() => {
    void loadCatalogos();
  }, [loadCatalogos]);

  const escenariosPorId = useMemo(
    () => new Map(escenarios.map((escenario) => [escenario.id, escenario])),
    [escenarios],
  );
  const torneosPorId = useMemo(
    () => new Map(torneos.map((torneo) => [torneo.id, torneo])),
    [torneos],
  );

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return escenariosTorneo.filter(
      (asignacion) => {
        const escenario = escenariosPorId.get(asignacion.escenario_id);
        const torneo = torneosPorId.get(asignacion.torneo_id);
        const texto = [
          escenario?.nombre,
          escenario?.direccion,
          torneo?.nombre,
          asignacion.escenario_id,
          asignacion.torneo_id,
          asignacion.fecha_asignacion,
          asignacion.estado,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return !normalizedQuery || texto.includes(normalizedQuery);
      },
    );
  }, [escenariosTorneo, escenariosPorId, torneosPorId, query]);

  return (
    <>
      <PageHeader
        eyebrow="Business"
        title="Gestión de escenarios de torneo"
        description="Asigna, consulta, actualiza y elimina los escenarios donde se juega cada torneo."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw className="size-4" />}
              onClick={() => {
                void loadCatalogos();
                void loadEscenariosTorneo();
              }}
            >
              Actualizar
            </Button>
            {canCreate && (
              <Button
                leftIcon={<Plus className="size-4" />}
                onClick={() => form.open()}
                disabled={loadingCatalogos || !!catalogosError}
              >
                Asignar escenario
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
      {catalogosError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-co-red/30 bg-co-red/10 px-4 py-3 text-sm text-co-red"
        >
          No se pudieron cargar los catálogos: {catalogosError}
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          icon={<MapPin />}
          title="Escenarios asignados"
          description={
            loading
              ? "Cargando escenarios de torneo…"
              : `${filtered.length} de ${escenariosTorneo.length} asignaciones`
          }
          action={
            <div className="flex flex-wrap items-end gap-2">
              <div className="w-52">
                <Select
                  aria-label="Filtrar por torneo"
                  value={torneoFiltro}
                  onChange={(event) => setTorneoFiltro(event.target.value)}
                  disabled={loadingCatalogos || !!catalogosError}
                  options={[
                    { value: "", label: "Todos los torneos" },
                    ...torneos.map((torneo) => ({
                      value: torneo.id,
                      label: torneo.nombre,
                    })),
                  ]}
                />
              </div>
              <div className="w-52">
                <Select
                  aria-label="Filtrar por escenario"
                  value={escenarioFiltro}
                  onChange={(event) => setEscenarioFiltro(event.target.value)}
                  disabled={loadingCatalogos || !!catalogosError}
                  options={[
                    { value: "", label: "Todos los escenarios" },
                    ...escenarios.map((escenario) => ({
                      value: escenario.id,
                      label: escenario.nombre,
                    })),
                  ]}
                />
              </div>
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Buscar asignación"
              />
            </div>
          }
        />
        <EscenariosTorneoTable
          escenariosTorneo={filtered}
          escenarios={escenarios}
          torneos={torneos}
          canEdit={canEdit}
          canDelete={canDelete}
          onEdit={(escenarioTorneo) => form.open(escenarioTorneo)}
          onDelete={(escenarioTorneo) => confirmDelete.open(escenarioTorneo)}
        />
      </Card>

      {(canCreate || canEdit) && (
        <EscenarioTorneoFormModal
          open={form.isOpen}
          onClose={form.close}
          escenarioTorneo={form.payload}
          escenarios={escenarios}
          torneos={torneos}
          onSubmit={async (input) => {
            if (form.payload) {
              const updated = await businessEscenariosTorneoApi.update(
                form.payload.id,
                input,
              );
              setEscenariosTorneo((current) =>
                current.map((item) =>
                  item.id === updated.id ? updated : item,
                ),
              );
              await loadEscenariosTorneo();
              notify("Asignación de escenario actualizada.");
            } else {
              const created = await businessEscenariosTorneoApi.create(input);
              setEscenariosTorneo((current) => [created, ...current]);
              await loadEscenariosTorneo();
              notify("Escenario asignado al torneo.");
            }
          }}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={confirmDelete.isOpen}
          onClose={confirmDelete.close}
          title="Eliminar escenario de torneo"
          confirmLabel="Eliminar asignación"
          message={
            <>
              ¿Seguro que deseas eliminar la asignación del escenario{" "}
              <strong>
                {escenariosPorId.get(confirmDelete.payload?.escenario_id ?? "")?.nombre ??
                  confirmDelete.payload?.escenario_id}
              </strong>
              ? No se puede retirar o desactivar si tiene partidos programados o en juego.
            </>
          }
          onConfirm={async () => {
            const escenarioTorneo = confirmDelete.payload;
            if (!escenarioTorneo) return;
            try {
              await businessEscenariosTorneoApi.remove(escenarioTorneo.id);
              setEscenariosTorneo((current) =>
                current.filter((item) => item.id !== escenarioTorneo.id),
              );
              notify("Asignación del escenario retirada.", "success");
            } catch (caught) {
              notify(
                caught instanceof Error
                  ? caught.message
                  : "No se pudo eliminar la asignación del escenario.",
                "error",
              );
            }
          }}
        />
      )}
    </>
  );
}
