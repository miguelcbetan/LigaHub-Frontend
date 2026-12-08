import { request } from "./business-torneos";
import type { PlantillaCancha } from "./business-deportes";

export interface PosicionEspacialDTO {
  id: string;
  partido_id: string;
  x: number;
  y: number;
  tiempo_segundos: number;
  jugador_id: string | null;
  pelota_id: string | null;
}

export interface DimensionesCanchaDTO {
  largo_m: number;
  ancho_m: number;
  ancho_individuales_m?: number;
  lineas_individuales_y_m?: [number, number];
  lineas_dobles_y_m?: [number, number];
}

export interface SistemaCoordenadasDTO {
  unidad: string;
  origen: string;
  eje_x: string;
  eje_y: string;
}

export interface ConfiguracionSeguimientoDTO {
  plantilla_cancha: PlantillaCancha | string | null;
  dimensiones_cancha: DimensionesCanchaDTO | null;
  sistema_coordenadas: SistemaCoordenadasDTO;
}

export interface EstadoSeguimientoDTO extends ConfiguracionSeguimientoDTO {
  partido_id: string;
  activo: boolean;
}

export interface InicioSeguimientoDTO extends ConfiguracionSeguimientoDTO {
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
