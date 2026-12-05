"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Coins, RefreshCw } from "lucide-react";
import { ApuestasTable, type ApuestaFila } from "@/components/features/apuestas/ApuestasTable";
import { etiquetaPartido, mensajeDeError } from "@/components/features/boletos/boleto-utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { businessApuestasApi, type ApuestaDTO } from "@/lib/api/business-apuestas";
import {
  businessMetodosPagoAficionadoApi,
  type AficionadoSelectorDTO,
} from "@/lib/api/business-metodos-pago-aficionado";
import { businessPartidosApi, type PartidoDTO } from "@/lib/api/business-partidos";

/** Un catálogo que falla (por ejemplo, sin permiso) queda vacío. */
const orEmpty = <T,>(promise: Promise<T[]>) => promise.catch(() => [] as T[]);

/**
 * HU-GC-11: el administrador consulta las apuestas, todas o las de un
 * partido. Se liquidan solas al finalizar o cancelarse el partido.
 */
export default function ApuestasPage() {
  const [apuestas, setApuestas] = useState<ApuestaDTO[]>([]);
  const [aficionados, setAficionados] = useState<AficionadoSelectorDTO[]>([]);
  const [partidos, setPartidos] = useState<PartidoDTO[]>([]);
  const [partidoFiltro, setPartidoFiltro] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalogos = useCallback(async () => {
    const [afics, parts] = await Promise.all([
      orEmpty(businessMetodosPagoAficionadoApi.findAficionados()),
      orEmpty(businessPartidosApi.findAll()),
    ]);
    setAficionados(afics);
    setPartidos(parts);
  }, []);

  const loadApuestas = useCallback(async (partidoId: string) => {
    setLoading(true);
    setError(null);
    try {
      setApuestas(await businessApuestasApi.findAll({ partido_id: partidoId || undefined }));
    } catch (caught) {
      setError(mensajeDeError(caught, "No se pudieron cargar las apuestas."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalogos();
  }, [loadCatalogos]);

  useEffect(() => {
    void loadApuestas(partidoFiltro);
  }, [loadApuestas, partidoFiltro]);

  const filas = useMemo<ApuestaFila[]>(() => {
    const aficionadoPorId = new Map(aficionados.map((a) => [a.id, a]));
    const partidoPorId = new Map(partidos.map((p) => [p.id, p]));
    const texto = query.trim().toLowerCase();
    return apuestas
      .map((a) => {
        const aficionado = aficionadoPorId.get(a.aficionado_id);
        const partido = partidoPorId.get(a.partido_id);
        return {
          ...a,
          aficionado: aficionado ? `${aficionado.nombre} · ${aficionado.documento}` : a.aficionado_id,
          partido: partido ? etiquetaPartido(partido) : a.partido_id,
        };
      })
      .filter((a) => !texto || a.aficionado.toLowerCase().includes(texto))
      .sort((a, b) => b.fecha_apuesta.localeCompare(a.fecha_apuesta));
  }, [apuestas, aficionados, partidos, query]);

  return (
    <>
      <PageHeader
        eyebrow="Business"
        title="Apuestas"
        description="Consulta las apuestas de los aficionados. Se liquidan automáticamente al finalizar o cancelarse el partido; las apuestas de cada partido se habilitan desde Partidos."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw className="size-4" />}
            onClick={() => {
              void loadCatalogos();
              void loadApuestas(partidoFiltro);
            }}
          >
            Actualizar
          </Button>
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
          icon={<Coins />}
          title="Apuestas registradas"
          description={loading ? "Cargando apuestas…" : `${filas.length} de ${apuestas.length} apuestas`}
          action={
            <div className="flex flex-wrap items-end gap-2">
              <div className="w-64">
                <Select
                  aria-label="Filtrar por partido"
                  value={partidoFiltro}
                  onChange={(event) => setPartidoFiltro(event.target.value)}
                  options={[
                    { value: "", label: "Todos los partidos" },
                    ...partidos.map((p) => ({ value: p.id, label: etiquetaPartido(p) })),
                  ]}
                />
              </div>
              <SearchInput value={query} onChange={setQuery} placeholder="Buscar aficionado" />
            </div>
          }
        />
        <ApuestasTable apuestas={filas} />
      </Card>
    </>
  );
}
