import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (...args: unknown[]) => void;

const fake = vi.hoisted(() => {
  const state = {
    token: "token-ana" as string | null,
    sockets: [] as Array<{
      token: string;
      connected: boolean;
      handlers: Map<string, Handler>;
      emitted: unknown[][];
      on: (evento: string, handler: Handler) => void;
      timeout: (ms: number) => { emit: (...args: unknown[]) => void };
      removeAllListeners: () => void;
      disconnect: ReturnType<typeof vi.fn>;
      fire: (evento: string, ...args: unknown[]) => void;
    }>,
  };
  return state;
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ token: fake.token }),
}));

vi.mock("@/lib/realtime/chat-socket", () => ({
  createChatSocket: (token: string) => {
    const handlers = new Map<string, Handler>();
    const socket = {
      token,
      connected: false,
      handlers,
      emitted: [] as unknown[][],
      on: (evento: string, handler: Handler) => handlers.set(evento, handler),
      timeout: () => ({ emit: (...args: unknown[]) => socket.emitted.push(args) }),
      removeAllListeners: () => handlers.clear(),
      disconnect: vi.fn(),
      fire: (evento: string, ...args: unknown[]) => {
        if (evento === "connect") socket.connected = true;
        handlers.get(evento)?.(...args);
      },
    };
    fake.sockets.push(socket);
    return socket;
  },
}));

import { ChatSocketError, useChatSocket } from "./useChatSocket";

const mensaje = {
  id: "m1",
  conversacion_id: "c1",
  remitente_user_id: 42,
  remitente_nombre: "Ana",
  contenido: "hola",
  enviado_en: "2026-12-01T10:00:00Z",
};

describe("useChatSocket (HU-GH-01, CA-08)", () => {
  beforeEach(() => {
    fake.token = "token-ana";
    fake.sockets.length = 0;
  });
  afterEach(() => vi.clearAllMocks());

  it("se conecta con el token de la sesión y recibe mensajes nuevos", () => {
    const onMensaje = vi.fn();
    const { result } = renderHook(() => useChatSocket({ enabled: true, onMensaje }));

    expect(fake.sockets).toHaveLength(1);
    expect(fake.sockets[0].token).toBe("token-ana");
    expect(result.current.estado).toBe("conectando");

    act(() => fake.sockets[0].fire("connect"));
    expect(result.current.estado).toBe("conectado");
    expect(result.current.conexiones).toBe(1);

    act(() => fake.sockets[0].fire("mensaje:nuevo", mensaje));
    expect(onMensaje).toHaveBeenCalledWith(mensaje);
  });

  it("no se conecta sin permiso o sin sesión, y se desconecta al cerrar sesión (FR-016)", () => {
    const { rerender, unmount } = renderHook(({ enabled }) => useChatSocket({ enabled }), {
      initialProps: { enabled: false },
    });
    expect(fake.sockets).toHaveLength(0);

    rerender({ enabled: true });
    expect(fake.sockets).toHaveLength(1);

    fake.token = null;
    rerender({ enabled: true });
    expect(fake.sockets[0].disconnect).toHaveBeenCalled();
    expect(fake.sockets).toHaveLength(1);
    unmount();
  });

  it("resuelve el envío solo con la confirmación del servidor", async () => {
    const { result } = renderHook(() => useChatSocket({ enabled: true }));
    act(() => fake.sockets[0].fire("connect"));

    const ok = result.current.enviar("c1", "hola");
    const [evento, payload, ack] = fake.sockets[0].emitted[0] as [string, unknown, (e: unknown, r: unknown) => void];
    expect(evento).toBe("mensaje:enviar");
    expect(payload).toEqual({ conversacion_id: "c1", contenido: "hola" });
    ack(null, { ok: true, mensaje });
    await expect(ok).resolves.toEqual(mensaje);

    const fallo = result.current.enviar("c1", " ");
    const [, , ackFallo] = fake.sockets[0].emitted[1] as [string, unknown, (e: unknown, r: unknown) => void];
    ackFallo(null, { ok: false, status: 400, message: "El mensaje no puede estar vacío" });
    await expect(fallo).rejects.toEqual(new ChatSocketError(400, "El mensaje no puede estar vacío"));
  });

  it("rechaza el envío si no hay conexión", async () => {
    const { result } = renderHook(() => useChatSocket({ enabled: true }));

    await expect(result.current.enviar("c1", "hola")).rejects.toBeInstanceOf(ChatSocketError);
    expect(fake.sockets[0].emitted).toHaveLength(0);
  });

  it("informa el rechazo de la conexión por el servidor (sin perfil o sin sesión)", () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useChatSocket({ enabled: true, onError }));

    act(() =>
      fake.sockets[0].fire(
        "connect_error",
        Object.assign(new Error("sin perfil"), { data: { status: 403, message: "sin perfil" } }),
      ),
    );
    expect(onError).toHaveBeenCalledWith({ status: 403, message: "sin perfil" });
    expect(result.current.estado).toBe("desconectado");

    act(() => fake.sockets[0].fire("connect_error", new Error("xhr poll error")));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("informa los errores del servidor", () => {
    const onError = vi.fn();
    renderHook(() => useChatSocket({ enabled: true, onError }));

    act(() => fake.sockets[0].fire("chat:error", { status: 403, message: "sin perfil" }));
    expect(onError).toHaveBeenCalledWith({ status: 403, message: "sin perfil" });
  });
});
