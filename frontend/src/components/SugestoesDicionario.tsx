import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, type VerbeteZh } from '../api'

// Sugestões do dicionário CC-CEDICT embaixo do campo "Palavra" (só no chinês).
// Digite 你好, "nihao" ou "hello": clicando numa sugestão, o formulário se preenche sozinho.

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
  texto: string // o que está no campo "Palavra"
  onEscolher: (verbete: VerbeteZh) => void
}

export default function SugestoesDicionario({ texto, onEscolher }: Props) {
  const termo = useValorParado(texto.trim())
  const busca = useQuery({
    queryKey: ['dicionario', termo],
    queryFn: () => api.dicionario(termo),
    enabled: termo.length > 0,
    staleTime: Infinity, // o dicionário não muda enquanto você usa o site
    placeholderData: keepPreviousData, // mantém a lista anterior enquanto a nova chega (sem "piscar")
  })

  if (!texto.trim()) return null
  const verbetes = busca.data ?? []

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-areia bg-creme p-2">
      <span className="px-1.5 text-xs font-semibold text-cinza">
        Dicionário {busca.isFetching ? '· buscando...' : verbetes.length ? '· clique para preencher' : ''}
      </span>
      {busca.error && <span className="px-1.5 text-sm text-coral-escuro">Não consegui buscar: {busca.error.message}</span>}
      {!busca.isFetching && !busca.error && termo && verbetes.length === 0 && (
        <span className="px-1.5 text-sm text-cinza">Nada no dicionário para "{termo}".</span>
      )}
      <ul className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0">
        {verbetes.slice(0, 8).map((v, i) => (
          <li key={`${v.tradicional}-${v.pinyin}-${i}`}>
            <button
              type="button"
              onClick={() => onEscolher(v)}
              className="flex w-full cursor-pointer items-baseline gap-2.5 rounded-lg border-0 bg-white px-3 py-2 text-left hover:bg-areia"
            >
              <b lang="zh-CN" className="shrink-0 text-lg">
                {v.simplificado}
                {v.tradicional !== v.simplificado && <span className="ml-1 text-sm font-normal text-cinza">({v.tradicional})</span>}
              </b>
              <span className="shrink-0 text-sm font-semibold text-marinho">{v.pinyin}</span>
              <span className="min-w-0 truncate text-sm text-cinza" title={v.significados}>
                {v.significados}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <span className="px-1.5 text-xs text-cinza">CC-CEDICT (CC BY-SA 4.0), MDBG.</span>
    </div>
  )
}
