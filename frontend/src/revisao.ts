import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type ItemRevisao, type ModoTreino, type NotaRevisao, type Palavra } from './api'
import { chave } from './catalogos'

// Lógica da revisão espaçada no site, usada pela "Revisão rápida" e pela página Treinar.
// O algoritmo (SM-2) fica no servidor (api/revisao.py); aqui só a fila da sessão e a correção dos modos.

export const BOTOES: { nota: NotaRevisao; rotulo: string }[] = [
  { nota: 0, rotulo: 'Errei' },
  { nota: 1, rotulo: 'Difícil' },
  { nota: 2, rotulo: 'Bom' },
  { nota: 3, rotulo: 'Fácil' },
]

// 1 certa, 2 certas
export const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

// 1 -> "amanhã", 6 -> "6 dias", 45 -> "2 meses"
export function quando(dias: number): string {
  if (dias <= 1) return 'amanhã'
  if (dias < 30) return `${dias} dias`
  const meses = Math.round(dias / 30)
  return meses === 1 ? '1 mês' : `${meses} meses`
}

// Item de treino: palavra da fila do dia OU "extra" (treino livre, não muda a agenda do SM-2).
// deCatalogo: palavra que você ainda NÃO tem, tirada do curso (ex.: "Curso A1"); nada dela é salvo.
export type ItemTreino = ItemRevisao & { extra?: boolean; deCatalogo?: string }

// Palavra de um catálogo (vocabulário do Curso A1 ou HSK 1), no formato do campo de adicionar palavra.
export type PalavraCatalogo = { termo: string; traducao: string; nota: string }

// Transforma a palavra do catálogo num item de treino. O id é NEGATIVO para nunca bater com o de uma palavra sua.
export const doCatalogo = (p: PalavraCatalogo, i: number, fonte: string): ItemTreino => ({
  ...p,
  id: -(i + 1),
  idioma_id: 0,
  criada_em: '',
  repeticoes: 0,
  intervalo: 0,
  facilidade: 2.5,
  proxima_revisao: null,
  previsto: {},
  extra: true,
  deCatalogo: fonte,
})

// A memória de uma sessão de respostas, sobre uma lista de itens:
// - feitas: o que você já respondeu (some da fila, mesmo antes da API responder);
// - repetir: o que você errou volta no fim da fila, para tentar de novo antes de acabar.
// A fila é DERIVADA (calculada a cada desenho), não copiada: se a lista mudar, nada se perde.
function useSessao(itens: ItemTreino[], salvar: (item: ItemTreino, nota: NotaRevisao, modo: ModoTreino) => void) {
  const [feitas, setFeitas] = useState<Set<number>>(new Set())
  const [repetir, setRepetir] = useState<ItemTreino[]>([])
  const [placar, setPlacar] = useState({ certas: 0, erros: 0 })

  const fila = [...itens.filter((i) => !feitas.has(i.id)), ...repetir]
  const atual: ItemTreino | null = fila[0] ?? null

  const responder = (nota: NotaRevisao, modo: ModoTreino) => {
    if (!atual) return
    const daRepeticao = feitas.has(atual.id) // já respondida antes nesta sessão: veio do "repetir"
    salvar(atual, nota, modo)
    setFeitas((f) => new Set(f).add(atual.id))
    setRepetir((r) => {
      const resto = daRepeticao ? r.slice(1) : r
      return nota === 0 ? [...resto, atual] : resto
    })
    setPlacar((p) => (nota === 0 ? { ...p, erros: p.erros + 1 } : { ...p, certas: p.certas + 1 }))
  }

  return { atual, restantes: fila.length, placar, responder }
}

// A chave começa com 'palavras': quando você adiciona uma palavra, a fila é pedida de novo.
const chaveFila = (idioma: Idioma) => ['palavras', 'revisao', idioma.id]

export const useConsultaFila = (idioma: Idioma) => useQuery({ queryKey: chaveFila(idioma), queryFn: () => api.filaRevisao(idioma.id) })

// Manda a resposta para o SM-2 e, quando ele responde, pede a fila de novo.
function useEnviarResposta(idioma: Idioma) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ id, nota, modo }: { id: number; nota: NotaRevisao; modo: ModoTreino }) => api.responderRevisao(id, nota, modo),
    onSuccess: () => cliente.invalidateQueries({ queryKey: chaveFila(idioma) }),
  })
}

// Revisão rápida: a fila do dia inteira, toda resposta vai para o SM-2.
export function useFilaRevisao(idioma: Idioma) {
  const consulta = useConsultaFila(idioma)
  const enviar = useEnviarResposta(idioma)
  const sessao = useSessao(consulta.data?.itens ?? [], (item, nota, modo) => enviar.mutate({ id: item.id, nota, modo }))
  return { consulta, ...sessao, erroEnvio: enviar.error }
}

// Treinar: uma rodada FIXA (montada uma vez). Só os itens que AINDA estão na fila de hoje vão para o SM-2.
// "Ainda": a mesma palavra pode estar na rodada de dois modos. Respondida num, ela sai da fila e, no outro,
// passa a valer como treino extra (senão o SM-2 a reagendaria duas vezes no mesmo dia).
// Vale também para a palavra que você errou e repete no fim da rodada: o SM-2 já a mandou para amanhã.
export function useRodada(idioma: Idioma, itens: ItemTreino[]) {
  const fila = useConsultaFila(idioma)
  const deHoje = new Set(fila.data?.itens.map((i) => i.id))
  const contaParaRevisao = (item: ItemTreino) => !item.extra && deHoje.has(item.id)
  const enviar = useEnviarResposta(idioma)
  const sessao = useSessao(itens, (item, nota, modo) => {
    if (contaParaRevisao(item)) enviar.mutate({ id: item.id, nota, modo })
  })
  return { ...sessao, contaParaRevisao, erroEnvio: enviar.error }
}

export const TAMANHO_RODADA = 10

// A rodada de um modo, com TAMANHO_RODADA palavras:
// 1. o que a revisão de hoje pede (atrasadas e novas): vai para o SM-2;
// 2. as vagas que sobram: metade para palavras suas (sorteadas) e metade para palavras do catálogo
//    que você ainda não tem (na ordem do curso). Se um lado não tiver o bastante, o outro completa.
// "numero" é a rodada (0, 1, 2...): cada "Nova rodada" avança para as próximas palavras do catálogo.
export function montarRodada(
  fila: ItemRevisao[],
  todas: Palavra[],
  catalogo: PalavraCatalogo[],
  fonte: string,
  numero: number,
  semente: number,
): ItemTreino[] {
  const doDia = fila.slice(0, TAMANHO_RODADA)
  const usadas = new Set(doDia.map((i) => i.id))
  const vagas = TAMANHO_RODADA - doDia.length

  const minhas = embaralhar(
    todas.filter((p) => !usadas.has(p.id) && p.traducao.trim()),
    semente,
  )
  const tenho = new Set(todas.map((p) => chave(p.termo)))
  const faltam = catalogo.filter((p) => !tenho.has(chave(p.termo)) && p.traducao.trim())

  const nCatalogo = Math.min(faltam.length, Math.max(vagas - minhas.length, Math.ceil(vagas / 2)))
  // Começa mais à frente a cada rodada e dá a volta quando chega ao fim da lista.
  const inicio = faltam.length ? (numero * nCatalogo) % faltam.length : 0
  const novas = [...faltam.slice(inicio), ...faltam.slice(0, inicio)].slice(0, nCatalogo).map((p, i) => doCatalogo(p, i, fonte))
  const extras = minhas.slice(0, vagas - nCatalogo).map((p) => ({ ...p, previsto: {}, extra: true }))

  return [...doDia, ...embaralhar([...extras, ...novas], semente + 1)]
}

// ---------- Múltipla escolha e Ouvir: alternativas ----------

// Embaralhamento "com semente": a mesma palavra sempre gera a mesma ordem (não pula a cada desenho).
function embaralhar<T>(lista: T[], semente: number): T[] {
  const copia = [...lista]
  let s = semente * 9301 + 49297
  for (let i = copia.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}

// A resposta certa + até 3 erradas, tiradas das SUAS outras palavras do idioma.
export function alternativas(atual: Palavra, todas: Palavra[], campo: 'traducao' | 'termo'): string[] {
  const certa = atual[campo]
  const outras = [...new Set(todas.map((p) => p[campo].trim()).filter((v) => v && v.toLowerCase() !== certa.toLowerCase()))]
  return embaralhar([certa, ...embaralhar(outras, atual.id).slice(0, 3)], atual.id + 1)
}

// ---------- Digitar: correção ----------

// Básico: minúsculas, sem pontuação, sem espaços sobrando e sem a marca de acento tônico do russo.
const basico = (t: string) =>
  t
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/\u0301/g, '')
    .replace(/[.,!?¿¡;:"«»()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// Sem acentos: "é" -> "e", "ё" -> "е", "nǐ hǎo" -> "ni hao". NFD separa a letra do acento; \p{M} remove o acento.
const semAcentos = (t: string) => basico(t).normalize('NFD').replace(/\p{M}/gu, '').replace(/ё/g, 'е')

// "мама, мать" aceita as duas; "désolé(e)" aceita "désolé" e "désolée".
function variantes(termo: string): string[] {
  return termo
    .split(/[,;/]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .flatMap((t) => (t.includes('(') ? [t.replace(/\(([^)]*)\)/g, ''), t.replace(/\(([^)]*)\)/g, '$1')] : [t]))
}

export type Correcao = { nota: NotaRevisao; mensagem: string }

// Exato = Bom; só os acentos errados = Difícil; diferente = Errei.
// No chinês, digitar o pinyin (sem tons, com ou sem espaço) também vale: a nota da palavra guarda o pinyin.
export function conferir(digitado: string, palavra: Palavra, chines: boolean): Correcao {
  const resposta = basico(digitado)
  if (!resposta) return { nota: 0, mensagem: 'Em branco.' }
  const alvos = variantes(palavra.termo)
  if (alvos.some((a) => basico(a) === resposta)) return { nota: 2, mensagem: 'Certo!' }
  if (chines && palavra.nota) {
    const pinyin = (t: string) => semAcentos(t).replace(/[\s\d']/g, '')
    if (pinyin(palavra.nota) && pinyin(palavra.nota) === pinyin(resposta)) return { nota: 2, mensagem: 'Certo, pelo pinyin!' }
  }
  if (alvos.some((a) => semAcentos(a) === semAcentos(resposta))) return { nota: 1, mensagem: 'Quase: confira os acentos.' }
  return { nota: 0, mensagem: 'Não foi dessa vez.' }
}
