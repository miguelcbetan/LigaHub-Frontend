"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import type { TipoMetodoPago } from "@/lib/api/business-aficionados";
import type { MetodoPagoDTO, MetodoPagoInput } from "@/lib/api/business-metodos-pago";
import { TIPO_METODO_LABEL } from "./metodo-pago-utils";

interface MetodoPagoFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: MetodoPagoInput) => void | Promise<void>;
  /** Sin método: se crea uno nuevo. */
  metodo?: MetodoPagoDTO;
}

const NOMBRE_MAX = 100;
const TIPOS = Object.keys(TIPO_METODO_LABEL) as TipoMetodoPago[];

/** HU-GC-10: crea o edita un método del catálogo. */
export function MetodoPagoFormModal({ open, onClose, onSubmit, metodo }: MetodoPagoFormModalProps) {
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState<TipoMetodoPago | "">("");
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNombre(metodo?.nombre ?? "");
    setTipo(metodo?.tipo ?? "");
    setActivo(metodo?.activo ?? true);
    setError("");
    setSubmitting(false);
  }, [open, metodo]);

  // El tipo define qué referencia exige a los aficionados: no cambia si ya lo usan.
  const tipoBloqueado = (metodo?.total_registros ?? 0) > 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!nombre.trim() || !tipo) {
      setError("Completa el nombre y el tipo del método de pago.");
      return;
    }
    if (nombre.trim().length > NOMBRE_MAX) {
      setError(`El nombre no puede superar ${NOMBRE_MAX} caracteres.`);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await onSubmit({ nombre: nombre.trim(), tipo, activo });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error && caught.message ? caught.message : "No se pudo guardar el método de pago.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={metodo ? <Pencil /> : <Plus />}
      title={metodo ? "Editar método de pago" : "Crear método de pago"}
      description="Los aficionados eligen de este catálogo al registrar sus métodos de pago."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="metodo-pago-form" loading={submitting}>
            {metodo ? "Guardar cambios" : "Crear método"}
          </Button>
        </>
      }
    >
      <form id="metodo-pago-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-co-red/30 bg-co-red/10 px-3 py-2.5 text-sm text-co-red"
          >
            <TriangleAlert className="size-4 shrink-0" />
            {error}
          </div>
        )}
        <Input
          label="Nombre"
          placeholder="Ej. Bancolombia"
          value={nombre}
          maxLength={NOMBRE_MAX}
          onChange={(event) => setNombre(event.target.value)}
          required
          autoFocus
        />
        <Select
          label="Tipo"
          placeholder="Selecciona el tipo"
          value={tipo}
          disabled={tipoBloqueado}
          onChange={(event) => setTipo(event.target.value as TipoMetodoPago)}
          options={TIPOS.map((valor) => ({ value: valor, label: TIPO_METODO_LABEL[valor] }))}
          hint={
            tipoBloqueado
              ? "Ya lo usan aficionados: el tipo no se puede cambiar."
              : "El tipo define qué referencia se le pide al aficionado."
          }
        />
        <Select
          label="Estado"
          value={activo ? "ACTIVO" : "INACTIVO"}
          onChange={(event) => setActivo(event.target.value === "ACTIVO")}
          options={[
            { value: "ACTIVO", label: "Activo: los aficionados pueden usarlo" },
            { value: "INACTIVO", label: "Inactivo: no se puede registrar ni usar para apostar" },
          ]}
        />
      </form>
    </Modal>
  );
}
