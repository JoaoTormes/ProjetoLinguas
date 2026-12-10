import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, type VerbeteRu, type VerbeteZh } from '../api'

// Sugestões do dicionário embaixo do campo "Palavra" (chinês: CC-CEDICT; russo: OpenRussian).
// Digite 你好 / "nihao" / "hello", ou дом / "house": clicando numa sugestão, o formulário se preenche sozinho.

export type Preenchimento = { termo: string; traducao: string; nota: string }
export type LinguaDicionario = 'zh' | 'ru'

// Um verbete de qualquer dicionário, já no formato que a lista desenha.
type Sugestao = {
  chave: string
  principal: string // a palavra em destaque (hanzi, ou russo com acento tônico)
  variante?: string // forma tradicional do hanzi, quando é diferente
  leitura: string // pinyin, ou classe gramatical do russo
  significados: string
  posicao?: number | null // lugar no ranking de frequência (só russo)
  preencher: Preenchimento
}

// Os 3 primeiros sentidos bastam (o campo tradução aceita até 200 caracteres).
const resumir = (significados: string) => significados.split('; ').slice(0, 3).join('; ').slice(0, 200)

const doChines = (v: VerbeteZh, i: number): Sugestao => ({
  chave: `${v.tradicional}-${v.pinyin}-${i}`,
  principal: v.simplificado,
  variante: v.tradicional !== v.simplificado ? v.tradicional : undefined,
  leitura: v.pinyin,
  significados: v.significados,
  preencher: { termo: v.simplificado, traducao: resumir(v.significados), nota: v.pinyin },
})

const doRusso = (v: VerbeteRu, i: number): Sugestao => {
  const classe = v.detalhe ? `${v.classe}, ${v.detalhe}` : v.classe
  return {
    chave: `${v.palavra}-${v.classe}-${i}`,
    principal: v.acentuada,
    leitura: classe,
    significados: v.significados,
    posicao: v.posicao,
    // Termo sem o acento (como se escreve); a nota guarda a pronúncia com a sílaba tônica marcada.
    preencher: { termo: v.palavra, traducao: resumir(v.significados), nota: `${v.acentuada} · ${classe}` },
  }
}

const FONTES: Record<LinguaDicionario, { buscar: (q: string) => Promise<Sugestao[]>; lang: string; credito: string }> = {
  zh: { buscar: async (q) => (await api.dicionario(q)).map(doChines), lang: 'zh-CN', credito: 'CC-CEDICT (CC BY-SA 4.0), MDBG.' },
  ru: {
    buscar: async (q) => (await api.dicionarioRu(q)).map(doRusso),
    lang: 'ru',
    credito: 'OpenRussian.org (CC BY-SA 4.0); frequência: FrequencyWords/OpenSubtitles.',
  },
}

// "Debounce": só devolve o valor novo depois que ele fica parado por alguns milissegundos.
// Assim a busca não dispara a cada letra digitada, só quando você dá uma pausa.
function useValorParado(valor: string, espera = 250): string {
  const [parado, setParado] = useState(valor)
  useEffect(() => {
    const relogio = setTimeout(() => setParado(valor), espera)
    return () => clearTimeout(relogio) // digitou de novo antes do tempo: cancela e recomeça
  }, [valor, espera])
  return parado
}

type Props = {
  lingua: LinguaDicionario
  texto: string // o que está no campo "Palavra"
  onEscolher: (preenchimento: Preenchimento) => void
}

export default function SugestoesDicionario({ lingua, texto, onEscolher }: Props) {
  const fonte = FONTES[lingua]
  const termo = useValorParado(texto.trim())
  const busca = useQuery({
    queryKey: ['dicionario', lingua, termo],
    queryFn: () => fonte.buscar(termo),
    enabled: termo.length > 0,
    staleTime: Infinity, // o dicionário não muda enquanto você usa o site
    placeholderData: keepPreviousData, // mantém a lista anterior enquanto a nova chega (sem "piscar")
  })

  if (!texto.trim()) return null
  const sugestoes = busca.data ?? []

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-areia bg-creme p-2">
      <span className="px-1.5 text-xs font-semibold text-cinza">
        Dicionário {busca.isFetching ? '· buscando...' : sugestoes.length ? '· clique para preencher' : ''}
      </span>
      {busca.error && <span className="px-1.5 text-sm text-coral-escuro">Não consegui buscar: {busca.error.message}</span>}
      {!busca.isFetching && !busca.error && termo && sugestoes.length === 0 && (
        <span className="px-1.5 text-sm text-cinza">Nada no dicionário para "{termo}".</span>
      )}
      <ul className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0">
        {sugestoes.slice(0, 8).map((s) => (
          <li key={s.chave}>
            <button
              type="button"
              onClick={() => onEscolher(s.preencher)}
              className="flex w-full cursor-pointer flex-wrap items-baseline gap-x-2.5 gap-y-0.5 rounded-lg sm:flex-nowrap border-0 bg-white px-3 py-2 text-left hover:bg-areia"
            >
              <b lang={fonte.lang} className="shrink-0 text-lg">
                {s.principal}
                {s.variante && <span className="ml-1 text-sm font-normal text-cinza">({s.variante})</span>}
              </b>
              <span className="shrink-0 text-sm font-semibold text-marinho">{s.leitura}</span>
              {/* No celular, a tradução desce para uma linha inteira (basis-full); a partir de sm, divide a linha. */}
              <span className="min-w-0 basis-full truncate text-sm text-cinza sm:basis-auto sm:flex-1" title={s.significados}>
                {s.significados}
              </span>
              {s.posicao != null && s.posicao <= 5000 && (
                <span
                  className="ml-auto shrink-0 text-xs text-cinza max-sm:order-first max-sm:hidden"
                  title="Posição na lista de palavras mais usadas"
                >
                  nº {s.posicao}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <span className="px-1.5 text-xs text-cinza">{fonte.credito}</span>
    </div>
  )
}
