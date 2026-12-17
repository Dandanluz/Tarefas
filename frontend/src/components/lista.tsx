import { api, sair } from "@/services/api";
import { useFocusEffect } from "expo-router";
import { ReactElement, useCallback, useState } from "react";
import { RefreshControl, SectionList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Botao, s, useCores } from "./ui";

export function useDados<T>(rota: string) {
  const [dados, setDados] = useState<T[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const carregar = useCallback(async () => {
    try {
      setDados(await api<T[]>(rota));
      setErro("");
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(false);
    }
  }, [rota]);
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );
  return { dados, erro, setErro, carregando, carregar };
}

export function Lista<T extends { id: string }>(p: {
  titulo: string;
  secoes: { title: string; data: T[] }[];
  item: (i: T) => ReactElement;
  vazio: string;
  erro: string;
  carregando: boolean;
  carregar: () => void;
  novo: () => void;
  rotuloNovo: string;
}) {
  const c = useCores();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.fundo }}>
      <SectionList
        sections={p.secoes.filter((x) => x.data.length)}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={[s.pagina, { gap: 8 }]}
        refreshControl={
          <RefreshControl refreshing={p.carregando} onRefresh={p.carregar} />
        }
        ListHeaderComponent={
          <View style={{ gap: 4 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text style={[s.titulo, { color: c.texto }]}>{p.titulo}</Text>
              <Botao leve titulo="Sair" onPress={sair} />
            </View>
            <Text style={{ color: c.suave }}>
              {new Date().toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </Text>
            {!!p.erro && <Text style={{ color: c.erro }}>{p.erro}</Text>}
          </View>
        }
        ListEmptyComponent={
          p.carregando || p.erro ? undefined : (
            <Text style={{ color: c.suave, paddingVertical: 32 }}>
              {p.vazio}
            </Text>
          )
        }
        renderSectionHeader={({ section }) => (
          <Text style={{ color: c.marca, fontWeight: "700", marginTop: 16 }}>
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => p.item(item)}
      />
      <View style={{ padding: 12 }}>
        <Botao titulo={p.rotuloNovo} onPress={p.novo} />
      </View>
    </SafeAreaView>
  );
}
