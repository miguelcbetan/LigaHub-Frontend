"use client";

import { useState, type FormEvent } from "react";
import { MessageCirclePlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { normalizarCorreo, validarCorreo } from "./chat-utils";

interface NuevaConversacionFormProps {
  /** Debe lanzar el error del servidor; se muestra junto al campo (CA-05). */
  onIniciar: (email: string) => Promise<void>;
}

/** HU-GH-01 (CA-03): iniciar o continuar una conversación por correo. */
export function NuevaConversacionForm({ onIniciar }: NuevaConversacionFormProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const invalido = validarCorreo(email);
    if (invalido) {
      setError(invalido);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await onIniciar(normalizarCorreo(email));
      setEmail("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo iniciar la conversación.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start">
      <div className="flex-1">
        <Input
          label="Correo del hincha o jugador"
          type="email"
          value={email}
          maxLength={150}
          placeholder="nombre@correo.com"
          autoComplete="off"
          error={error || undefined}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <Button
        type="submit"
        className="sm:mt-7"
        loading={submitting}
        leftIcon={<MessageCirclePlus className="size-4" />}
      >
        Iniciar
      </Button>
    </form>
  );
}
