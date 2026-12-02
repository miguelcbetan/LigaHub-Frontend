"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Heart, MessageCircle, Shirt } from "lucide-react";
import { ConvertirseAficionadoForm } from "@/components/features/aficionados/ConvertirseAficionadoForm";
import { RecuperarAficionadoForm } from "@/components/features/aficionados/RecuperarAficionadoForm";
import { ConvertirseJugadorForm } from "@/components/features/perfiles/ConvertirseJugadorForm";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { miAficionadoApi, type EquipoDisponibleDTO } from "@/lib/api/business-aficionados";
import { misPerfilesApi, tienePerfil, type PerfilesDTO } from "@/lib/api/business-perfiles";
import { useAccess } from "@/lib/access";

/**
 * HU-GH-01 (CA-15 a CA-17). Una misma cuenta elige entrar como hincha, como
 * jugador o como ambos, sin crear otra cuenta.
 */
export default function CompletarPerfilPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const access = useAccess();
  const canHincha = access.hasPermission("/aficionados/me", "POST");
  const canJugador = access.hasPermission("/jugadores/me", "POST");
  const canChat = access.hasPermission("/chat/conversaciones", "GET");

  const [perfiles, setPerfiles] = useState<PerfilesDTO | null>(null);
  const [equipos, setEquipos] = useState<EquipoDisponibleDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mios, disponibles] = await Promise.all([
        misPerfilesApi.misPerfiles(),
        canHincha ? miAficionadoApi.findEquiposDisponibles() : Promise.resolve([]),
      ]);
      setPerfiles(mios);
      setEquipos(disponibles);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudieron cargar tus perfiles.");
    } finally {
      setLoading(false);
    }
  }, [canHincha]);

  useEffect(() => {
    void load();
  }, [load]);

  const conPerfil = perfiles ? tienePerfil(perfiles) : false;

  return (
    <>
      <PageHeader
        eyebrow="Cuenta"
        title={conPerfil ? "Mis perfiles" : "¿Cómo quieres participar?"}
        description="Con una sola cuenta puedes ser hincha, jugador o ambos. Puedes añadir el otro perfil cuando quieras."
        actions={
          conPerfil && canChat ? (
            <LinkButton href="/mis-chats" leftIcon={<MessageCircle className="size-4" />}>
              Ir a Mis chats
            </LinkButton>
          ) : undefined
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-co-red/30 bg-co-red/10 px-4 py-3 text-sm text-co-red">
          {error}
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm text-zinc-500">
          Cargando tus perfiles…
        </p>
      )}

      {!loading && perfiles && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <CardHeader
              icon={<Heart />}
              title="Entrar como hincha"
              description="Sigue a tus equipos, compra boletos y chatea con otros hinchas y jugadores."
              action={perfiles.aficionado ? <Badge tone="success">Ya eres hincha</Badge> : undefined}
            />
            {!perfiles.aficionado && <RecuperarAficionadoForm onRecuperado={load} />}
            {perfiles.aficionado ? (
              <div className="flex items-center justify-between gap-3 p-5 text-sm">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-co-blue dark:text-co-yellow" />
                  Registrado como {perfiles.aficionado.nombre}
                </span>
                <LinkButton href="/mis-equipos" variant="secondary" size="sm">
                  Mis equipos
                </LinkButton>
              </div>
            ) : canHincha ? (
              <ConvertirseAficionadoForm
                equipos={equipos}
                nombreInicial={user?.name ?? ""}
                emailInicial={user?.email ?? ""}
                onSubmit={async (input) => {
                  await miAficionadoApi.convertirse(input);
                  notify("¡Ya eres hincha!");
                  await load();
                }}
              />
            ) : (
              <p className="p-5 text-sm text-zinc-500">No tienes permiso para registrarte como hincha.</p>
            )}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              icon={<Shirt />}
              title="Entrar como jugador"
              description="Completa tu perfil deportivo. El administrador deportivo gestiona tus equipos."
              action={
                perfiles.jugador ? (
                  <Badge tone={perfiles.jugador.activo ? "success" : "neutral"}>
                    {perfiles.jugador.activo ? "Ya eres jugador" : "Jugador inactivo"}
                  </Badge>
                ) : undefined
              }
            />
            {perfiles.jugador ? (
              <p className="flex items-center gap-2 p-5 text-sm">
                <CheckCircle2 className="size-4 text-co-blue dark:text-co-yellow" />
                Tu perfil de jugador está registrado con esta misma cuenta.
              </p>
            ) : canJugador ? (
              <ConvertirseJugadorForm
                onSubmit={async (input) => {
                  await misPerfilesApi.convertirseJugador(input);
                  notify("¡Ya eres jugador!");
                  await load();
                }}
              />
            ) : (
              <p className="p-5 text-sm text-zinc-500">No tienes permiso para registrarte como jugador.</p>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
