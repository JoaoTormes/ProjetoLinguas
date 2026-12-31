// Tudo que o site conversa com a API passa por aqui.
// Os tipos abaixo descrevem o formato exato das respostas do FastAPI (api/main.py).

export type Idioma = {
  id: number
  nome: string
  cor: string // "#rrggbb"
  ativo: boolean
  meta_semanal: number // 0 = sem meta
  simbolo: string // texto do carimbo (ex.: 中); vazio = iniciais do nome
}

export type Atividade = {
  id: number
  nome: string
  ordem: number
}

export type Registro = {
  id: number
  data: string // "2026-12-10"
  idioma_id: number
  atividade_id: number
  minutos: number | null
  nota: string
}

export type Streak = {
  atual: number
  recorde: number
  total: number
  hoje: string
  estudou_hoje: boolean
}

export type MetaIdioma = {
  idioma_id: number
  meta_semanal: number
  feitas: number
  progresso: number // 0 a 100
}

export type Metas = {
  inicio: string // segunda-feira
  fim: string // domingo
  idiomas: MetaIdioma[]
}

// Palavra do catálogo do HSK (referência; não conta para a meta)
export type PalavraHsk = { hanzi: string; pinyin: string; traducao: string; nivel: number }
// Palavra da lista de francês (referência, com tema; tradução em português)
export type PalavraFrances = { termo: string; traducao: string; tema: string; nivel: string }

// Uma das 1000 palavras mais usadas do russo (posicao 1 = a mais usada).
export type PalavraRusso = { posicao: number; palavra: string; acentuada: string; classe: string; traducao: string }

// Verbete do dicionário CC-CEDICT (chinês-inglês)
export type VerbeteZh = { tradicional: string; simplificado: string; pinyin: string; significados: string }

// Verbete do dicionário OpenRussian (russo-inglês). posicao: lugar no ranking de frequência (1 = mais usada).
export type VerbeteRu = {
  palavra: string
  acentuada: string
  classe: string
  detalhe: string
  significados: string
  posicao: number | null
}

// ---------- Curso A1 (api/curso.py). Os textos vêm com *itálico* e **negrito** do Markdown. ----------
export type LinguaCurso = 'frances' | 'russo'
export type Fala = { quem: string; voce: boolean; texto: string; som: string; traducao: string }
export type Dialogo = { numero: number; titulo: string; semana: number; falas: Fala[]; nota: string }
export type PalavraCurso = { termo: string; exibir: string; traducao: string; nota: string }
export type Bloco =
  { tipo: 'texto'; texto: string } | { tipo: 'lista'; itens: string[] } | { tipo: 'tabela'; colunas: string[]; linhas: string[][] }
export type Curso = {
  lingua: LinguaCurso
  titulo: string
  roteiro: {
    intro: string
    semanas: { numero: number; titulo: string; dias: { dia: number; conteudo: string; pratica: string }[] }[]
    curto_intro: string
    curto: { dia: number; foco: string }[]
  }
  dialogos: Dialogo[]
  socorro: { frases: { texto: string; som: string; traducao: string }[]; nota: string }
  vocabulario: { tema: string; nota: string; palavras: PalavraCurso[] }[]
  falsos_amigos: { itens: { termo: string; parece: string; significa: string; certa: string }[]; nota: string }
  exercicios: { dia: number; questoes: { numero: number; pergunta: string; resposta: string }[] }[] // 15 questões por dia (1 a 28)
  pronuncia: {
    titulo: string
    intro: Bloco[]
    secoes: { titulo: string; blocos: Bloco[]; subsecoes: { titulo: string; blocos: Bloco[] }[] }[]
  } | null
}
export type DiaConcluido = { dia: number; concluido_em: string }
// Professor com IA local (Ollama): a correção de uma frase. Ver api/professor.py.
export type ErroFrase = { trecho_original: string; correcao: string; explicacao: string }
export type CorrecaoFrase = { correta: boolean; corrigida: string; erros: ErroFrase[]; dica: string; descartados: number; modelo: string }
export type SituacaoProfessor = { disponivel: boolean; modelo: string; motivo: string }
// Último Acertei/Errei de uma questão dos exercícios do Curso A1 (tabela curso_questao).
export type QuestaoRespondida = { dia: number; numero: number; certa: boolean; respondida_em: string }

export type Palavra = {
  id: number
  idioma_id: number
  termo: string
  traducao: string
  nota: string
  exemplo: string // frase onde a palavra apareceu, com a palavra entre ** (vazio = sem exemplo)
  criada_em: string
  // Revisão espaçada (SM-2, api/revisao.py)
  repeticoes: number
  intervalo: number // dias
  facilidade: number
  proxima_revisao: string | null // null = palavra nova, nunca revisada
}

// Nota da revisão: 0 errei, 1 difícil, 2 bom, 3 fácil. Modo: como você treinou.
export type NotaRevisao = 0 | 1 | 2 | 3
export type ModoTreino = 'cartao' | 'escolha' | 'digitar' | 'ouvir'
// Modos que marcam atividade no checklist ao terminar (os de palavras + Falar e Ditado, que não usam o SM-2).
export type ModoAtividade = ModoTreino | 'falar' | 'ditado' | 'genero' | 'verbos' | 'leitura' | 'escuta' | 'casos'
export type TreinoConcluido = { atividade: string | null; marcou_agora: boolean }
// previsto: para cada nota, daqui a quantos dias a palavra volta (as chaves chegam como texto no JSON).
export type ItemRevisao = Palavra & { previsto: Record<string, number> }
export type EstatisticasRevisao = {
  por_dia: { data: string; idioma_id: number; revisoes: number; acertos: number }[]
  previsao: { data: string; idioma_id: number; n: number }[]
  estados: { idioma_id: number; novas: number; aprendendo: number; maduras: number }[]
}
// Ordem dos traços de um hanzi: contorno (caminho SVG) e linha do meio (pontos) de cada traço, na ordem de escrita.
export type Tracos = { caractere: string; tracos: string[]; medianas: [number, number][][] }
export type FilaRevisao = { total: number; devidas: number; novas: number; novas_esperando: number; itens: ItemRevisao[] }

// Faz o pedido e devolve o JSON já com o tipo certo.
// Se a API responder erro (400, 404, 409, 422...), lança um Error com a mensagem dela.
async function pedir<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await fetch('/api' + caminho, {
    ...opcoes,
    headers: { 'Content-Type': 'application/json', ...opcoes.headers },
  })
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => null)
    const detalhe = corpo?.detail
    // 409/404/400 trazem um texto; 422 (validação do FastAPI) traz uma lista de problemas.
    if (typeof detalhe === 'string') throw new Error(detalhe)
    if (Array.isArray(detalhe) && detalhe[0]?.msg) throw new Error(`Dados inválidos: ${detalhe[0].msg}`)
    throw new Error(`A API respondeu ${resposta.status}`)
  }
  if (resposta.status === 204) return undefined as T // 204 = deu certo, sem conteúdo
  return resposta.json() as Promise<T>
}

const enviar = (metodo: string, corpo?: unknown): RequestInit => ({
  method: metodo,
  body: corpo === undefined ? undefined : JSON.stringify(corpo),
})

export const api = {
  idiomas: () => pedir<Idioma[]>('/idiomas'),
  atividades: () => pedir<Atividade[]>('/atividades'),
  streak: () => pedir<Streak>('/streak'),
  metas: () => pedir<Metas>('/metas'),

  registros: (inicio: string, fim: string) => pedir<Registro[]>(`/registros?inicio=${inicio}&fim=${fim}`),
  criarRegistro: (novo: { data: string; idioma_id: number; atividade_id: number }) => pedir<Registro>('/registros', enviar('POST', novo)),
  apagarRegistro: (id: number) => pedir<void>(`/registros/${id}`, enviar('DELETE')),

  criarIdioma: (novo: { nome: string; cor: string; simbolo: string }) => pedir<Idioma>('/idiomas', enviar('POST', novo)),
  alterarIdioma: (id: number, mudancas: Partial<Pick<Idioma, 'nome' | 'cor' | 'ativo' | 'meta_semanal' | 'simbolo'>>) =>
    pedir<Idioma>(`/idiomas/${id}`, enviar('PATCH', mudancas)),

  palavras: (idiomaId: number) => pedir<Palavra[]>(`/palavras?idioma_id=${idiomaId}`),
  todasPalavras: () => pedir<Palavra[]>('/palavras'),
  dicionario: (q: string) => pedir<VerbeteZh[]>(`/dicionario?q=${encodeURIComponent(q)}`),
  dicionarioRu: (q: string) => pedir<VerbeteRu[]>(`/dicionario/ru?q=${encodeURIComponent(q)}`),
  hsk: (nivel: number) => pedir<PalavraHsk[]>(`/hsk?nivel=${nivel}`),
  russo: () => pedir<PalavraRusso[]>('/russo'),
  frances: (nivel: string) => pedir<PalavraFrances[]>(`/frances?nivel=${nivel}`),
  curso: (lingua: LinguaCurso) => pedir<Curso>(`/curso/${lingua}`),
  diasConcluidos: (idiomaId: number) => pedir<DiaConcluido[]>(`/curso-progresso?idioma_id=${idiomaId}`),
  concluirDia: (idiomaId: number, dia: number) => pedir<void>(`/curso-progresso/${idiomaId}/${dia}`, enviar('PUT')),
  desmarcarDia: (idiomaId: number, dia: number) => pedir<void>(`/curso-progresso/${idiomaId}/${dia}`, enviar('DELETE')),
  situacaoProfessor: () => pedir<SituacaoProfessor>('/professor'),
  corrigirFrase: (idiomaId: number, frase: string) =>
    pedir<CorrecaoFrase>('/professor/corrigir', enviar('POST', { idioma_id: idiomaId, frase })),
  questoesCurso: (idiomaId: number) => pedir<QuestaoRespondida[]>(`/curso-questoes?idioma_id=${idiomaId}`),
  responderQuestao: (idiomaId: number, dia: number, numero: number, certa: boolean) =>
    pedir<void>(`/curso-questoes/${idiomaId}/${dia}/${numero}`, enviar('PUT', { certa })),
  recomecarDia: (idiomaId: number, dia: number) => pedir<void>(`/curso-questoes/${idiomaId}/${dia}`, enviar('DELETE')),
  estatisticasRevisao: () => pedir<EstatisticasRevisao>('/revisao/estatisticas'),
  tracos: (caractere: string) => pedir<Tracos>(`/tracos/${encodeURIComponent(caractere)}`),
  filaRevisao: (idiomaId: number) => pedir<FilaRevisao>(`/revisao?idioma_id=${idiomaId}`),
  concluirTreino: (idiomaId: number, modo: ModoAtividade) =>
    pedir<TreinoConcluido>('/treino', enviar('POST', { idioma_id: idiomaId, modo })),
  responderRevisao: (id: number, nota: NotaRevisao, modo: ModoTreino) =>
    pedir<Palavra>(`/palavras/${id}/revisao`, enviar('POST', { nota, modo })),
  criarPalavra: (nova: { idioma_id: number; termo: string; traducao: string; nota: string; exemplo?: string }) =>
    pedir<Palavra>('/palavras', enviar('POST', nova)),
  alterarPalavra: (id: number, mudancas: { termo?: string; traducao?: string; nota?: string }) =>
    pedir<Palavra>(`/palavras/${id}`, enviar('PATCH', mudancas)),
  apagarPalavra: (id: number) => pedir<void>(`/palavras/${id}`, enviar('DELETE')),

  // Backup: o JSON é repassado como veio (o FastAPI valida o formato na importação).
  exportar: () => pedir<{ registros: unknown[]; palavras: unknown[] }>('/exportar'),
  importar: (backup: unknown) =>
    pedir<{ idiomas: number; registros: number; palavras: number; ignorados: number }>('/importar', enviar('POST', backup)),
}
