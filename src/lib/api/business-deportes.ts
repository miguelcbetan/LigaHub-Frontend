import { request } from "./business-torneos";

export const PLANTILLAS_CANCHA = ["FUTBOL", "BALONCESTO", "TENIS"] as const;
export type PlantillaCancha = (typeof PLANTILLAS_CANCHA)[number];

export interface DeporteDTO {
  id: string;
  nombre: string;
  descripcion: string;
  plantilla_cancha?: string | null;
  deporte_padre_id: string | null;
}

export interface DeporteInput {
  nombre: string;
  descripcion: string;
  plantilla_cancha: PlantillaCancha;
  deporte_padre_id?: string | null;
}

export function esPlantillaCancha(value: unknown): value is PlantillaCancha {
  return PLANTILLAS_CANCHA.some((plantilla) => plantilla === value);
}

const deporteUrl = (id: string) =>
  `/api/business/deportes/${encodeURIComponent(id)}`;

export const businessDeportesApi = {
  findAll() {
    return request<DeporteDTO[]>("/api/business/deportes");
  },

  create(input: DeporteInput) {
    return request<DeporteDTO>("/api/business/deportes", {
      method: "POST",
      body: input,
    });
  },

  update(id: string, input: Partial<DeporteInput>) {
    return request<DeporteDTO>(deporteUrl(id), { method: "PATCH", body: input });
  },

  remove(id: string) {
    return request<void>(deporteUrl(id), { method: "DELETE" });
  },
};
