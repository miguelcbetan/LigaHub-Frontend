"use client";

import { MessagesSquare } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ConversacionDTO } from "@/lib/api/business-chat";
import { cn } from "@/utils/cn";
import { formatearCorto } from "./chat-utils";

interface ConversacionesListProps {
  conversaciones: ConversacionDTO[];
  seleccionadaId: string | null;
  miUserId: number;
  onSeleccionar: (id: string) => void;
}

/** HU-GH-01 (CA-11): mis conversaciones, la más reciente primero. */
export function ConversacionesList({
  conversaciones,
  seleccionadaId,
  miUserId,
  onSeleccionar,
}: ConversacionesListProps) {
  if (conversaciones.length === 0) {
    return (
      <EmptyState
        icon={<MessagesSquare />}
        title="Aún no tienes conversaciones"
        description="Escribe el correo de un hincha o jugador para empezar."
      />
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800" aria-label="Mis conversaciones">
      {conversaciones.map((conversacion) => {
        const { participante, ultimo_mensaje } = conversacion;
        const activa = conversacion.id === seleccionadaId;
        return (
          <li key={conversacion.id}>
            <button
              type="button"
              aria-current={activa ? "true" : undefined}
              onClick={() => onSeleccionar(conversacion.id)}
              className={cn(
                "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white dark:hover:bg-zinc-900",
                activa && "bg-white dark:bg-zinc-900",
              )}
            >
              <Avatar name={participante.nombre} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">{participante.nombre}</p>
                  {ultimo_mensaje && (
                    <span className="shrink-0 text-xs text-zinc-500">
                      {formatearCorto(ultimo_mensaje.enviado_en)}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {participante.perfiles.map((perfil) => (
                    <Badge key={perfil} tone={perfil === "JUGADOR" ? "blue" : "yellow"}>
                      {perfil === "JUGADOR" ? "Jugador" : "Hincha"}
                    </Badge>
                  ))}
                  {!participante.disponible && <Badge tone="red">No disponible</Badge>}
                </div>
                <p className="mt-1 truncate text-xs text-zinc-500">
                  {ultimo_mensaje
                    ? `${ultimo_mensaje.remitente_user_id === miUserId ? "Tú: " : ""}${ultimo_mensaje.contenido}`
                    : "Sin mensajes todavía"}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
