"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleDot, Plus, RefreshCw } from "lucide-react";
import { PelotaFormModal } from "@/components/features/pelotas/PelotaFormModal";
import { PelotasTable } from "@/components/features/pelotas/PelotasTable";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Field";
import { useToast } from "@/context/ToastContext";
import { useDisclosure } from "@/hooks/useDisclosure";
import {
  businessPelotasApi,
  type PelotaDTO,
} from "@/lib/api/business-pelotas";
import { businessPartidosApi, type PartidoDTO } from "@/lib/api/business-partidos";
import { describeError } from "@/lib/api/http";
import { useAccess } from "@/lib/access";

type EstadoFiltro = "TODOS" | PelotaDTO["estado"] | "SIN_ASIGNAR" | "ASIGNADA";

const FILTROS: { value: EstadoFiltro; label: string }[] = [
  { value: "TODOS", label: "Todos los estados" },
  { value: "NUEVA", label: "Nueva" },
  { value: "USADA", label: "Usada" },
  { value: "DESGASTADA", label: "Desgastada" },
  { value: "ASIGNADA", label: "Asignadas a un partido" },
  { value: "SIN_ASIGNAR", label: "Sin asignar" },
];

export default function PelotasPage() {
  const access = useAccess();
  const canList = access.hasPermission("/pelotas", "GET");
  const canCreate = access.hasPermission("/pelotas", "POST");
  const canEdit = access.hasPermission("/pelotas/{id}", "PATCH");
  const canDelete = access.hasPermission("/pelotas/{id}", "DELETE");
  const canListMatches = access.hasPermission("/partidos", "GET");
  const [pelotas, setPelotas] = useState<PelotaDTO[]>([]);
  const [partidos, setPartidos] = useState<PartidoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partidosError, setPartidosError] = useState("");
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<EstadoFiltro>("TODOS");
  const form = useDisclosure<PelotaDTO>();
  const confirmDelete = useDisclosure<PelotaDTO>();
  const { notify } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setPartidosError("");
    const matchesPromise = canListMatches
      ? businessPartidosApi.findAll()
      : Promise.reject(new Error("No tienes permiso para consultar los partidos."));
    const [pelotasResult, partidosResult] = await Promise.allSettled([
      canList ? businessPelotasApi.findAll() : Promise.reject(new Error("No tienes permiso para consultar las pelotas.")),
      matchesPromise,
    ]);

    if (pelotasResult.status === "fulfilled") {
      setPelotas(pelotasResult.value);
    } else {
      setError(describeError(pelotasResult.reason, "No se pudieron cargar las pelotas."));
    }

    if (partidosResult.status === "fulfilled") {
      setPartidos(partidosResult.value);
    } else {
      setPartidos([]);
      setPartidosError(
        `${describeError(partidosResult.reason, "No se pudieron cargar los partidos.")} La asignación a partido no estará disponible.`,
      );
    }
    setLoading(false);
  }, [canList, canListMatches]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es");
    return pelotas.filter((pelota) => {
      const partido = partidos.find(({ id }) => id === pelota.partido_id);
      const partidoNombre = partido
        ? `${partido.equipo_local_nombre ?? ""} ${partido.equipo_visitante_nombre ?? ""}`
        : "";
      const matchesQuery =
        !normalized ||
        [pelota.marca, pelota.modelo, pelota.estado, pelota.partido_id ?? "", partidoNombre]
          .some((value) => value.toLocaleLowerCase("es").includes(normalized));
      let matchesFilter = true;
      if (filtro === "ASIGNADA") matchesFilter = Boolean(pelota.partido_id);
      else if (filtro === "SIN_ASIGNAR") matchesFilter = !pelota.partido_id;
      else if (filtro !== "TODOS") matchesFilter = pelota.estado === filtro;
      return matchesQuery && matchesFilter;
    });
  }, [pelotas, partidos, query, filtro]);

  const replace = (updated: PelotaDTO) => {
    setPelotas((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Business"
        title="Gestión de pelotas"
        description="Registra y consulta las pelotas. La asignación se realiza desde el formulario del partido."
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
                Registrar pelota
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-co-red/30 bg-co-red/10 px-4 py-3 text-sm text-co-red">
          {error}
        </div>
      )}
      {partidosError && (
        <div role="status" className="mb-4 rounded-lg border border-co-yellow/40 bg-co-yellow/10 px-4 py-3 text-sm text-zinc-700 dark:text-zinc-200">
          {partidosError}
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          icon={<CircleDot />}
          title="Pelotas registradas"
          description={loading ? "Cargando pelotas…" : `${filtered.length} de ${pelotas.length} pelotas`}
          action={
            <div className="flex flex-wrap items-end gap-2">
              <Select
                aria-label="Filtrar pelotas"
                value={filtro}
                onChange={(event) => {
                  const next = FILTROS.find(({ value }) => value === event.target.value);
                  if (next) setFiltro(next.value);
                }}
                options={FILTROS}
              />
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Buscar marca, modelo o partido"
              />
            </div>
          }
        />
        <PelotasTable
          pelotas={filtered}
          partidos={partidos}
          canEdit={canEdit}
          canDelete={canDelete}
          onEdit={(pelota) => form.open(pelota)}
          onDelete={(pelota) => confirmDelete.open(pelota)}
        />
      </Card>

      {(canCreate || canEdit) && (
        <PelotaFormModal
          open={form.isOpen}
          onClose={form.close}
          pelota={form.payload}
          onSubmit={async (submission) => {
            if (submission.operation === "update" && form.payload) {
              const updated = await businessPelotasApi.update(form.payload.id, submission.input);
              replace(updated);
              notify(`Pelota “${updated.marca} ${updated.modelo}” actualizada.`);
            } else if (submission.operation === "create") {
              const created = await businessPelotasApi.create(submission.input);
              setPelotas((current) => [created, ...current]);
              notify(`Pelota “${created.marca} ${created.modelo}” registrada.`);
            }
          }}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={confirmDelete.isOpen}
          onClose={confirmDelete.close}
          title="Eliminar pelota"
          confirmLabel="Eliminar pelota"
          message={
            <>
              ¿Seguro que deseas eliminar <strong>{confirmDelete.payload?.marca} {confirmDelete.payload?.modelo}</strong>?
              Esta acción no se puede deshacer.
            </>
          }
          onConfirm={async () => {
            const pelota = confirmDelete.payload;
            if (!pelota || pelota.partido_id) return;
            try {
              await businessPelotasApi.remove(pelota.id);
              setPelotas((current) => current.filter(({ id }) => id !== pelota.id));
              notify(`Pelota “${pelota.marca} ${pelota.modelo}” eliminada.`, "error");
            } catch (caught) {
              notify(describeError(caught, "No se pudo eliminar la pelota."), "error");
            }
          }}
        />
      )}
    </>
  );
}