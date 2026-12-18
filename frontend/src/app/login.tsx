import { Botao, Campo, s, useCores } from "@/components/ui";
import { api, entrar, entrarComIdToken } from "@/services/api";
import * as google from "@/services/googleAuth";
import { useEffect, useRef, useState } from "react";
import { Platform, ScrollView, Text, View } from "react-native";

export default function Login() {
  const c = useCores();
  const [novo, setNovo] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const botaoGoogle = useRef<any>(null);
  const web = Platform.OS === "web";

  async function comToken(t: string | null) {
    if (!t) return;
    setErro("");
    setOcupado(true);
    try {
      await entrarComIdToken(t);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  // Na web o Google desenha o próprio botão.
  useEffect(() => {
    if (web && botaoGoogle.current)
      google
        .desenharBotaoGoogle(botaoGoogle.current, comToken)
        .catch((e: Error) => setErro(e.message));
  }, []);

  async function enviar() {
    if (!email.trim() || !senha || (novo && !nome.trim()))
      return setErro("Preencha todos os campos.");
    setErro("");
    setOcupado(true);
    try {
      if (novo)
        await api("/auth/register", "POST", {
          nome: nome.trim(),
          email: email.trim(),
          senha,
        });
      await entrar(email.trim(), senha);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function googleNativo() {
    try {
      await comToken(await google.pedirIdTokenGoogle());
    } catch (e) {
      setErro((e as Error).message || "Não foi possível entrar com o Google.");
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: c.fundo }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        s.pagina,
        { flexGrow: 1, justifyContent: "center" },
      ]}
    >
      <Text style={[s.titulo, { color: c.marca, fontSize: 44 }]}>Tarefas</Text>
      <Text style={{ color: c.suave, fontSize: 16 }}>
        Seus afazeres e sua agenda no mesmo lugar.
      </Text>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Botao
            titulo="Entrar"
            leve={novo}
            onPress={() => {
              setNovo(false);
              setErro("");
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Botao
            titulo="Cadastrar"
            leve={!novo}
            onPress={() => {
              setNovo(true);
              setErro("");
            }}
          />
        </View>
      </View>

      {novo && (
        <Campo
          rotulo="Nome"
          value={nome}
          onChangeText={setNome}
          autoComplete="name"
        />
      )}
      <Campo
        rotulo="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Campo
        rotulo={novo ? "Senha (mínimo 8 caracteres)" : "Senha"}
        value={senha}
        onChangeText={setSenha}
        secureTextEntry
        autoComplete={novo ? "new-password" : "current-password"}
      />
      {!!erro && <Text style={{ color: c.erro }}>{erro}</Text>}
      <Botao
        titulo={novo ? "Criar conta" : "Entrar"}
        onPress={enviar}
        disabled={ocupado}
      />

      <Text style={{ color: c.suave, textAlign: "center" }}>ou</Text>
      {web ? (
        <View
          ref={botaoGoogle}
          style={{ alignItems: "center", minHeight: 44 }}
        />
      ) : (
        <Botao
          leve
          titulo="Continuar com o Google"
          onPress={googleNativo}
          disabled={ocupado}
        />
      )}
    </ScrollView>
  );
}
