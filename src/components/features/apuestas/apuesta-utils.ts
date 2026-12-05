import type {
  EstadoApuesta,
  MotivoAnulacionApuesta,
  Pronostico,
} from "@/lib/api/business-aficionados";

type BadgeTone = "neutral" | "blue" | "yellow" | "red" | "success";

export const PRONOSTICOS: Pronostico[] = ["LOCAL", "EMPATE", "VISITANTE"];

export const PRONOSTICO_LABEL: Record<Pronostico, string> = {
  LOCAL: "Gana local",
  EMPATE: "Empate",
  VISITANTE: "Gana visitante",
};

export const ESTADO_APUESTA_LABEL: Record<EstadoApuesta, string> = {
  PENDIENTE: "Pendiente",
  GANADA: "Ganada",
  PERDIDA: "Perdida",
  ANULADA: "Anulada",
};

export const ESTADO_APUESTA_TONE: Record<EstadoApuesta, BadgeTone> = {
  PENDIENTE: "yellow",
  GANADA: "success",
  PERDIDA: "neutral",
  ANULADA: "red",
};

export const MOTIVO_ANULACION_LABEL: Record<MotivoAnulacionApuesta, string> = {
  CANCELADA_POR_AFICIONADO: "Cancelada por ti antes del partido",
  PARTIDO_CANCELADO: "El partido fue cancelado",
};

/** HU-GC-11: valor permitido por apuesta, igual que en el servidor. */
export const MONTO_MINIMO_APUESTA = 10_000;
export const MONTO_MAXIMO_APUESTA = 1_000_000;

/** HU-GC-11: rango de cuotas que el administrador puede fijar. */
export const CUOTA_MINIMA = 1.01;
export const CUOTA_MAXIMA = 50;

/**
 * Cuotas fijas del servidor: se usan si el administrador habilita las
 * apuestas de un partido sin definir las suyas.
 */
export const CUOTAS_POR_DEFECTO: Record<Pronostico, number> = {
  LOCAL: 2,
  EMPATE: 3,
  VISITANTE: 2.5,
};

/** Número con hasta 2 decimales. */
function esDecimal(valor: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(valor.trim());
}

/** Monto entre 10.000 y 1.000.000 con hasta 2 decimales. */
export function esMontoValido(valor: string): boolean {
  const monto = Number(valor);
  return esDecimal(valor) && monto >= MONTO_MINIMO_APUESTA && monto <= MONTO_MAXIMO_APUESTA;
}

/** Cuota entre 1,01 y 50 con hasta 2 decimales. */
export function esCuotaValida(valor: string): boolean {
  const cuota = Number(valor);
  return esDecimal(valor) && cuota >= CUOTA_MINIMA && cuota <= CUOTA_MAXIMA;
}

export function gananciaPotencial(monto: number, cuota: number): number {
  return Math.round(monto * cuota * 100) / 100;
}

/** "Pagado" para ganadas/perdidas y "Devuelto" para anuladas. */
export function etiquetaLiquidacion(estado: EstadoApuesta): string {
  return estado === "ANULADA" ? "Devuelto" : "Pagado";
}
