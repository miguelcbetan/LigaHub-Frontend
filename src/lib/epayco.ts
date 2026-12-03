/**
 * HU-GE-04: checkout de ePayco (Smart Checkout v2). Business crea la sesión
 * con el monto y las llaves privadas; aquí solo se abre con su sessionId.
 */
const SCRIPT_URL = "https://checkout.epayco.co/checkout-v2.js";

interface EpaycoCheckout {
  setHooks?: (hooks: {
    onCreated?: (data: unknown) => void;
    onResponse?: (data: unknown) => void;
    onErrors?: (error: unknown) => void;
    onClosed?: (data: unknown) => void;
  }) => void;
  open: () => void;
}

interface EpaycoGlobal {
  checkout: {
    configure: (options: {
      sessionId: string;
      type: "onpage" | "standard";
      test: boolean;
    }) => EpaycoCheckout;
  };
}

declare global {
  interface Window {
    ePayco?: EpaycoGlobal;
  }
}

let cargando: Promise<EpaycoGlobal> | null = null;

export function cargarEpayco(): Promise<EpaycoGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("El checkout de ePayco solo funciona en el navegador."));
  }
  if (window.ePayco) return Promise.resolve(window.ePayco);
  cargando ??= new Promise<EpaycoGlobal>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () =>
      window.ePayco
        ? resolve(window.ePayco)
        : reject(new Error("No se pudo iniciar el checkout de ePayco."));
    script.onerror = () => {
      cargando = null;
      script.remove();
      reject(new Error("No se pudo cargar el checkout de ePayco. Revisa tu conexión."));
    };
    document.head.appendChild(script);
  });
  return cargando;
}

export interface AbrirCheckoutOptions {
  sessionId: string;
  test: boolean;
  /** Se llama una vez, cuando el usuario termina o cierra el checkout. */
  onFinalizar: () => void;
  onError?: (error: unknown) => void;
}

export async function abrirCheckoutEpayco({
  sessionId,
  test,
  onFinalizar,
  onError,
}: AbrirCheckoutOptions): Promise<void> {
  const epayco = await cargarEpayco();
  const checkout = epayco.checkout.configure({ sessionId, type: "onpage", test });
  let finalizado = false;
  const finalizar = () => {
    if (finalizado) return;
    finalizado = true;
    onFinalizar();
  };
  checkout.setHooks?.({
    onResponse: finalizar,
    onClosed: finalizar,
    onErrors: (error) => onError?.(error),
  });
  checkout.open();
}
