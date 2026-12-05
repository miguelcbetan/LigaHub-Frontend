import { request } from "./business-torneos";

/** Equipo que sigue el aficionado (fila de aficionados_equipos). */
export interface EquipoAsociadoDTO {
  asociacion_id: string;
  equipo_id: string;
  nombre: string;
  activo: boolean;
}

export interface EquipoDisponibleDTO {
  id: string;
  nombre: string;
}

export interface MiAficionadoDTO {
  id: string;
  user_id: number;
  nombre: string;
  documento: string;
  email: string;
  telefono: string | null;
  equipos: EquipoAsociadoDTO[];
}

export interface ConvertirseAficionadoInput {
  nombre: string;
  documento: string;
  email: string;
  telefono?: string;
  equipo_ids: string[];
}

/** Aficionado que sigue un equipo, visto por el administrador deportivo. */
export interface AficionadoDeEquipoDTO {
  asociacion_id: string;
  aficionado_id: string;
  nombre: string;
  email: string;
  telefono: string | null;
}

export type TipoMetodoPago =
  | "TARJETA_CREDITO"
  | "TARJETA_DEBITO"
  | "BILLETERA_DIGITAL"
  | "PSE"
  | "EFECTIVO";

export type EstadoMetodoPago = "ACTIVO" | "INACTIVO";

export interface MiMetodoPagoDTO {
  id: string;
  referencia: string;
  fecha_registro: string;
  predeterminado: boolean;
  estado: EstadoMetodoPago;
  metodo_pago_id: string;
  metodo_pago_nombre: string;
  metodo_pago_tipo: TipoMetodoPago;
  /** HU-GC-10: false si el administrador desactivó el método en el catálogo. */
  metodo_pago_activo: boolean;
  tiene_apuestas: boolean;
}

export interface MiMetodoPagoInput {
  metodo_pago_id: string;
  referencia: string;
  predeterminado?: boolean;
}

export interface MiMetodoPagoUpdate {
  referencia?: string;
  predeterminado?: boolean;
  estado?: EstadoMetodoPago;
}

export interface MetodoPagoDisponibleDTO {
  id: string;
  nombre: string;
  tipo: TipoMetodoPago;
}

/* ---------- HU-C: boletas y apuestas del aficionado ---------- */

export type EstadoPartidoResumen = "PROGRAMADO" | "EN_JUEGO" | "FINALIZADO" | "CANCELADO";
/** PENDIENTE_PAGO: reserva el cupo hasta que ePayco confirme el pago (HU-GE-04). */
export type EstadoBoleta = "PENDIENTE_PAGO" | "ACTIVA" | "USADA" | "ANULADA";
export type EstadoPago = "PENDIENTE" | "APROBADO" | "RECHAZADO" | "FALLIDO" | "EXPIRADO";
export type Pronostico = "LOCAL" | "EMPATE" | "VISITANTE";
export type EstadoApuesta = "PENDIENTE" | "GANADA" | "PERDIDA" | "ANULADA";
/** HU-GC-11: por qué quedó anulada una apuesta. */
export type MotivoAnulacionApuesta = "CANCELADA_POR_AFICIONADO" | "PARTIDO_CANCELADO";
export type CuotasDTO = Record<Pronostico, number>;

export interface PartidoResumenDTO {
  id: string;
  fecha_hora: string;
  estado: EstadoPartidoResumen;
  equipo_local_nombre: string | null;
  equipo_visitante_nombre: string | null;
}

export interface LocalidadDisponibleDTO {
  id: string;
  nombre: string;
  precio: number;
  capacidad: number;
  disponibles: number;
}

export interface PartidoDisponibleDTO extends PartidoResumenDTO {
  /** HU-GE-04: solo se venden boletos si el administrador la habilitó. */
  venta_habilitada: boolean;
  escenario_id: string | null;
  escenario_nombre: string | null;
  localidades: LocalidadDisponibleDTO[];
}

/** HU-GC-11: partido abierto a apuestas con sus cuotas vigentes. */
export interface PartidoApostableDTO extends PartidoResumenDTO {
  cuotas: CuotasDTO;
}

export interface MiBoletaDTO {
  id: string;
  fecha_compra: string;
  precio: number;
  estado: EstadoBoleta;
  partido: PartidoResumenDTO;
  escenario_nombre: string | null;
  localidad_id: string;
  localidad_nombre: string;
}

/** HU-GE-04: pago de una boleta en ePayco. */
export interface MiPagoResumenDTO {
  id: string;
  estado: EstadoPago;
  monto: number;
  moneda: string;
  ref_payco: string | null;
  respuesta: string | null;
  fecha_creacion: string;
  fecha_vencimiento: string;
  fecha_confirmacion: string | null;
}

export interface MiPagoDTO extends MiPagoResumenDTO {
  boleta: MiBoletaDTO;
}

/** Boleta reservada y la sesión de ePayco para pagarla. */
export interface CompraBoletaDTO {
  boleta: MiBoletaDTO;
  pago: MiPagoResumenDTO;
  checkout: { session_id: string; test: boolean };
}

export interface MiApuestaDTO {
  id: string;
  fecha_apuesta: string;
  monto: number;
  pronostico: Pronostico;
  cuota: number;
  ganancia_potencial: number;
  estado: EstadoApuesta;
  /** Pagado (ganada: monto × cuota, perdida: 0) o devuelto (anulada); null si está pendiente. */
  valor_liquidado: number | null;
  fecha_liquidacion: string | null;
  motivo_anulacion: MotivoAnulacionApuesta | null;
  /** Pendiente y con el partido sin iniciar. */
  cancelable: boolean;
  partido: PartidoResumenDTO;
  metodo_pago_aficionado_id: string;
  metodo_pago_referencia: string;
  metodo_pago_nombre: string | null;
}

/** La cuota, el estado y el aficionado los fija el servidor. */
export interface MiApuestaInput {
  partido_id: string;
  pronostico: Pronostico;
  monto: number;
  metodo_pago_aficionado_id: string;
  /** Cuota que vio el aficionado; si cambió, el servidor responde 409. */
  cuota_vista?: number;
}

/** HU-GC-11: totales de las apuestas del aficionado de la sesión. */
export interface ResumenApuestasDTO {
  total_apuestas: number;
  pendientes: number;
  ganadas: number;
  perdidas: number;
  anuladas: number;
  total_apostado: number;
  total_pagado: number;
  /** Lo pagado por las apuestas ganadas menos lo apostado en ellas. */
  ganancia_neta: number;
}

const ME = "/api/business/aficionados/me";
const MIS_METODOS = ME + "/metodos-pago";

/** HU-GE-05: el usuario se identifica por su token; nunca se envía su id. */
export const miAficionadoApi = {
  findMine() {
    return request<MiAficionadoDTO>(ME);
  },

  solicitarVinculacion(documento: string) {
    return request<{ message: string }>(ME + "/vinculacion/solicitudes", {
      method: "POST", body: { documento },
    });
  },

  confirmarVinculacion(clave: string) {
    return request<MiAficionadoDTO>(ME + "/vinculacion/confirmaciones", {
      method: "POST", body: { clave },
    });
  },

  convertirse(input: ConvertirseAficionadoInput) {
    return request<MiAficionadoDTO>(ME, { method: "POST", body: input });
  },

  findEquiposDisponibles() {
    return request<EquipoDisponibleDTO[]>(`${ME}/equipos-disponibles`);
  },

  asociarEquipo(equipoId: string) {
    return request<EquipoAsociadoDTO>(`${ME}/equipos`, {
      method: "POST",
      body: { equipo_id: equipoId },
    });
  },

  misMetodosPago() {
    return request<MiMetodoPagoDTO[]>(MIS_METODOS);
  },

  registrarMetodoPago(input: MiMetodoPagoInput) {
    return request<MiMetodoPagoDTO>(MIS_METODOS, { method: "POST", body: input });
  },

  actualizarMetodoPago(id: string, input: MiMetodoPagoUpdate) {
    return request<MiMetodoPagoDTO>(MIS_METODOS + "/" + encodeURIComponent(id), {
      method: "PATCH",
      body: input,
    });
  },

  eliminarMetodoPago(id: string) {
    return request<{ message: string }>(MIS_METODOS + "/" + encodeURIComponent(id), {
      method: "DELETE",
    });
  },

  metodosPagoDisponibles() {
    return request<MetodoPagoDisponibleDTO[]>(MIS_METODOS + "-disponibles");
  },

  retirarEquipo(equipoId: string) {
    return request<{ message: string }>(`${ME}/equipos/${encodeURIComponent(equipoId)}`, {
      method: "DELETE",
    });
  },

  partidosDisponibles() {
    return request<PartidoDisponibleDTO[]>(`${ME}/partidos-disponibles`);
  },

  misBoletas() {
    return request<MiBoletaDTO[]>(`${ME}/boletas`);
  },

  /**
   * Reserva la boleta y crea la sesión de pago en ePayco (HU-GE-04). El
   * precio lo fija el servidor; la boleta queda activa cuando ePayco confirma.
   */
  comprarBoleta(input: { partido_id: string; localidad_id: string }) {
    return request<CompraBoletaDTO>(`${ME}/boletas`, { method: "POST", body: input });
  },

  miPago(id: string) {
    return request<MiPagoDTO>(`${ME}/pagos/${encodeURIComponent(id)}`);
  },

  misApuestas() {
    return request<MiApuestaDTO[]>(`${ME}/apuestas`);
  },

  /** HU-GC-11: partidos habilitados para apostar que aún no inician. */
  partidosApostables() {
    return request<PartidoApostableDTO[]>(`${ME}/partidos-apostables`);
  },

  apostar(input: MiApuestaInput) {
    return request<MiApuestaDTO>(`${ME}/apuestas`, { method: "POST", body: input });
  },

  /** Cancela la apuesta (queda anulada y se devuelve el monto). */
  cancelarApuesta(id: string) {
    return request<MiApuestaDTO>(`${ME}/apuestas/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  resumenApuestas() {
    return request<ResumenApuestasDTO>(`${ME}/apuestas/resumen`);
  },
};

export const equipoAficionadosApi = {
  findByEquipo(equipoId: string) {
    return request<AficionadoDeEquipoDTO[]>(
      `/api/business/equipos/${encodeURIComponent(equipoId)}/aficionados`,
    );
  },
};
