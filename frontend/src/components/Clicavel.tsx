import { createContext, useContext, useState, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type Palavra } from '../api'
import { chave } from '../catalogos'
import { fraseDe, pedacos, type Glosa } from '../dados/leituras'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'
import { Botao, MensagemErro } from './ui'

// Texto com palavras clicáveis, usado pela aba Leitura (textos e documentos do dia a dia).
// O "provedor" guarda o glossário e a palavra escolhida; qualquer <Clicavel> dentro dele usa os mesmos dados
// (é um Context do React: evita passar glossário e escolha de componente em componente).
//   <ProvedorClicavel glossario={...} nomes={...}>
//     <Clicavel texto="Bonjour !" />     ...em qualquer lugar do desenho...
//     <PalavraEscolhida idioma={...} minhas={...} />
//   </ProvedorClicavel>

// a palavra clicada, como está no texto, e a frase onde ela está (vai junto para o vocabulário)
type Escolhida = { chave: string; texto: string; frase: string }
type Dados = {
  glossario: Record<string, Glosa>
  nomes: Set<string>
  escolhida: Escolhida | null
  escolher: (e: Escolhida) => void
}

const Contexto = createContext<Dados | null>(null)

function useDados(): Dados {
  const dados = useContext(Contexto)
  if (!dados) throw new Error('Clicavel precisa estar dentro de um ProvedorClicavel')
  return dados
}

type PropsProvedor = { glossario: Record<string, Glosa>; nomes: Set<string>; children: ReactNode }

export function ProvedorClicavel({ glossario, nomes, children }: PropsProvedor) {
  const [escolhida, escolher] = useState<Escolhida | null>(null)
  return <Contexto.Provider value={{ glossario, nomes, escolhida, escolher }}>{children}</Contexto.Provider>
}

// Quebra o texto em palavras e pontuação; as palavras do glossário viram botões.
// Números, símbolos e nomes próprios ficam como texto normal.
export function Clicavel({ texto }: { texto: string }) {
  const { glossario, nomes, escolhida, escolher } = useDados()
  const partes = pedacos(texto, glossario, nomes) // o glossário só é usado para cortar o chinês
  return (
    <>
      {partes.map((p, i) => {
        const g = p.chave && !nomes.has(p.chave) ? glossario[p.chave] : undefined
        // Pontuação logo depois de uma palavra-botão já foi desenhada junto com ela (abaixo).
        if (grudaNaAnterior(partes, i)) return null
        if (!g || !p.chave) return <span key={i}>{p.texto}</span>
        const palavra = p.chave
        const seguinte = grudaNaAnterior(partes, i + 1) ? partes[i + 1].texto : ''
        const botao = (
          <button
            key={i}
            type="button"
            onClick={() => escolher({ chave: palavra, texto: p.texto, frase: fraseDe(partes, i) })}
            aria-label={`${p.texto}: ${g.traducao}`}
            className={`cursor-pointer rounded border-0 px-0.5 font-[inherit] text-[length:inherit] text-inherit underline decoration-dotted decoration-current/50 underline-offset-4 ${
              escolhida?.chave === palavra ? 'bg-marinho text-white!' : 'bg-transparent hover:bg-areia'
            }`}
          >
            {p.texto}
          </button>
        )
        // O navegador pode quebrar a linha entre um botão e o texto seguinte, deixando "。" ou "," no começo
        // da linha. whitespace-nowrap junta o botão e a pontuação num bloco só.
        return seguinte ? (
          <span key={i} className="whitespace-nowrap">
            {botao}
            {seguinte}
          </span>
        ) : (
          <span key={i}>{botao}</span>
        )
      })}
    </>
  )
}

// O pedaço i é pontuação (começa com um sinal que não pode abrir linha) logo depois de uma palavra do glossário?
const PONTUACAO_FINAL = /^[，。！？、：；”’）》.,!?;:»)…]/
function grudaNaAnterior(partes: { texto: string; chave: string | null }[], i: number) {
  return i > 0 && i < partes.length && partes[i].chave === null && PONTUACAO_FINAL.test(partes[i].texto) && partes[i - 1].chave !== null
}

// O cartão da palavra escolhida (ou a dica, se nenhuma foi clicada ainda).
export function PalavraEscolhida({ idioma, codigo, minhas }: { idioma: Idioma; codigo: string; minhas: Palavra[] }) {
  const { glossario, escolhida } = useDados()
  const glosa = escolhida ? glossario[escolhida.chave] : undefined
  if (!glosa || !escolhida) return <p className="m-0 text-sm text-cinza">Toque numa palavra sublinhada para ver a tradução.</p>
  return (
    <CartaoPalavra
      key={escolhida.chave}
      vista={glosa.exibir ?? escolhida.texto}
      frase={escolhida.frase}
      glosa={glosa}
      idioma={idioma}
      codigo={codigo}
      minhas={minhas}
    />
  )
}

// Compara sem o acento tônico do russo e sem maiúsculas.
const semAcento = (t: string) => t.replace(/\u0301/g, '').toLowerCase()

// vista: a forma que está no texto (живу́, J'aime). glosa.termo: a forma de dicionário que vai para o vocabulário (жить, aimer).
// frase: a frase do texto com a palavra entre ** (vira o "exemplo" da palavra, mostrado na revisão).
type PropsCartao = { vista: string; frase: string; glosa: Glosa; idioma: Idioma; codigo: string; minhas: Palavra[] }

function CartaoPalavra({ vista, frase, glosa, idioma, codigo, minhas }: PropsCartao) {
  const cliente = useQueryClient()
  const adicionar = useMutation({
    mutationFn: () =>
      api.criarPalavra({
        idioma_id: idioma.id,
        termo: glosa.termo,
        traducao: glosa.traducao,
        nota: glosa.leitura ?? glosa.exibir ?? '',
        exemplo: frase,
      }),
    onSuccess: () =>
      Promise.all([cliente.invalidateQueries({ queryKey: ['palavras'] }), cliente.invalidateQueries({ queryKey: ['metas'] })]),
  })
  const jaTenho = minhas.some((p) => chave(p.termo) === chave(glosa.termo))

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-borda bg-white px-4 py-3">
      <span className="flex min-w-0 flex-1 flex-col">
        <b lang={codigo} className="font-titulo text-lg">
          {vista}
        </b>
        {glosa.leitura && <span className="text-marinho">{glosa.leitura}</span>}
        <span className="text-sm text-cinza">{glosa.traducao}</span>
        {semAcento(vista) !== semAcento(glosa.termo) && (
          <span className="text-xs text-cinza">
            No vocabulário entra como: <b lang={codigo}>{glosa.termo}</b>
          </span>
        )}
        {adicionar.error && <MensagemErro>{adicionar.error.message}</MensagemErro>}
      </span>
      <BotaoAudio texto={paraFalar(vista)} lingua={codigo} />
      {jaTenho || adicionar.isSuccess ? (
        <span className="text-sm font-semibold text-marinho">✓ no vocabulário</span>
      ) : (
        <Botao tamanho="p" onClick={() => adicionar.mutate()} disabled={adicionar.isPending}>
          {adicionar.isPending ? '...' : '+ Adicionar'}
        </Botao>
      )}
    </div>
  )
}
