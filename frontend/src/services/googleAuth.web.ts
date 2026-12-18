// Web: abre o login do Google (Google Identity Services) e devolve o idToken.
const ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

function carregar(): Promise<any> {
  const w = window as any;
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  return new Promise((ok, falha) => {
    const el = document.createElement("script");
    el.src = "https://accounts.google.com/gsi/client";
    el.onload = () => ok(w.google);
    el.onerror = () => falha(new Error("Não foi possível carregar o Google."));
    document.head.appendChild(el);
  });
}

// Desenha o botão oficial do Google dentro do elemento informado.
export async function desenharBotaoGoogle(
  el: HTMLElement,
  aoReceber: (t: string) => void,
) {
  if (!ID)
    throw new Error("Configure EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no .env.");
  const google = await carregar();
  google.accounts.id.initialize({
    client_id: ID,
    callback: (r: any) => aoReceber(r.credential),
  });
  google.accounts.id.renderButton(el, {
    theme: "outline",
    size: "large",
    text: "continue_with",
    width: 320,
    locale: "pt-BR",
  });
}

// Existe só no celular; na web o botão do Google já devolve o token.
export async function pedirIdTokenGoogle(): Promise<string | null> {
  throw new Error("Use o botão do Google.");
}
