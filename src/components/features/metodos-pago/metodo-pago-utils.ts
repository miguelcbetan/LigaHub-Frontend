import type { EstadoMetodoPago, TipoMetodoPago } from "@/lib/api/business-aficionados";

export const MAX_REFERENCIA = 30;

export const TIPO_METODO_LABEL: Record<TipoMetodoPago, string> = {
  TARJETA_CREDITO: "Tarjeta de crédito",
  TARJETA_DEBITO: "Tarjeta de débito",
  BILLETERA_DIGITAL: "Billetera digital",
  PSE: "PSE",
  EFECTIVO: "Efectivo",
};

export const ESTADO_METODO_LABEL: Record<EstadoMetodoPago, string> = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
};

export const ESTADOS_METODO: { value: EstadoMetodoPago; label: string }[] = [
  { value: "ACTIVO", label: ESTADO_METODO_LABEL.ACTIVO },
  { value: "INACTIVO", label: ESTADO_METODO_LABEL.INACTIVO },
];

const FORMATO_TARJETA = /^\*{4} ?\d{4}$/;

export const REFERENCIA_POR_TIPO: Record<TipoMetodoPago, { placeholder: string; obligatoria: boolean }> = {
  TARJETA_CREDITO: { placeholder: "**** 4242", obligatoria: true },
  TARJETA_DEBITO: { placeholder: "**** 4242", obligatoria: true },
  BILLETERA_DIGITAL: { placeholder: "Nequi ***1234", obligatoria: true },
  PSE: { placeholder: "Bancolombia ***123", obligatoria: true },
  EFECTIVO: { placeholder: "Opcional", obligatoria: false },
};

/**
 * Valida la referencia enmascarada. Si se conoce el tipo de método de pago,
 * aplica además sus datos obligatorios (misma regla que el backend).
 */
export function validarReferencia(value: string, tipo?: TipoMetodoPago): string | undefined {
  const referencia = value.trim();
  const obligatoria = tipo ? REFERENCIA_POR_TIPO[tipo].obligatoria : true;
  if (!referencia) return obligatoria ? "Ingresa una referencia enmascarada." : undefined;
  if ([...referencia].length > MAX_REFERENCIA) return "Usa un máximo de 30 caracteres.";
  if (/\d{5}/.test(referencia) || /^\d{4}(?:[ -]+\d{4}){2,3}$/.test(referencia)) {
    return "Usa una referencia enmascarada, por ejemplo **** 4242.";
  }
  if ((tipo === "TARJETA_CREDITO" || tipo === "TARJETA_DEBITO") && !FORMATO_TARJETA.test(referencia)) {
    return "Para tarjetas usa el formato **** 1234 (últimos 4 dígitos).";
  }
}
