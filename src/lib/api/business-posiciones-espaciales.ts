import { request } from "./business-torneos";

export interface PosicionEspacialDTO {
  id: string;
  partido_id: string;
  x: number;
  y: number;
  tiempo_segundos: number;
  jugador_id: string | null;
  pelota_id: string | null;
}

export interface EstadoSeguimientoDTO {
  partido_id: string;
  activo: boolean;
}

export interface InicioSeguimientoDTO {
  partido_id: string;
  estado: "activo";
  jugadores: number;
  pelota: boolean;
}

const partidoUrl = (partidoId: string) =>
  `/api/business/posiciones-espaciales/partido/${encodeURIComponent(partidoId)}`;

export const businessPosicionesEspacialesApi = {
  findByPartido(partidoId: string) {
    return request<PosicionEspacialDTO[]>(partidoUrl(partidoId));
  },

  estadoSeguimiento(partidoId: string) {
    return request<EstadoSeguimientoDTO>(`${partidoUrl(partidoId)}/seguimiento`);
  },

  iniciarSeguimiento(partidoId: string) {
    return request<InicioSeguimientoDTO>(`${partidoUrl(partidoId)}/seguimiento`, {
      method: "POST",
    });
  },

  detenerSeguimiento(partidoId: string) {
    return request<void>(`${partidoUrl(partidoId)}/seguimiento`, {
      method: "DELETE",
    });
  },
};
