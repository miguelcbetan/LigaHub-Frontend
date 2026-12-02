"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useAccess } from "@/lib/access";
import { miAficionadoApi } from "@/lib/api/business-aficionados";
import { BusinessApiError } from "@/lib/api/business-torneos";

export function RecuperarAficionadoForm({ onRecuperado }: { onRecuperado: () => Promise<void> }) {
  const access = useAccess();
  const solicitar = access.hasPermission("/aficionados/me/vinculacion/solicitudes", "POST");
  const confirmar = access.hasPermission("/aficionados/me/vinculacion/confirmaciones", "POST");
  const [documento, setDocumento] = useState("");
  const [clave, setClave] = useState("");
  const [esperando, setEsperando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const campoClave = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!esperando) return;
    const timer = window.setTimeout(() => setEsperando(false), 60_000);
    return () => window.clearTimeout(timer);
  }, [esperando]);

  async function pedirClave(event: FormEvent) {
    event.preventDefault();
    if (ocupado || esperando || !documento.trim()) return;
    setOcupado(true);
    setError("");
    setAviso("");
    try {
      const respuesta = await miAficionadoApi.solicitarVinculacion(documento.trim());
      setClave("");
      setAviso(respuesta.message);
      setEsperando(true);
      campoClave.current?.focus();
    } catch (caught) {
      if (caught instanceof BusinessApiError && caught.status === 429) setEsperando(true);
      setError(caught instanceof Error ? caught.message : "No se pudo solicitar la clave.");
    } finally {
      setOcupado(false);
    }
  }

  async function recuperar(event: FormEvent) {
    event.preventDefault();
    if (ocupado || !clave.trim()) return;
    setOcupado(true);
    setError("");
    try {
      try {
        await miAficionadoApi.confirmarVinculacion(clave.trim());
      } catch (caught) {
        // Una respuesta perdida puede corresponder a una vinculación ya confirmada.
        if (!(caught instanceof BusinessApiError) || (caught.status > 0 && caught.status < 500)) throw caught;
        await miAficionadoApi.findMine().catch(() => { throw caught; });
      }
      setClave("");
      await onRecuperado();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo recuperar el perfil.");
    } finally {
      setOcupado(false);
    }
  }

  if (!confirmar) return null;
  return (
    <details className="border-b border-zinc-200 p-5 dark:border-zinc-800">
      <summary className="cursor-pointer font-medium">Recuperar mi perfil de aficionado</summary>
      {solicitar && (
        <form onSubmit={pedirClave} className="mt-4 space-y-3">
          <Input label="Documento del perfil registrado" maxLength={20} required value={documento}
            onChange={(event) => setDocumento(event.target.value)}
            hint="Enviaremos una clave al correo que figura en ese perfil." />
          <Button type="submit" variant="secondary" disabled={ocupado || esperando || !documento.trim()}>
            {esperando ? "Espera un minuto para reenviar" : aviso ? "Reenviar clave" : "Solicitar clave"}
          </Button>
        </form>
      )}
      {aviso && <p role="status" className="mt-3 text-sm">{aviso}</p>}
      <form onSubmit={recuperar} className="mt-4 space-y-3">
        <Input label="Clave recibida por correo" ref={campoClave} autoComplete="one-time-code"
          autoCapitalize="none" spellCheck={false} required value={clave}
          onChange={(event) => setClave(event.target.value)} />
        <Button type="submit" disabled={ocupado || !clave.trim()}>Confirmar vinculación</Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-co-red">{error}</p>}
    </details>
  );
}
