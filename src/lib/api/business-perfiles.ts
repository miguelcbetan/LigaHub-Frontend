import { request } from "./business-torneos";

/** HU-GH-01: perfiles de la cuenta. Una cuenta puede tener ambos. */
export interface PerfilesDTO {
  user_id: number;
  aficionado: { id: string; nombre: string } | null;
  jugador: { id: string; activo: boolean } | null;
}

export interface MiJugadorDTO {
  id: string;
  user_id: number;
  fecha_nacimiento: string;
  nacionalidad: string;
  activo: boolean;
}

export interface MiJugadorInput {
  fecha_nacimiento: string;
  nacionalidad: string;
}

/** El usuario se identifica por su token; nunca se envía su id. */
export const misPerfilesApi = {
  misPerfiles() {
    return request<PerfilesDTO>("/api/business/perfiles/me");
  },

  miJugador() {
    return request<MiJugadorDTO>("/api/business/jugadores/me");
  },

  convertirseJugador(input: MiJugadorInput) {
    return request<MiJugadorDTO>("/api/business/jugadores/me", {
      method: "POST",
      body: input,
    });
  },
};

export const tienePerfil = (perfiles: PerfilesDTO) =>
  perfiles.aficionado !== null || perfiles.jugador !== null;
