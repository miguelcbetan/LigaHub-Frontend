import { io, type Socket } from "socket.io-client";
import type { PosicionEspacialDTO } from "@/lib/api/business-posiciones-espaciales";
import { BUSINESS_WS_URL } from "./chat-socket";

export type AckUnirse =
  | { ok: true; data: PosicionEspacialDTO[] }
  | { ok: false; message?: string };

interface ServerToClientEvents {
  "posicion:actualizada": (posicion: PosicionEspacialDTO) => void;
}

interface ClientToServerEvents {
  "partido:unirse": (
    payload: { partido_id: string },
    ack: (respuesta: AckUnirse) => void,
  ) => void;
  "partido:salir": (payload: { partido_id: string }) => void;
}

export type PosicionesSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** El token viaja en el handshake y no se incluye en la URL. */
export function createPosicionesSocket(token: string): PosicionesSocket {
  return io(`${BUSINESS_WS_URL}/posiciones`, {
    auth: { token },
    transports: ["websocket"],
  });
}
