"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { MensajeDTO } from "@/lib/api/business-chat";
import {
  createChatSocket,
  type ChatErrorEvent,
  type ChatSocket,
} from "@/lib/realtime/chat-socket";

export type EstadoConexion = "desconectado" | "conectando" | "conectado";

export class ChatSocketError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ChatSocketError";
  }
}

const ESPERA_ACK_MS = 10_000;

interface Opciones {
  /** Solo se conecta con el permiso del chat y un perfil válido. */
  enabled: boolean;
  onMensaje?: (mensaje: MensajeDTO) => void;
  onError?: (error: ChatErrorEvent) => void;
}

/**
 * HU-GH-01 (CA-08). Conexión en tiempo real del chat. Se abre con el token de
 * la sesión y se cierra al cerrar sesión (token null) o al desmontar.
 * `conexiones` aumenta en cada (re)conexión para recargar lo perdido.
 */
export function useChatSocket({ enabled, onMensaje, onError }: Opciones) {
  const { token } = useAuth();
  const [estado, setEstado] = useState<EstadoConexion>("desconectado");
  const [conexiones, setConexiones] = useState(0);
  const socketRef = useRef<ChatSocket | null>(null);
  const handlers = useRef({ onMensaje, onError });

  useEffect(() => {
    handlers.current = { onMensaje, onError };
  });

  useEffect(() => {
    if (!enabled || !token) {
      setEstado("desconectado");
      return;
    }
    const socket = createChatSocket(token);
    socketRef.current = socket;
    setEstado("conectando");
    socket.on("connect", () => {
      setEstado("conectado");
      setConexiones((n) => n + 1);
    });
    socket.on("disconnect", () => setEstado("desconectado"));
    socket.on("connect_error", (error: Error & { data?: Partial<ChatErrorEvent> }) => {
      setEstado("desconectado");
      // Rechazo del servidor (token, sesión o perfil): no se reintenta solo.
      if (typeof error.data?.status === "number") {
        handlers.current.onError?.({
          status: error.data.status,
          message: error.data.message ?? error.message,
        });
      }
    });
    socket.on("mensaje:nuevo", (mensaje) => handlers.current.onMensaje?.(mensaje));
    socket.on("chat:error", (error) => handlers.current.onError?.(error));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled, token]);

  /** Resuelve solo cuando el servidor confirma que guardó el mensaje. */
  const enviar = useCallback(
    (conversacionId: string, contenido: string) =>
      new Promise<MensajeDTO>((resolve, reject) => {
        const socket = socketRef.current;
        if (!socket?.connected) {
          reject(new ChatSocketError(0, "Sin conexión con el chat. Espera a que se reconecte."));
          return;
        }
        socket
          .timeout(ESPERA_ACK_MS)
          .emit(
            "mensaje:enviar",
            { conversacion_id: conversacionId, contenido },
            (error, respuesta) => {
              if (error) {
                reject(new ChatSocketError(0, "El servidor no confirmó el mensaje. Inténtalo de nuevo."));
              } else if (respuesta.ok) {
                resolve(respuesta.mensaje);
              } else {
                reject(new ChatSocketError(respuesta.status, respuesta.message));
              }
            },
          );
      }),
    [],
  );

  return { estado, conexiones, enviar };
}
