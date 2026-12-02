import { request } from "./business-torneos";

export type TipoPerfil = "HINCHA" | "JUGADOR";

export interface ParticipanteDTO {
  user_id: number;
  nombre: string;
  email: string;
  perfiles: TipoPerfil[];
  /** CA-18: false si ya no es hincha ni jugador activo o su cuenta está inactiva. */
  disponible: boolean;
}

export interface ConversacionDTO {
  id: string;
  /** Siempre el otro participante. */
  participante: ParticipanteDTO;
  ultimo_mensaje: { contenido: string; enviado_en: string; remitente_user_id: number } | null;
  creada_en: string;
  ultimo_mensaje_en: string | null;
}

export interface IniciarConversacionResultDTO extends ConversacionDTO {
  nueva: boolean;
}

export interface MensajeDTO {
  id: string;
  conversacion_id: string;
  remitente_user_id: number;
  remitente_nombre: string;
  contenido: string;
  enviado_en: string;
}

const BASE = "/api/business/chat/conversaciones";
const mensajesDe = (id: string) => `${BASE}/${encodeURIComponent(id)}/mensajes`;

/** HU-GH-01. Los mensajes se envían por WebSocket; `enviarRest` es el respaldo. */
export const chatApi = {
  listar() {
    return request<ConversacionDTO[]>(BASE);
  },

  iniciar(email: string) {
    return request<IniciarConversacionResultDTO>(BASE, {
      method: "POST",
      body: { email },
    });
  },

  historial(conversacionId: string, opciones: { antes?: string; limite?: number } = {}) {
    const query = new URLSearchParams();
    if (opciones.antes) query.set("antes", opciones.antes);
    if (opciones.limite) query.set("limite", String(opciones.limite));
    const sufijo = query.size ? `?${query.toString()}` : "";
    return request<MensajeDTO[]>(`${mensajesDe(conversacionId)}${sufijo}`);
  },

  enviarRest(conversacionId: string, contenido: string) {
    return request<MensajeDTO>(mensajesDe(conversacionId), {
      method: "POST",
      body: { contenido },
    });
  },
};
