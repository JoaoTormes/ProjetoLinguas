import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type QuestaoRespondida } from '../../api'
import { paraISO } from '../../datas'

// Resultados das questões dos exercícios (tabela curso_questao), usados em três lugares:
// a aba Exercícios (lembra o que você marcou), o Caderno de erros e as notas do Roteiro e das Estatísticas.

export const chaveQuestoes = (idiomaId: number) => ['curso-questoes', idiomaId]

export function useQuestoes(idioma: Idioma) {
  const chave = chaveQuestoes(idioma.id)
  const cliente = useQueryClient()
  const consulta = useQuery({ queryKey: chave, queryFn: () => api.questoesCurso(idioma.id) })

  const responder = useMutation({
    mutationFn: ({ dia, numero, certa }: { dia: number; numero: number; certa: boolean }) =>
      api.responderQuestao(idioma.id, dia, numero, certa),
    // Atualização otimista: a tela muda na hora, sem esperar a API. Se a API falhar, volta ao que era.
    onMutate: async ({ dia, numero, certa }) => {
      await cliente.cancelQueries({ queryKey: chave })
      const antes = cliente.getQueryData<QuestaoRespondida[]>(chave)
      const nova: QuestaoRespondida = { dia, numero, certa, respondida_em: paraISO(new Date()) }
      cliente.setQueryData<QuestaoRespondida[]>(chave, (lista = []) => [...lista.filter((q) => q.dia !== dia || q.numero !== numero), nova])
      return { antes }
    },
    onError: (_erro, _variaveis, contexto) => cliente.setQueryData(chave, contexto?.antes),
    onSettled: () => cliente.invalidateQueries({ queryKey: chave }),
  })

  const recomecar = useMutation({
    mutationFn: (dia: number) => api.recomecarDia(idioma.id, dia),
    onMutate: async (dia) => {
      await cliente.cancelQueries({ queryKey: chave })
      const antes = cliente.getQueryData<QuestaoRespondida[]>(chave)
      cliente.setQueryData<QuestaoRespondida[]>(chave, (lista = []) => lista.filter((q) => q.dia !== dia))
      return { antes }
    },
    onError: (_erro, _dia, contexto) => cliente.setQueryData(chave, contexto?.antes),
    onSettled: () => cliente.invalidateQueries({ queryKey: chave }),
  })

  return { consulta, responder, recomecar }
}

export type Nota = { certas: number; respondidas: number }

// Quantas questões de cada dia você já marcou, e quantas como certas.
export function notasPorDia(lista: QuestaoRespondida[]): Map<number, Nota> {
  const notas = new Map<number, Nota>()
  for (const q of lista) {
    const n = notas.get(q.dia) ?? { certas: 0, respondidas: 0 }
    notas.set(q.dia, { certas: n.certas + (q.certa ? 1 : 0), respondidas: n.respondidas + 1 })
  }
  return notas
}

// Caderno de erros: as questões cujo último resultado foi "Errei".
// As erradas HOJE esperam até amanhã (revisar na mesma hora só testa a memória de curto prazo).
export function caderno(lista: QuestaoRespondida[], hoje: string) {
  const erradas = lista.filter((q) => !q.certa)
  return {
    paraHoje: erradas.filter((q) => q.respondida_em < hoje),
    amanha: erradas.filter((q) => q.respondida_em >= hoje),
  }
}
