"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { miAficionadoApi, type MiPagoDTO } from "@/lib/api/business-aficionados";

/** Cada cuánto se consulta el pago mientras ePayco no lo confirma. */
export const INTERVALO_CONSULTA_MS = 3000;
/** Consultas antes de dejar de esperar (unos 2 minutos). */
export const MAX_CONSULTAS = 40;

/**
 * HU-GE-04: consulta el pago en Business hasta que ePayco lo confirme
 * (APROBADO, RECHAZADO, FALLIDO o EXPIRADO) o se agoten los intentos.
 */
export function usePagoEpayco(id: string) {
  const [pago, setPago] = useState<MiPagoDTO | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intentos, setIntentos] = useState(0);
  const [ronda, setRonda] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let activo = true;
    let consultas = 0;

    const consultar = async () => {
      try {
        const actual = await miAficionadoApi.miPago(id);
        if (!activo) return;
        consultas += 1;
        setPago(actual);
        setIntentos(consultas);
        setError(null);
        if (actual.estado === "PENDIENTE" && consultas < MAX_CONSULTAS) {
          timer.current = setTimeout(() => void consultar(), INTERVALO_CONSULTA_MS);
        }
      } catch (caught) {
        if (activo) setError(caught);
      }
    };

    void consultar();
    return () => {
      activo = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [id, ronda]);

  const reintentar = useCallback(() => {
    setIntentos(0);
    setRonda((valor) => valor + 1);
  }, []);

  const pendiente = pago?.estado === "PENDIENTE";
  const agotado = pendiente && intentos >= MAX_CONSULTAS;
  return { pago, error, esperando: pendiente && !agotado, agotado, reintentar };
}
