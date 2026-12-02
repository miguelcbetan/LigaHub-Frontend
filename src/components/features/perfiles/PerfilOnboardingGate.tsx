"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { misPerfilesApi, tienePerfil } from "@/lib/api/business-perfiles";
import { useAccess } from "@/lib/access";

export const RUTA_COMPLETAR_PERFIL = "/completar-perfil";

/**
 * HU-GH-01 (CA-15). Tras iniciar sesión, una cuenta que puede elegir perfil
 * (USUARIO INICIAL) y todavía no es hincha ni jugador se lleva a elegir cómo
 * participar. Se comprueba una vez por usuario y nunca redirige si la
 * consulta falla.
 */
export function PerfilOnboardingGate() {
  const { user } = useAuth();
  const access = useAccess();
  const router = useRouter();
  const pathname = usePathname();
  const puedeElegir = access.hasPermission("/perfiles/me", "GET");
  const userId = user?.id ?? null;

  const revisado = useRef<string | null>(null);
  const usuarioActual = useRef<string | null>(userId);
  const rutaActual = useRef(pathname);
  const montado = useRef(false);

  useEffect(() => {
    usuarioActual.current = userId;
    rutaActual.current = pathname;
  });

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // Depende del id y no del objeto `user`: el contexto lo recrea al
  // refrescar la sesión, y eso no debe cancelar la consulta en curso.
  useEffect(() => {
    if (!userId || !puedeElegir || revisado.current === userId) return;
    revisado.current = userId;
    if (pathname === RUTA_COMPLETAR_PERFIL) return;

    misPerfilesApi
      .misPerfiles()
      .then((perfiles) => {
        const sigueIgual = montado.current && usuarioActual.current === userId;
        if (sigueIgual && !tienePerfil(perfiles) && rutaActual.current !== RUTA_COMPLETAR_PERFIL) {
          router.replace(RUTA_COMPLETAR_PERFIL);
        }
      })
      .catch(() => {
        // Sin respuesta no se redirige: la persona sigue donde estaba.
      });
  }, [userId, puedeElegir, pathname, router]);

  return null;
}
