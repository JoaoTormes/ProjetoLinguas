import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma, type LinguaCurso } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { generoFrances, generoRusso, NOME, type Genero, type ItemGenero } from '../genero'
import { avisoTreino, contar, embaralhar, useMarcarTreino } from '../revisao'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'
import { Botao, Carregando, Erro } from './ui'

// Modo "Gênero" da página Treinar: a palavra aparece sem artigo e você escolhe o gênero.
// As palavras vêm do vocabulário do Curso A1 e das suas (só as que dá para saber o gênero: genero.ts).
// Não usa o SM-2; terminar a rodada marca "Vocabulário" no checklist.

const POR_RODADA = 10
const OPCOES: Record<LinguaCurso, { genero: Genero; rotulo: string }[]> = {
  frances: [
    { genero: 'm', rotulo: 'le (masculino)' },
    { genero: 'f', rotulo: 'la (feminino)' },
  ],
  russo: [
    { genero: 'm', rotulo: 'он · masculino' },
    { genero: 'f', rotulo: 'она́ · feminino' },
    { genero: 'n', rotulo: 'оно́ · neutro' },
  ],
}

export default function GeneroTreino({ idioma, lingua }: { idioma: Idioma; lingua: LinguaCurso }) {
  const minhas = useQuery({ queryKey: ['palavras', idioma.id], queryFn: () => api.palavras(idioma.id) })
  const curso = useQuery({ queryKey: ['curso', lingua], queryFn: () => api.curso(lingua), staleTime: Infinity })
  const [numero, setNumero] = useState(0)
  // Sorteada ao abrir: senão a primeira rodada seria sempre a mesma.
  const [semente] = useState(() => Math.floor(Math.random() * 1_000_000))

  if (curso.error) return <Erro erro={curso.error} />
  if (!curso.data || !minhas.data) return <Carregando />
  const analisar = lingua === 'frances' ? generoFrances : generoRusso
  // Suas palavras primeiro, depois as do curso; a mesma palavra não entra duas vezes.
  const porTermo = new Map<string, ItemGenero>()
  for (const p of [...minhas.data, ...curso.data.vocabulario.flatMap((t) => t.palavras)]) {
    const item = analisar(p)
    if (item && !porTermo.has(item.termo.toLowerCase())) porTermo.set(item.termo.toLowerCase(), item)
  }
  const todos = [...porTermo.values()]
  const daRodada = embaralhar(todos, semente + numero * 7919).slice(0, POR_RODADA)

  return <Rodada key={numero} idioma={idioma} lingua={lingua} itens={daRodada} onNova={() => setNumero((n) => n + 1)} />
}

function Rodada({ idioma, lingua, itens, onNova }: { idioma: Idioma; lingua: LinguaCurso; itens: ItemGenero[]; onNova: () => void }) {
  const [indice, setIndice] = useState(0)
  const [certas, setCertas] = useState(0)
  const [escolha, setEscolha] = useState<Genero | null>(null)
  const terminou = indice >= itens.length
  const marcar = useMarcarTreino(idioma, 'genero', terminou && itens.length > 0)
  const aviso = avisoTreino(marcar.data)
  const codigo = linguaDoIdioma(idioma) ?? ''

  if (itens.length === 0) return <p className="mx-auto max-w-xl text-cinza">Nenhum substantivo para treinar.</p>
  if (terminou) {
    return (
      <section
        aria-label="Gênero"
        className="mx-auto flex w-full max-w-xl flex-col items-center gap-2 rounded-2xl border border-borda bg-white p-6 text-center"
      >
        <p className="m-0 font-titulo text-secao font-bold">Rodada concluída 🎉</p>
        <p className="m-0 text-cinza">
          {contar(certas, 'acerto', 'acertos')} em {itens.length}.
        </p>
        {aviso && <p className="m-0 text-sm font-semibold text-marinho">{aviso}</p>}
        <Botao variante="destaque" className="mt-2 min-h-12 self-stretch" onClick={onNova}>
          Nova rodada
        </Botao>
      </section>
    )
  }

  const item = itens[indice]
  const acertou = escolha === item.genero
  const proxima = () => {
    setEscolha(null)
    setIndice((i) => i + 1)
  }

  return (
    <section aria-label="Gênero" className="mx-auto flex w-full max-w-xl flex-col gap-4 rounded-2xl border border-borda bg-white p-6">
      <div className="flex justify-between text-sm text-cinza">
        <span>
          <b className="text-tinta">{itens.length - indice}</b> restantes
        </span>
        {indice > 0 && <span>{contar(certas, 'acerto', 'acertos')}</span>}
      </div>
      <div className="flex flex-col items-center gap-1 rounded-2xl bg-creme p-6 text-center">
        <span className="text-xs font-semibold text-cinza uppercase">Qual o gênero?</span>
        <span lang={codigo} className="font-titulo text-titulo font-bold">
          {item.mostrar}
        </span>
        <BotaoAudio texto={paraFalar(item.termo)} lingua={codigo} />
      </div>
      <div className={`grid gap-2 ${OPCOES[lingua].length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {OPCOES[lingua].map((o) => {
          const estado = !escolha
            ? ''
            : o.genero === item.genero
              ? 'border-marinho! bg-marinho! text-white!'
              : o.genero === escolha
                ? 'border-coral! line-through'
                : 'opacity-60'
          return (
            <Botao
              key={o.genero}
              className={`min-h-12 whitespace-normal! ${estado}`}
              aria-disabled={escolha !== null}
              onClick={() => {
                if (escolha) return
                setEscolha(o.genero)
                if (o.genero === item.genero) setCertas((c) => c + 1)
              }}
            >
              {o.rotulo}
            </Botao>
          )
        })}
      </div>
      {escolha && (
        <div className="flex flex-col gap-2">
          <p className={`m-0 text-center font-bold ${acertou ? 'text-marinho' : 'text-coral-escuro'}`}>
            {acertou ? 'Certo!' : `É ${NOME[item.genero]}.`} <span lang={codigo}>{item.termo}</span> · {item.traducao}
          </p>
          <p className="m-0 text-center text-sm text-cinza">{item.explicacao}</p>
          <Botao variante="destaque" className="min-h-12" onClick={proxima}>
            Continuar
          </Botao>
        </div>
      )}
    </section>
  )
}
