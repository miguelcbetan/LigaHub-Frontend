import { businessPelotasApi } from "@/lib/api/business-pelotas";
import { describeError } from "@/lib/api/http";

export async function cambiarPelotaAsignada(
  partidoId: string,
  pelotaActualId: string | null,
  pelotaNuevaId: string | null,
) {
  if (pelotaActualId === pelotaNuevaId) {
    return { desasignada: null, asignada: null };
  }

  const desasignada = pelotaActualId
    ? await businessPelotasApi.update(pelotaActualId, { partido_id: null })
    : null;

  try {
    const asignada = pelotaNuevaId
      ? await businessPelotasApi.update(pelotaNuevaId, { partido_id: partidoId })
      : null;
    return { desasignada, asignada };
  } catch (error) {
    if (desasignada) {
      try {
        await businessPelotasApi.update(desasignada.id, { partido_id: partidoId });
      } catch (rollbackError) {
        throw new Error(
          `${describeError(error, "No se pudo asignar la nueva pelota.")} Además, tampoco se pudo restaurar la asignación anterior: ${describeError(rollbackError, "error inesperado.")}`,
        );
      }
    }
    throw error;
  }
}
