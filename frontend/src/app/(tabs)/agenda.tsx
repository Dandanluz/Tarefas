import { Lista, useDados } from "@/components/lista";
import {
    Botao,
    Campo,
    Folha,
    hoje,
    paraIso,
    s,
    useCores,
} from "@/components/ui";
import { api } from "@/services/api";
import { useState } from "react";
import { Pressable, Text } from "react-native";

type Evento = {
  id: string;
  titulo: string;
  inicio: string;
  fim: string | null;
};
const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
const diaDe = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

export default function Agenda() {
  const c = useCores();
  const { dados, erro, carregando, carregar } = useDados<Evento>("/eventos");
  const [aberta, setAberta] = useState(false);
  const [alvo, setAlvo] = useState<Evento | null>(null);
  const [f, setF] = useState({
    titulo: "",
    descricao: "",
    data: hoje(),
    de: "09:00",
    ate: "10:00",
  });
  const [falha, setFalha] = useState("");

  const fechar = () => {
    setAberta(false);
    setAlvo(null);
    setFalha("");
  };

  async function gravar() {
    const data = paraIso(f.data);
    const inicio = new Date(`${data}T${f.de}:00`),
      fim = new Date(`${data}T${f.ate}:00`);
    if (!f.titulo.trim() || !data || !(fim > inicio))
      return setFalha(
        "Confira título, data e horários. O fim vem depois do início.",
      );
    try {
      await api("/eventos", "POST", {
        titulo: f.titulo,
        descricao: f.descricao,
        inicio: inicio.toISOString(),
        fim: fim.toISOString(),
        dia_inteiro: false,
      });
      fechar();
      carregar();
    } catch (e) {
      setFalha((e as Error).message);
    }
  }

  async function excluir() {
    try {
      await api(`/eventos/${alvo!.id}`, "DELETE");
      fechar();
      carregar();
    } catch (e) {
      setFalha((e as Error).message);
    }
  }

  const dias = [...new Set(dados.map((e) => diaDe(e.inicio)))];

  return (
    <>
      <Lista
        titulo="Agenda"
        erro={erro}
        carregando={carregando}
        carregar={carregar}
        vazio="Nenhum evento pela frente."
        rotuloNovo="Novo evento"
        novo={() => {
          setF({
            titulo: "",
            descricao: "",
            data: hoje(),
            de: "09:00",
            ate: "10:00",
          });
          setAberta(true);
        }}
        secoes={dias.map((d) => ({
          title: d,
          data: dados.filter((e) => diaDe(e.inicio) === d),
        }))}
        item={(e) => (
          <Pressable
            style={[s.item, { backgroundColor: c.cartao }]}
            onPress={() => setAlvo(e)}
          >
            <Text style={{ color: c.marca, fontWeight: "700", fontSize: 18 }}>
              {hora(e.inicio)}
            </Text>
            <Text style={{ color: c.texto, fontSize: 16, flex: 1 }}>
              {e.titulo}
            </Text>
            {e.fim && <Text style={{ color: c.suave }}>até {hora(e.fim)}</Text>}
          </Pressable>
        )}
      />
      <Folha aberta={aberta} titulo="Novo evento" fechar={fechar}>
        <Campo
          rotulo="Título"
          value={f.titulo}
          onChangeText={(titulo) => setF({ ...f, titulo })}
          maxLength={150}
        />
        <Campo
          rotulo="Descrição"
          value={f.descricao}
          onChangeText={(descricao) => setF({ ...f, descricao })}
          multiline
        />
        <Campo
          rotulo="Data (DD/MM/AAAA)"
          value={f.data}
          onChangeText={(data) => setF({ ...f, data })}
        />
        <Campo
          rotulo="Início (HH:MM)"
          value={f.de}
          onChangeText={(de) => setF({ ...f, de })}
        />
        <Campo
          rotulo="Fim (HH:MM)"
          value={f.ate}
          onChangeText={(ate) => setF({ ...f, ate })}
        />
        {!!falha && <Text style={{ color: c.erro }}>{falha}</Text>}
        <Botao titulo="Salvar evento" onPress={gravar} />
      </Folha>
      <Folha aberta={!!alvo} titulo={alvo?.titulo ?? ""} fechar={fechar}>
        {!!falha && <Text style={{ color: c.erro }}>{falha}</Text>}
        <Botao titulo="Excluir evento" onPress={excluir} />
      </Folha>
    </>
  );
}
