"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, RefreshCw, UserRoundPlus } from "lucide-react";
import { ConversacionesList } from "@/components/features/chat/ConversacionesList";
import { ConversacionPanel } from "@/components/features/chat/ConversacionPanel";
import { NuevaConversacionForm } from "@/components/features/chat/NuevaConversacionForm";
import {
  agregarMensajes,
  esEnvioBloqueado,
  marcarNoDisponible,
} from "@/components/features/chat/chat-utils";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useChatSocket } from "@/hooks/useChatSocket";
import { chatApi, type ConversacionDTO, type MensajeDTO } from "@/lib/api/business-chat";
import { BusinessApiError } from "@/lib/api/business-torneos";
import { useAccess } from "@/lib/access";

const PAGINA = 50;

const ordenar = (lista: ConversacionDTO[]) =>
  [...lista].sort((a, b) => {
    const fecha = (c: ConversacionDTO) => new Date(c.ultimo_mensaje_en ?? c.creada_en).getTime();
    return fecha(b) - fecha(a);
  });

/**
 * HU-GH-01. Chat privado entre hinchas y jugadores: iniciar por correo,
 * mis conversaciones y mensajes en tiempo real por WebSocket.
 */
export default function MisChatsPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const access = useAccess();
  const canChat = access.hasPermission("/chat/conversaciones", "GET");
  const canIniciar = access.hasPermission("/chat/conversaciones", "POST");
  const miUserId = Number(user?.id ?? 0);

  const [conversaciones, setConversaciones] = useState<ConversacionDTO[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState<string | null>(null);
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [mensajes, setMensajes] = useState<MensajeDTO[]>([]);
  const [cargandoMensajes, setCargandoMensajes] = useState(false);
  const [errorMensajes, setErrorMensajes] = useState<string | null>(null);
  const [hayAnteriores, setHayAnteriores] = useState(false);
  const [listaCargada, setListaCargada] = useState(false);
  const seleccionadaRef = useRef<string | null>(null);
  const conversacionesRef = useRef<ConversacionDTO[]>([]);

  useEffect(() => {
    seleccionadaRef.current = seleccionadaId;
  }, [seleccionadaId]);

  useEffect(() => {
    conversacionesRef.current = conversaciones;
  }, [conversaciones]);

  const cargarLista = useCallback(async () => {
    setCargandoLista(true);
    setErrorLista(null);
    try {
      setConversaciones(ordenar(await chatApi.listar()));
      setSinPerfil(null);
      setListaCargada(true);
    } catch (caught) {
      if (caught instanceof BusinessApiError && caught.status === 403) {
        setSinPerfil(caught.message);
      } else {
        setErrorLista(caught instanceof Error ? caught.message : "No se pudieron cargar tus conversaciones.");
      }
    } finally {
      setCargandoLista(false);
    }
  }, []);

  const cargarMensajes = useCallback(async (conversacionId: string) => {
    setCargandoMensajes(true);
    setErrorMensajes(null);
    try {
      const pagina = await chatApi.historial(conversacionId, { limite: PAGINA });
      if (seleccionadaRef.current !== conversacionId) return;
      setMensajes(pagina);
      setHayAnteriores(pagina.length === PAGINA);
    } catch (caught) {
      setErrorMensajes(caught instanceof Error ? caught.message : "No se pudo cargar el historial.");
    } finally {
      setCargandoMensajes(false);
    }
  }, []);

  useEffect(() => {
    if (canChat) void cargarLista();
  }, [canChat, cargarLista]);

  useEffect(() => {
    seleccionadaRef.current = seleccionadaId;
    setMensajes([]);
    setHayAnteriores(false);
    if (seleccionadaId) void cargarMensajes(seleccionadaId);
  }, [seleccionadaId, cargarMensajes]);

  const recibirMensaje = useCallback(
    (mensaje: MensajeDTO) => {
      if (mensaje.conversacion_id === seleccionadaRef.current) {
        setMensajes((actuales) => agregarMensajes(actuales, [mensaje]));
      }
      const conocida = conversacionesRef.current.some(
        ({ id }) => id === mensaje.conversacion_id,
      );
      // Alguien nos escribió por primera vez: se recarga la lista.
      if (!conocida) {
        void cargarLista();
        return;
      }
      setConversaciones((actuales) =>
        ordenar(
          actuales.map((conversacion) =>
            conversacion.id === mensaje.conversacion_id
              ? {
                  ...conversacion,
                  ultimo_mensaje_en: mensaje.enviado_en,
                  ultimo_mensaje: {
                    contenido: mensaje.contenido,
                    enviado_en: mensaje.enviado_en,
                    remitente_user_id: mensaje.remitente_user_id,
                  },
                }
              : conversacion,
          ),
        ),
      );
    },
    [cargarLista],
  );

  const { estado, conexiones, enviar } = useChatSocket({
    enabled: canChat && !sinPerfil && listaCargada,
    onMensaje: recibirMensaje,
    onError: (error) => {
      if (error.status === 403) setSinPerfil(error.message);
      else notify(error.message, "error");
    },
  });

  // Tras reconectar se recupera lo que llegó durante el corte.
  useEffect(() => {
    if (conexiones > 1 && seleccionadaRef.current) void cargarMensajes(seleccionadaRef.current);
  }, [conexiones, cargarMensajes]);

  const iniciar = async (email: string) => {
    const conversacion = await chatApi.iniciar(email);
    const { nueva, ...dto } = conversacion;
    setConversaciones((actuales) =>
      ordenar([dto, ...actuales.filter(({ id }) => id !== dto.id)]),
    );
    setSeleccionadaId(dto.id);
    notify(
      nueva
        ? `Conversación iniciada con ${dto.participante.nombre}.`
        : `Continúas tu conversación con ${dto.participante.nombre}.`,
      "success",
    );
  };

  const cargarAnteriores = async () => {
    if (!seleccionadaId || mensajes.length === 0) return;
    setCargandoMensajes(true);
    try {
      const pagina = await chatApi.historial(seleccionadaId, {
        antes: mensajes[0].enviado_en,
        limite: PAGINA,
      });
      setMensajes((actuales) => agregarMensajes(actuales, pagina));
      setHayAnteriores(pagina.length === PAGINA);
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : "No se pudo cargar el historial.", "error");
    } finally {
      setCargandoMensajes(false);
    }
  };

  const enviarMensaje = async (contenido: string) => {
    if (!seleccionadaId) return;
    try {
      const mensaje = await enviar(seleccionadaId, contenido);
      recibirMensaje(mensaje);
    } catch (caught) {
      // CA-18: el destinatario dejó de estar disponible. La conversación pasa a
      // solo lectura al momento y conserva su historial.
      if (esEnvioBloqueado(caught)) {
        setConversaciones((actuales) => marcarNoDisponible(actuales, seleccionadaId));
        notify("Este usuario ya no está disponible: la conversación queda en solo lectura.", "error");
      }
      throw caught;
    }
  };

  const seleccionada = conversaciones.find(({ id }) => id === seleccionadaId) ?? null;

  if (sinPerfil) {
    return (
      <>
        <PageHeader eyebrow="Cuenta" title="Mis chats" />
        <Card>
          <EmptyState
            icon={<UserRoundPlus />}
            title="Completa tu perfil para chatear"
            description={sinPerfil}
            action={<LinkButton href="/completar-perfil">Elegir mi perfil</LinkButton>}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Cuenta"
        title="Mis chats"
        description="Conversa en privado y en tiempo real con otros hinchas o jugadores usando su correo."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw className="size-4" />}
            onClick={() => void cargarLista()}
          >
            Actualizar
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader
            icon={<MessageCircle />}
            title="Conversaciones"
            description="Escribe un correo para iniciar o continuar una conversación."
          />
          {canIniciar && <NuevaConversacionForm onIniciar={iniciar} />}
          <div className="border-t border-zinc-200 dark:border-zinc-800">
            {cargandoLista ? (
              <p role="status" className="px-4 py-6 text-sm text-zinc-500">
                Cargando conversaciones…
              </p>
            ) : errorLista ? (
              <p role="alert" className="px-4 py-6 text-sm text-co-red">
                {errorLista}
              </p>
            ) : (
              <ConversacionesList
                conversaciones={conversaciones}
                seleccionadaId={seleccionadaId}
                miUserId={miUserId}
                onSeleccionar={setSeleccionadaId}
              />
            )}
          </div>
        </Card>

        <Card className="overflow-hidden lg:col-span-3">
          {seleccionada ? (
            <ConversacionPanel
              conversacion={seleccionada}
              mensajes={mensajes}
              miUserId={miUserId}
              cargando={cargandoMensajes}
              error={errorMensajes}
              hayAnteriores={hayAnteriores}
              estado={estado}
              onCargarAnteriores={() => void cargarAnteriores()}
              onEnviar={enviarMensaje}
            />
          ) : (
            <EmptyState
              icon={<MessageCircle />}
              title="Elige una conversación"
              description="Selecciónala en la lista o inicia una nueva con el correo del destinatario."
            />
          )}
        </Card>
      </div>
    </>
  );
}
