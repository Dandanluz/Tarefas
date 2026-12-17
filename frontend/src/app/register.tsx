import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RegisterScreen() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function cadastrar() {
    setErro("");

    if (!nome.trim() || !email.trim() || !senha) {
      setErro("Preencha seu nome, email e senha.");
      return;
    }

    const apiUrl = process.env.EXPO_PUBLIC_API_URL;
    if (!apiUrl) {
      setErro("Configure EXPO_PUBLIC_API_URL para conectar ao servidor.");
      return;
    }

    setCarregando(true);
    try {
      const resposta = await fetch(`${apiUrl}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome.trim(), email: email.trim(), senha }),
      });

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.erro ?? "Não foi possível cadastrar.");
      }

      // Salve dados.token e dados.refreshToken em armazenamento seguro.
      // Depois, navegue para a área autenticada.
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao conectar ao servidor.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.titulo}>Cadastrar</Text>

        <TextInput
          style={styles.input}
          placeholder="Nome"
          value={nome}
          onChangeText={setNome}
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <TextInput
          style={styles.input}
          placeholder="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          autoComplete="current-password"
        />

        {erro ? <Text style={styles.erro}>{erro}</Text> : null}

        <Pressable
          style={styles.botao}
          onPress={cadastrar}
          disabled={carregando}
          accessibilityRole="button"
        >
          {carregando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.textoBotao}>Entrar</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  form: { gap: 16 },
  titulo: { color: "#fff", fontSize: 30, fontWeight: "700", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#aab4ae",
    borderRadius: 8,
    color: "#fff",
    padding: 14,
    fontSize: 16,
  },
  botao: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#176b52",
  },
  textoBotao: { color: "#fff", fontSize: 16, fontWeight: "600" },
  erro: { color: "#b42318" },
});
