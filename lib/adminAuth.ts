import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "hikari_admin";
const VALIDADE_S = 7 * 24 * 60 * 60;

function segredo() {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || "";
}

function assinar(valor: string) {
  return createHmac("sha256", segredo()).update(valor).digest("hex");
}

function iguais(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function adminConfigurado() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function senhaCorreta(senha: string) {
  const esperada = process.env.ADMIN_PASSWORD;
  if (!esperada) return false;
  return iguais(assinar(senha), assinar(esperada));
}

export async function criarSessao() {
  const expira = String(Date.now() + VALIDADE_S * 1000);
  (await cookies()).set(COOKIE, `${expira}.${assinar(expira)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: VALIDADE_S,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE);
}

export async function estaLogado() {
  if (!adminConfigurado()) return false;
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return false;
  const [expira, assinatura] = valor.split(".");
  if (!expira || !assinatura || !iguais(assinatura, assinar(expira))) return false;
  return Number(expira) > Date.now();
}
