import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

const URL_API = process.env.EXPO_PUBLIC_API_URL;
const web = Platform.OS === "web";
const guardar = async (k: string, v: string | null) => {
  if (web) v ? localStorage.setItem(k, v) : localStorage.removeItem(k);
  else if (v) await SecureStore.setItemAsync(k, v);
  else await SecureStore.deleteItemAsync(k);
};
const ler = async (k: string) =>
  web ? localStorage.getItem(k) : SecureStore.getItemAsync(k);

let token: string | null = null;
let logado: boolean | null = null; // null = carregando
const ouvintes = new Set<() => void>();
const marcar = (v: boolean) => {
  logado = v;
  ouvintes.forEach((f) => f());
};
export const useLogado = () =>
  useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => logado,
    () => null,
  );

async function salvar(t: string | null, r: string | null) {
  token = t;
  await guardar("token", t);
  await guardar("refresh", r);
  marcar(!!t);
}
if (!web || typeof window !== "undefined")
  ler("token")
    .then((t) => {
      token = t;
      marcar(!!t);
    })
    .catch(() => marcar(false));

function enviar(rota: string, method: string, body?: object) {
  if (!URL_API)
    throw new Error("Configure EXPO_PUBLIC_API_URL no arquivo .env.");
  return fetch(URL_API + rota, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error("Sem conexão com o servidor.");
  });
}

// Uma renovação por vez: o backend revoga a sessão se o refresh token for reusado.
let renovando: Promise<void> | null = null;
async function renovar() {
  const r = await enviar("/auth/refresh", "POST", {
    refreshToken: await ler("refresh"),
  });
  if (r.status >= 500) throw new Error("Erro no servidor. Tente de novo.");
  if (!r.ok) return salvar(null, null);
  const d = await r.json();
  await salvar(d.token, d.refreshToken);
}

export async function api<T = any>(
  rota: string,
  method = "GET",
  body?: object,
): Promise<T> {
  let r = await enviar(rota, method, body);
  if (r.status === 401 && token) {
    renovando ??= renovar().finally(() => {
      renovando = null;
    });
    await renovando;
    r = await enviar(rota, method, body);
  }
  const d = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.erro ?? "Algo deu errado. Tente de novo.");
  return d as T;
}

export async function entrar(email: string, senha: string) {
  const d = await api("/auth/login", "POST", { email, senha });
  await salvar(d.token, d.refreshToken);
}

export async function sair() {
  await enviar("/auth/logout", "POST", {
    refreshToken: await ler("refresh"),
  }).catch(() => {});
  await salvar(null, null);
}

export async function entrarComIdToken(idToken: string) {
  const d = await api("/auth/google", "POST", { idToken });
  await salvar(d.token, d.refreshToken);
}
