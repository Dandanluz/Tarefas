// Android e iOS: devolve o idToken do Google.
import { GoogleSignin } from "@react-native-google-signin/google-signin";

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

export async function pedirIdTokenGoogle(): Promise<string | null> {
  await GoogleSignin.hasPlayServices();
  const r: any = await GoogleSignin.signIn();
  if (r?.type === "cancelled") return null;
  const token = r?.data?.idToken ?? r?.idToken;
  if (!token) throw new Error("O Google não devolveu o token de acesso.");
  return token;
}

// Existe só na web; aqui não faz nada, para os dois arquivos terem as mesmas funções.
export async function desenharBotaoGoogle(
  _el: unknown,
  _aoReceber: (t: string) => void,
) {}
