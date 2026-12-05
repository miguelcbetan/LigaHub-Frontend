import type { TipoMetodoPago } from "./business-aficionados";
import { request } from "./business-torneos";

/** HU-GC-10: método de pago del catálogo (Visa, Nequi, PSE...). */
export interface MetodoPagoDTO {
  id: string;
  nombre: string;
  tipo: TipoMetodoPago;
  activo: boolean;
  /** Registros de aficionados que lo usan: si es > 0 solo se puede desactivar. */
  total_registros: number;
}

export interface MetodoPagoInput {
  nombre: string;
  tipo: TipoMetodoPago;
  activo?: boolean;
}

const BASE = "/api/business/metodos-pago";
const recurso = (id: string) => `${BASE}/${encodeURIComponent(id)}`;

export const businessMetodosPagoApi = {
  findAll() {
    return request<MetodoPagoDTO[]>(BASE);
  },

  findOne(id: string) {
    return request<MetodoPagoDTO>(recurso(id));
  },

  create(input: MetodoPagoInput) {
    return request<MetodoPagoDTO>(BASE, { method: "POST", body: input });
  },

  update(id: string, input: Partial<MetodoPagoInput>) {
    return request<MetodoPagoDTO>(recurso(id), { method: "PATCH", body: input });
  },

  remove(id: string) {
    return request<{ message: string }>(recurso(id), { method: "DELETE" });
  },
};
