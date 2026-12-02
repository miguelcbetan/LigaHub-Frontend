import { io, type Socket } from "socket.io-client";
import type { MensajeDTO } from "@/lib/api/business-chat";

/**
 * HU-GH-01. El navegador se conecta directamente al WebSocket de negocio
 * (namespace /chat): el proxy de Next no admite upgrade. Esta URL es pública
 * a propósito; la de la API REST (BUSINESS_API_BASE_URL) no se expone.
 */
export const BUSINESS_WS_URL = (
  process.env.NEXT_PUBLIC_BUSINESS_WS_URL ?? "http://localhost:3030"
).replace(/\/+$/, "");

export type AckEnvio =
  | { ok: true; mensaje: MensajeDTO }
  | { ok: false; status: number; message: string };

export interface ChatErrorEvent {
  status: number;
  message: string;
}

export interface ServerToClientEvents {
  "mensaje:nuevo": (mensaje: MensajeDTO) => void;
  "chat:error": (error: ChatErrorEvent) => void;
}

export interface ClientToServerEvents {
  "mensaje:enviar": (
    payload: { conversacion_id: string; contenido: string },
    ack: (respuesta: AckEnvio) => void,
  ) => void;
}

export type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** El token viaja en `auth` del handshake, nunca en la URL. */
export function createChatSocket(token: string): ChatSocket {
  return io(`${BUSINESS_WS_URL}/chat`, {
    auth: { token },
    transports: ["websocket"],
  });
}
