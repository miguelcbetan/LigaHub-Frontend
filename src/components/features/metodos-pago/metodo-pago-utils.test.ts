import { expect, it } from "vitest";
import { validarReferencia } from "./metodo-pago-utils";

it.each(["**** 4242", "***-***-4567", "Nequi ***1234", "*".repeat(30)])(
  "acepta la referencia enmascarada %s",
  (referencia) => expect(validarReferencia(referencia)).toBeUndefined(),
);

it.each(["", "   ", "*".repeat(31), "Cuenta 12345", "4111 1111 1111 1111"])(
  "rechaza la referencia inválida %s",
  (referencia) => expect(validarReferencia(referencia)).toBeTruthy(),
);

it.each([
  ["**** 4242", "TARJETA_CREDITO"],
  ["****4242", "TARJETA_DEBITO"],
  ["Bancolombia ***123", "PSE"],
  ["Nequi ***1234", "BILLETERA_DIGITAL"],
  ["", "EFECTIVO"],
] as const)("acepta %s para el tipo %s", (referencia, tipo) =>
  expect(validarReferencia(referencia, tipo)).toBeUndefined(),
);

it.each([
  ["", "TARJETA_CREDITO"],
  ["Visa ***4242", "TARJETA_CREDITO"],
  ["**** 42", "TARJETA_DEBITO"],
  ["  ", "PSE"],
  ["", "BILLETERA_DIGITAL"],
  ["Cuenta 12345", "EFECTIVO"],
] as const)("rechaza %s para el tipo %s", (referencia, tipo) =>
  expect(validarReferencia(referencia, tipo)).toBeTruthy(),
);
