import type {
  CuotasDTO,
  EstadoApuesta,
  MotivoAnulacionApuesta,
  Pronostico,
} from "./business-aficionados";
import { request } from "./business-torneos";

export interface ApuestaDTO {
  id: string;
  fecha_apuesta: string;
  monto: number;
  pronostico: Pronostico;
  cuota: number;
  estado: EstadoApuesta;
  valor_liquidado: number | null;
  fecha_liquidacion: string | null;
  motivo_anulacion: MotivoAnulacionApuesta | null;
  aficionado_id: string;
  partido_id: string;
  metodo_pago_aficionado_id: string;
}

/** HU-GC-11: estado de las apuestas de un partido. */
export interface ApuestasPartidoDTO {
  partido_id: string;
  apuestas_habilitadas: boolean;
  cuotas: CuotasDTO | null;
  total_apuestas: number;
}

export interface ApuestasPartidoInput {
  habilitadas: boolean;
  /** Sin cuotas se conservan las actuales o se usa la tabla fija. */
  cuotas?: { local: number; empate: number; visitante: number };
}

export interface ResultadoLiquidacionDTO {
  partido_id: string;
  resultado: Pronostico | null;
  liquidadas: number;
  ganadas: number;
  perdidas: number;
  anuladas: number;
}

const BASE = "/api/business/apuestas";
const apuestasDePartido = (id: string) =>
  `/api/business/partidos/${encodeURIComponent(id)}/apuestas`;

/**
 * HU-GC-11: el administrador consulta las apuestas y abre las de cada
 * partido. Las apuestas no se crean, editan ni borran a mano: se liquidan
 * solas al finalizar o cancelarse el partido.
 */
export const businessApuestasApi = {
  findAll(filters: { partido_id?: string } = {}) {
    const query = filters.partido_id
      ? `?${new URLSearchParams({ partido_id: filters.partido_id })}`
      : "";
    return request<ApuestaDTO[]>(BASE + query);
  },

  findOne(id: string) {
    return request<ApuestaDTO>(`${BASE}/${encodeURIComponent(id)}`);
  },

  estadoPartido(partidoId: string) {
    return request<ApuestasPartidoDTO>(apuestasDePartido(partidoId));
  },

  configurarPartido(partidoId: string, input: ApuestasPartidoInput) {
    return request<ApuestasPartidoDTO>(apuestasDePartido(partidoId), {
      method: "PATCH",
      body: input,
    });
  },

  /** Reintento: liquida las apuestas que sigan pendientes. */
  liquidarPartido(partidoId: string) {
    return request<ResultadoLiquidacionDTO>(`${apuestasDePartido(partidoId)}/liquidacion`, {
      method: "POST",
    });
  },
};
