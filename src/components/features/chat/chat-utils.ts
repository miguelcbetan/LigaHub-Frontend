export const LONGITUD_MAXIMA_MENSAJE = 1000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** CA-03: el correo se compara sin espacios y sin distinguir mayúsculas. */
export function normalizarCorreo(valor: string): string {
  return valor.trim().toLowerCase();
}

export function validarCorreo(valor: string): string | null {
  const correo = normalizarCorreo(valor);
  if (!correo) return "Ingresa el correo del hincha o jugador.";
  if (!EMAIL.test(correo) || correo.length > 150) return "Ingresa un correo electrónico válido.";
  return null;
}

/** CA-13: no se envían mensajes vacíos ni solo con espacios. */
export function puedeEnviar(contenido: string): boolean {
  const texto = contenido.trim();
  return texto.length > 0 && contenido.length <= LONGITUD_MAXIMA_MENSAJE;
}

const fechaHora = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
});

const hora = new Intl.DateTimeFormat("es-CO", { timeStyle: "short" });

/** CA-09: fecha y hora de envío en hora local. */
export function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? "" : fechaHora.format(fecha);
}

/** Para la lista: solo la hora si es de hoy. */
export function formatearCorto(iso: string, ahora = new Date()): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toDateString() === ahora.toDateString()
    ? hora.format(fecha)
    : fechaHora.format(fecha);
}

/** Agrega mensajes sin duplicar (el emisor también recibe su `mensaje:nuevo`). */
export function agregarMensajes<T extends { id: string; enviado_en: string }>(
  actuales: T[],
  nuevos: T[],
): T[] {
  const porId = new Map(actuales.map((mensaje) => [mensaje.id, mensaje]));
  for (const mensaje of nuevos) porId.set(mensaje.id, mensaje);
  return [...porId.values()].sort(
    (a, b) => new Date(a.enviado_en).getTime() - new Date(b.enviado_en).getTime(),
  );
}

/** CA-18: el servidor responde 409 cuando el destinatario dejó de estar disponible. */
export function esEnvioBloqueado(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status: unknown }).status === 409
  );
}

/** Deja la conversación en solo lectura sin perder su historial. */
export function marcarNoDisponible<
  T extends { id: string; participante: { disponible: boolean } },
>(conversaciones: T[], conversacionId: string): T[] {
  return conversaciones.map((conversacion) =>
    conversacion.id === conversacionId
      ? { ...conversacion, participante: { ...conversacion.participante, disponible: false } }
      : conversacion,
  );
}
