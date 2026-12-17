import { ReactNode } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    useColorScheme,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function useCores() {
  return useColorScheme() === "dark"
    ? {
        fundo: "#0f1a17",
        cartao: "#1a2824",
        texto: "#e8f1ed",
        suave: "#94aaa2",
        marca: "#5cc9a3",
        naMarca: "#07261c",
        erro: "#ff8f85",
      }
    : {
        fundo: "#f2f6f4",
        cartao: "#ffffff",
        texto: "#12231d",
        suave: "#5d716a",
        marca: "#176b52",
        naMarca: "#ffffff",
        erro: "#b42318",
      };
}

export function Campo({ rotulo, ...p }: TextInputProps & { rotulo: string }) {
  const c = useCores();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: c.suave }}>{rotulo}</Text>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={c.suave}
        {...p}
        style={[
          s.campo,
          { color: c.texto, backgroundColor: c.cartao, borderColor: c.suave },
        ]}
      />
    </View>
  );
}

export function Botao({
  titulo,
  onPress,
  leve,
  disabled,
}: {
  titulo: string;
  onPress: () => void;
  leve?: boolean;
  disabled?: boolean;
}) {
  const c = useCores();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[
        s.botao,
        {
          backgroundColor: leve ? "transparent" : c.marca,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: leve ? c.marca : c.naMarca,
          fontWeight: "600",
          fontSize: 16,
        }}
      >
        {titulo}
      </Text>
    </Pressable>
  );
}

export function Folha({
  aberta,
  titulo,
  fechar,
  children,
}: {
  aberta: boolean;
  titulo: string;
  fechar: () => void;
  children: ReactNode;
}) {
  const c = useCores();
  return (
    <Modal visible={aberta} animationType="slide" onRequestClose={fechar}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.fundo }}>
        <ScrollView
          contentContainerStyle={s.pagina}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[s.titulo, { color: c.texto }]}>{titulo}</Text>
          {children}
          <Botao leve titulo="Cancelar" onPress={fechar} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// Datas: a tela usa DD/MM/AAAA, a API usa ISO.
export const paraTela = (iso: string) =>
  iso.slice(0, 10).split("-").reverse().join("/");
export const hoje = () =>
  new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
export function paraIso(data: string) {
  const m = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (
    !m ||
    new Date(+m[3], +m[2] - 1, +m[1]).getDate() !== +m[1] ||
    +m[2] > 12 ||
    +m[2] < 1
  )
    return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export const s = StyleSheet.create({
  pagina: {
    padding: 20,
    gap: 14,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  titulo: { fontSize: 30, fontWeight: "800" },
  campo: { borderWidth: 1, borderRadius: 10, padding: 14, fontSize: 16 },
  botao: {
    minHeight: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 12,
  },
});
