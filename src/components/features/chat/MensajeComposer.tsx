"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { LONGITUD_MAXIMA_MENSAJE, puedeEnviar } from "./chat-utils";

interface MensajeComposerProps {
  conectado: boolean;
  /** CA-18: el destinatario no está disponible; la conversación es de solo lectura. */
  bloqueado?: boolean;
  /** Resuelve cuando el servidor confirma el mensaje. */
  onEnviar: (contenido: string) => Promise<void>;
}

/** HU-GH-01 (CA-08, CA-13). Enter envía; Shift+Enter hace salto de línea. */
export function MensajeComposer({ conectado, bloqueado = false, onEnviar }: MensajeComposerProps) {
  const [contenido, setContenido] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const habilitado = conectado && !bloqueado && !enviando && puedeEnviar(contenido);

  const enviar = async () => {
    if (!habilitado) return;
    setEnviando(true);
    setError("");
    try {
      await onEnviar(contenido.trim());
      // Solo se limpia cuando el servidor confirma el mensaje.
      setContenido("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo enviar el mensaje.");
    } finally {
      setEnviando(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void enviar();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void enviar();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
    >
      <div className="flex-1">
        <Textarea
          aria-label="Escribe un mensaje"
          placeholder={
            bloqueado
              ? "No puedes enviar mensajes a este usuario"
              : conectado
                ? "Escribe un mensaje…"
                : "Conectando con el chat…"
          }
          disabled={bloqueado}
          value={contenido}
          maxLength={LONGITUD_MAXIMA_MENSAJE}
          rows={2}
          className="min-h-12 resize-none"
          error={error || undefined}
          hint={`${contenido.length}/${LONGITUD_MAXIMA_MENSAJE}`}
          onChange={(event) => setContenido(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <Button
        type="submit"
        disabled={!habilitado}
        loading={enviando}
        leftIcon={<SendHorizontal className="size-4" />}
        className="mb-6"
      >
        Enviar
      </Button>
    </form>
  );
}
