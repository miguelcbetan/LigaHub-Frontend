import { request } from "./business-torneos";

export type EstadoPelota = "NUEVA" | "USADA" | "DESGASTADA";

export interface PelotaDTO {
  id: string;
  marca: string;
  modelo: string;
  talla: number;
  estado: EstadoPelota;
  partido_id: string | null;
}

export interface PelotaInput {
  marca: string;
  modelo: string;
  talla: number;
  estado?: EstadoPelota;
  partido_id?: string | null;
}

const BASE = "/api/business/pelotas";
const pelotaUrl = (id: string) => `${BASE}/${encodeURIComponent(id)}`;

export const businessPelotasApi = {
  findAll() {
    return request<PelotaDTO[]>(BASE);
  },

  findOne(id: string) {
    return request<PelotaDTO>(pelotaUrl(id));
  },

  create(input: PelotaInput) {
    return request<PelotaDTO>(BASE, { method: "POST", body: input });
  },

  update(id: string, input: Partial<PelotaInput>) {
    return request<PelotaDTO>(pelotaUrl(id), { method: "PATCH", body: input });
  },

  remove(id: string) {
    return request<void>(pelotaUrl(id), { method: "DELETE" });
  },
};