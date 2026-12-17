import { Lista, useDados } from "@/components/lista";
import {
  Botao,
  Campo,
  Folha,
  hoje,
  paraIso,
  paraTela,
  s,
  useCores,
} from "@/components/ui";
import { api } from "@/services/api";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

type Tarefa = {
  id: string;
  titulo: string;
  data_vencimento: string | null;
  concluida: boolean;
};
type Form = { id?: string; titulo: string; descricao: string; data: string };

export default function Tarefas() {
  const c = useCores();
  const { dados, erro, setErro, carregando, carregar } =
    useDados<Tarefa>("/tarefas");
  const [form, setForm] = useState<Form | null>(null);
  const [falha, setFalha] = useState("");
  const [confirmar, setConfirmar] = useState(false);

  const fechar = () => {
    setForm(null);
    setFalha("");
    setConfirmar(false);
  };
  const mudar = (m: Partial<Form>) => setForm((f) => f && { ...f, ...m });

  async function abrir(id: string) {
    try {
      const t = await api(`/tarefas/${id}`);
      setForm({
        id,
        titulo: t.titulo,
        descricao: t.descricao ?? "",
        data: t.data_vencimento ? paraTela(t.data_vencimento) : "",
      });
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function gravar(excluir = false) {
    if (!form) return;
    const data_vencimento = paraIso(form.data);
    if (!excluir && (!form.titulo.trim() || !data_vencimento))
      return setFalha("Informe o título e a data (DD/MM/AAAA).");
    try {
      if (excluir) await api(`/tarefas/${form.id}`, "DELETE");
      else
        await api(
          form.id ? `/tarefas/${form.id}` : "/tarefas",
          form.id ? "PUT" : "POST",
          {
            titulo: form.titulo,
            data_vencimento,
            // na edição, a API não aceita descrição vazia
            descricao:
              form.id && !form.descricao.trim() ? undefined : form.descricao,
          },
        );
      fechar();
      carregar();
    } catch (e) {
      setFalha((e as Error).message);
    }
  }

  async function marcar(t: Tarefa) {
    try {
      await api(`/tarefas/${t.id}/concluida`, "PATCH", {
        concluida: !t.concluida,
      });
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  const dia = paraIso(hoje())!;
  const data = (t: Tarefa) => t.data_vencimento?.slice(0, 10) ?? "9999";
  const ordem = [...dados].sort((a, b) => data(a).localeCompare(data(b)));
  const abertas = ordem.filter((t) => !t.concluida);

  return (
    <>
      <Lista
        titulo="Tarefas"
        erro={erro}
        carregando={carregando}
        carregar={carregar}
        vazio="Nenhuma tarefa ainda. Toque em “Nova tarefa” para começar."
        rotuloNovo="Nova tarefa"
        novo={() => setForm({ titulo: "", descricao: "", data: hoje() })}
        secoes={[
          { title: "Atrasadas", data: abertas.filter((t) => data(t) < dia) },
          { title: "Hoje", data: abertas.filter((t) => data(t) === dia) },
          { title: "Próximas", data: abertas.filter((t) => data(t) > dia) },
          { title: "Concluídas", data: ordem.filter((t) => t.concluida) },
        ]}
        item={(t) => (
          <View style={[s.item, { backgroundColor: c.cartao }]}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: t.concluida }}
              accessibilityLabel={t.titulo}
              hitSlop={12}
              onPress={() => marcar(t)}
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                borderWidth: 2,
                borderColor: c.marca,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: t.concluida ? c.marca : "transparent",
              }}
            >
              {t.concluida && (
                <Text style={{ color: c.naMarca, fontWeight: "800" }}>✓</Text>
              )}
            </Pressable>
            <Pressable style={{ flex: 1 }} onPress={() => abrir(t.id)}>
              <Text
                style={{
                  fontSize: 16,
                  color: t.concluida ? c.suave : c.texto,
                  textDecorationLine: t.concluida ? "line-through" : "none",
                }}
              >
                {t.titulo}
              </Text>
              {t.data_vencimento && (
                <Text
                  style={{
                    color: !t.concluida && data(t) < dia ? c.erro : c.suave,
                  }}
                >
                  {paraTela(t.data_vencimento)}
                </Text>
              )}
            </Pressable>
          </View>
        )}
      />
      <Folha
        aberta={!!form}
        titulo={form?.id ? "Editar tarefa" : "Nova tarefa"}
        fechar={fechar}
      >
        <Campo
          rotulo="Título"
          value={form?.titulo}
          onChangeText={(titulo) => mudar({ titulo })}
          maxLength={150}
        />
        <Campo
          rotulo="Descrição"
          value={form?.descricao}
          onChangeText={(descricao) => mudar({ descricao })}
          multiline
        />
        <Campo
          rotulo="Vencimento (DD/MM/AAAA)"
          value={form?.data}
          onChangeText={(d) => mudar({ data: d })}
          maxLength={10}
        />
        {!!falha && <Text style={{ color: c.erro }}>{falha}</Text>}
        <Botao titulo="Salvar tarefa" onPress={() => gravar()} />
        {form?.id && (
          <Botao
            leve
            titulo={confirmar ? "Confirmar exclusão" : "Excluir tarefa"}
            onPress={() => (confirmar ? gravar(true) : setConfirmar(true))}
          />
        )}
      </Folha>
    </>
  );
}
