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

export type Palavra = {
  id: number
  idioma_id: number
  termo: string
  traducao: string
  nota: string
  criada_em: string
}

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
  criarPalavra: (nova: { idioma_id: number; termo: string; traducao: string; nota: string }) =>
    pedir<Palavra>('/palavras', enviar('POST', nova)),
  alterarPalavra: (id: number, mudancas: { termo?: string; traducao?: string; nota?: string }) =>
    pedir<Palavra>(`/palavras/${id}`, enviar('PATCH', mudancas)),
  apagarPalavra: (id: number) => pedir<void>(`/palavras/${id}`, enviar('DELETE')),

  // Backup: o JSON é repassado como veio (o FastAPI valida o formato na importação).
  exportar: () => pedir<{ registros: unknown[]; palavras: unknown[] }>('/exportar'),
  importar: (backup: unknown) =>
    pedir<{ idiomas: number; registros: number; palavras: number; ignorados: number }>('/importar', enviar('POST', backup)),
}
