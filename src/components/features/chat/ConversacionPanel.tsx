"use client";

import { useEffect, useRef } from "react";
import { MessageCircle, Wifi, WifiOff } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { EstadoConexion } from "@/hooks/useChatSocket";
import type { ConversacionDTO, MensajeDTO } from "@/lib/api/business-chat";
import { cn } from "@/utils/cn";
import { formatearFechaHora } from "./chat-utils";
import { MensajeComposer } from "./MensajeComposer";

interface ConversacionPanelProps {
  conversacion: ConversacionDTO;
  mensajes: MensajeDTO[];
  miUserId: number;
  cargando: boolean;
  error: string | null;
  hayAnteriores: boolean;
  estado: EstadoConexion;
  onCargarAnteriores: () => void;
  onEnviar: (contenido: string) => Promise<void>;
}

/** HU-GH-01 (CA-08 a CA-10): historial y envío de una conversación. */
export function ConversacionPanel({
  conversacion,
  mensajes,
  miUserId,
  cargando,
  error,
  hayAnteriores,
  estado,
  onCargarAnteriores,
  onEnviar,
}: ConversacionPanelProps) {
  const finRef = useRef<HTMLDivElement>(null);
  const ultimoId = mensajes.at(-1)?.id;

  useEffect(() => {
    finRef.current?.scrollIntoView?.({ block: "end" });
  }, [ultimoId]);

  const { participante } = conversacion;
  const conectado = estado === "conectado";

  return (
    <section className="flex h-[70dvh] min-h-96 flex-col" aria-label={`Conversación con ${participante.nombre}`}>
      <header className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={participante.nombre} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium">{participante.nombre}</p>
            <p className="truncate text-xs text-zinc-500">{participante.email}</p>
          </div>
        </div>
        <span role="status" className="flex items-center gap-1.5 text-xs text-zinc-500">
          {conectado ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
          {conectado ? "En línea" : estado === "conectando" ? "Conectando…" : "Reconectando…"}
        </span>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {hayAnteriores && (
          <div className="flex justify-center">
            <Button variant="secondary" size="sm" onClick={onCargarAnteriores} loading={cargando}>
              Cargar mensajes anteriores
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-center text-sm text-co-red">
            {error}
          </p>
        )}
        {!cargando && !error && mensajes.length === 0 && (
          <EmptyState
            icon={<MessageCircle />}
            title="Todavía no hay mensajes"
            description={`Escríbele a ${participante.nombre} para empezar la conversación.`}
          />
        )}
        <ol className="space-y-3" aria-label="Mensajes">
          {mensajes.map((mensaje) => {
            const propio = mensaje.remitente_user_id === miUserId;
            return (
              <li key={mensaje.id} className={cn("flex", propio ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm",
                    propio
                      ? "bg-co-blue text-white dark:bg-co-yellow dark:text-zinc-900"
                      : "bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800",
                  )}
                >
                  <p className="text-xs font-semibold opacity-80">
                    {propio ? "Tú" : mensaje.remitente_nombre}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{mensaje.contenido}</p>
                  <time dateTime={mensaje.enviado_en} className="mt-1 block text-right text-[11px] opacity-70">
                    {formatearFechaHora(mensaje.enviado_en)}
                  </time>
                </div>
              </li>
            );
          })}
        </ol>
        <div ref={finRef} />
      </div>

      {!participante.disponible ? (
        <p
          role="alert"
          className="mx-4 mb-1 rounded-lg border border-co-red/30 bg-co-red/10 px-3 py-2 text-sm text-co-red"
        >
          Este usuario ya no está disponible. Puedes consultar el historial, pero no enviarle mensajes.
        </p>
      ) : (
        !conectado && (
          <div className="px-4 pb-1">
            <Badge tone="yellow">Sin conexión en tiempo real: no se pueden enviar mensajes.</Badge>
          </div>
        )
      )}
      <MensajeComposer conectado={conectado} bloqueado={!participante.disponible} onEnviar={onEnviar} />
    </section>
  );
}
