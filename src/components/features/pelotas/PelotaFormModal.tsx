"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, TriangleAlert } from "lucide-react";
import {
  type EstadoPelota,
  type PelotaDTO,
  type PelotaInput,
} from "@/lib/api/business-pelotas";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

interface PelotaFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    submission:
      | { operation: "create"; input: PelotaInput }
      | { operation: "update"; input: Partial<PelotaInput> },
  ) => void | Promise<void>;
  pelota?: PelotaDTO;
}

interface ValidationErrors {
  marca?: string;
  modelo?: string;
  talla?: string;
}

const ESTADOS: { value: EstadoPelota; label: string }[] = [
  { value: "NUEVA", label: "Nueva" },
  { value: "USADA", label: "Usada" },
  { value: "DESGASTADA", label: "Desgastada" },
];

export function PelotaFormModal({
  open,
  onClose,
  onSubmit,
  pelota,
}: PelotaFormModalProps) {
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [talla, setTalla] = useState("");
  const [estado, setEstado] = useState<EstadoPelota>("NUEVA");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMarca(pelota?.marca ?? "");
    setModelo(pelota?.modelo ?? "");
    setTalla(pelota ? String(pelota.talla) : "");
    setEstado(pelota?.estado ?? "NUEVA");
    setErrors({});
    setFormError("");
    setSubmitting(false);
  }, [open, pelota]);

  const validar = (): ValidationErrors => {
    const validation: ValidationErrors = {};
    if (!marca.trim()) validation.marca = "Ingresa la marca de la pelota.";
    else if (marca.trim().length > 80) validation.marca = "La marca admite hasta 80 caracteres.";
    if (!modelo.trim()) validation.modelo = "Ingresa el modelo de la pelota.";
    else if (modelo.trim().length > 80) validation.modelo = "El modelo admite hasta 80 caracteres.";
    const size = Number(talla);
    if (!talla.trim() || !Number.isInteger(size) || size < 3 || size > 5) {
      validation.talla = "La talla debe ser un número entero entre 3 y 5.";
    }
    return validation;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const validation = validar();
    setErrors(validation);
    if (Object.keys(validation).length) return;

    const normalized = {
      marca: marca.trim(),
      modelo: modelo.trim(),
      talla: Number(talla),
    };
    const submission = pelota
      ? {
          operation: "update" as const,
          input: {
          ...(pelota.marca !== normalized.marca && { marca: normalized.marca }),
          ...(pelota.modelo !== normalized.modelo && { modelo: normalized.modelo }),
          ...(pelota.talla !== normalized.talla && { talla: normalized.talla }),
          ...(pelota.estado !== estado && { estado }),
          },
        }
      : {
          operation: "create" as const,
          input: {
            ...normalized,
            ...(estado !== "NUEVA" && { estado }),
          },
        };

    setFormError("");
    setSubmitting(true);
    try {
      if (submission.operation === "create" || Object.keys(submission.input).length) {
        await onSubmit(submission);
      }
      onClose();
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "No se pudo guardar la pelota.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={pelota ? <Pencil /> : <Plus />}
      title={pelota ? "Editar pelota" : "Registrar pelota"}
      description="Registra o actualiza los datos de la pelota. Su asignación se gestiona desde el partido."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="pelota-form" loading={submitting}>
            {pelota ? "Guardar cambios" : "Registrar pelota"}
          </Button>
        </>
      }
    >
      <form id="pelota-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-co-red/30 bg-co-red/10 px-3 py-2.5 text-sm text-co-red"
          >
            <TriangleAlert className="size-4 shrink-0" />
            {formError}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Marca"
            value={marca}
            maxLength={80}
            onChange={(event) => setMarca(event.target.value)}
            error={errors.marca}
            required
            autoFocus
          />
          <Input
            label="Modelo"
            value={modelo}
            maxLength={80}
            onChange={(event) => setModelo(event.target.value)}
            error={errors.modelo}
            required
          />
          <Input
            label="Talla"
            type="number"
            min={3}
            max={5}
            step={1}
            value={talla}
            onChange={(event) => setTalla(event.target.value)}
            error={errors.talla}
            required
          />
          <Select
            label="Estado"
            value={estado}
            onChange={(event) => {
              const next = ESTADOS.find(({ value }) => value === event.target.value);
              if (next) setEstado(next.value);
            }}
            options={ESTADOS}
          />
        </div>
      </form>
    </Modal>
  );
}