"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard, Plus, RefreshCw } from "lucide-react";
import { MetodoPagoFormModal } from "@/components/features/metodos-pago/MetodoPagoFormModal";
import { MetodosPagoTable } from "@/components/features/metodos-pago/MetodosPagoTable";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { useToast } from "@/context/ToastContext";
import { useDisclosure } from "@/hooks/useDisclosure";
import { useAccess } from "@/lib/access";
import { businessMetodosPagoApi, type MetodoPagoDTO } from "@/lib/api/business-metodos-pago";

const mensaje = (caught: unknown, fallback: string) =>
  caught instanceof Error && caught.message ? caught.message : fallback;

/**
 * HU-GC-10: catálogo de métodos de pago (Visa, Nequi, PSE...) que los
 * aficionados eligen al registrar los suyos. Un método que ya usan no se
 * elimina: se desactiva, así no se pierden sus registros ni sus apuestas.
 */
export default function MetodosPagoPage() {
  const access = useAccess();
  const canCreate = access.hasPermission("/metodos-pago", "POST");
  const canEdit = access.hasPermission("/metodos-pago/{id}", "PATCH");
  const canDelete = access.hasPermission("/metodos-pago/{id}", "DELETE");
  const { notify } = useToast();

  const [metodos, setMetodos] = useState<MetodoPagoDTO[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const form = useDisclosure<MetodoPagoDTO>();
  const eliminacion = useDisclosure<MetodoPagoDTO>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMetodos(await businessMetodosPagoApi.findAll());
    } catch (caught) {
      setError(mensaje(caught, "No se pudieron cargar los métodos de pago."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtrados = useMemo(() => {
    const texto = query.trim().toLowerCase();
    return metodos.filter((metodo) => !texto || metodo.nombre.toLowerCase().includes(texto));
  }, [metodos, query]);

  const reemplazar = (actualizado: MetodoPagoDTO) =>
    setMetodos((actuales) => actuales.map((item) => (item.id === actualizado.id ? actualizado : item)));

  const cambiarActivo = async (metodo: MetodoPagoDTO) => {
    try {
      const actualizado = await businessMetodosPagoApi.update(metodo.id, { activo: !metodo.activo });
      reemplazar(actualizado);
      notify(
        actualizado.activo
          ? `“${actualizado.nombre}” activado.`
          : `“${actualizado.nombre}” desactivado: los aficionados ya no pueden registrarlo ni apostar con él.`,
      );
    } catch (caught) {
      notify(mensaje(caught, "No se pudo actualizar el método de pago."), "error");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Business"
        title="Métodos de pago"
        description="Catálogo de métodos que los aficionados pueden registrar (tarjetas, billeteras, PSE, efectivo)."
        actions={
          <>
            <Button variant="secondary" leftIcon={<RefreshCw className="size-4" />} onClick={() => void load()}>
              Actualizar
            </Button>
            {canCreate && (
              <Button leftIcon={<Plus className="size-4" />} onClick={() => form.open()}>
                Crear método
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
          icon={<CreditCard />}
          title="Catálogo"
          description={loading ? "Cargando métodos…" : `${filtrados.length} de ${metodos.length} métodos`}
          action={<SearchInput value={query} onChange={setQuery} placeholder="Buscar método" />}
        />
        <MetodosPagoTable
          metodos={filtrados}
          onEdit={canEdit ? (metodo) => form.open(metodo) : undefined}
          onToggleActivo={canEdit ? (metodo) => void cambiarActivo(metodo) : undefined}
          onDelete={canDelete ? (metodo) => eliminacion.open(metodo) : undefined}
        />
      </Card>

      {(canCreate || canEdit) && (
        <MetodoPagoFormModal
          open={form.isOpen}
          onClose={form.close}
          metodo={form.payload}
          onSubmit={async (input) => {
            if (form.payload) {
              reemplazar(await businessMetodosPagoApi.update(form.payload.id, input));
              notify(`Método “${input.nombre}” actualizado.`);
            } else {
              const creado = await businessMetodosPagoApi.create(input);
              setMetodos((actuales) =>
                [...actuales, creado].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
              );
              notify(`Método “${creado.nombre}” creado.`);
            }
          }}
        />
      )}

      {canDelete && (
        <ConfirmDialog
          open={eliminacion.isOpen}
          onClose={eliminacion.close}
          title="Eliminar método de pago"
          confirmLabel="Eliminar"
          message={
            <>
              ¿Eliminar <strong>{eliminacion.payload?.nombre}</strong> del catálogo? Ningún aficionado lo
              usa. Esta acción no se puede deshacer.
            </>
          }
          onConfirm={async () => {
            const metodo = eliminacion.payload;
            if (!metodo) return;
            try {
              await businessMetodosPagoApi.remove(metodo.id);
              setMetodos((actuales) => actuales.filter((item) => item.id !== metodo.id));
              notify(`Método “${metodo.nombre}” eliminado.`, "error");
            } catch (caught) {
              notify(mensaje(caught, "No se pudo eliminar el método de pago."), "error");
            }
          }}
        />
      )}
    </>
  );
}
