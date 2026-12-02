"use client";

import { useState, type FormEvent } from "react";
import { Shirt, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import type { MiJugadorInput } from "@/lib/api/business-perfiles";

export const EDAD_MINIMA_JUGADOR = 14;

interface ConvertirseJugadorFormProps {
  onSubmit: (input: MiJugadorInput) => Promise<void>;
}

/** Misma regla que el servidor: fecha no futura y al menos 14 años. */
export function validarFechaNacimiento(fecha: string, hoy = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return "Ingresa tu fecha de nacimiento.";
  const iso = hoy.toISOString().slice(0, 10);
  if (fecha > iso) return "La fecha de nacimiento no puede ser futura.";
  const limite = `${Number(iso.slice(0, 4)) - EDAD_MINIMA_JUGADOR}${iso.slice(4)}`;
  if (fecha > limite) return `Debes tener al menos ${EDAD_MINIMA_JUGADOR} años para ser jugador.`;
  return null;
}

/** HU-GH-01 (CA-16): el usuario completa su propio perfil de jugador. */
export function ConvertirseJugadorForm({ onSubmit }: ConvertirseJugadorFormProps) {
  const [fecha, setFecha] = useState("");
  const [nacionalidad, setNacionalidad] = useState("");
  const [errores, setErrores] = useState<{ fecha?: string; nacionalidad?: string }>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const siguientes = {
      fecha: validarFechaNacimiento(fecha) ?? undefined,
      nacionalidad: nacionalidad.trim() ? undefined : "Ingresa tu nacionalidad.",
    };
    setErrores(siguientes);
    if (siguientes.fecha || siguientes.nacionalidad) return;

    setError("");
    setSubmitting(true);
    try {
      await onSubmit({ fecha_nacimiento: fecha, nacionalidad: nacionalidad.trim() });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo completar tu perfil de jugador.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 p-5" noValidate>
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-co-red/30 bg-co-red/10 px-3 py-2.5 text-sm text-co-red"
        >
          <TriangleAlert className="size-4 shrink-0" />
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Fecha de nacimiento"
          type="date"
          value={fecha}
          error={errores.fecha}
          onChange={(event) => setFecha(event.target.value)}
          required
        />
        <Input
          label="Nacionalidad"
          value={nacionalidad}
          maxLength={100}
          error={errores.nacionalidad}
          onChange={(event) => setNacionalidad(event.target.value)}
          required
        />
      </div>
      <p className="text-xs text-zinc-500">
        Tu nombre y tu correo son los de tu cuenta. Los equipos y contratos los registra el
        administrador deportivo.
      </p>
      <div className="flex justify-end">
        <Button type="submit" leftIcon={<Shirt className="size-4" />} loading={submitting}>
          Registrarme como jugador
        </Button>
      </div>
    </form>
  );
}
