import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type Palavra } from '../api'
import { chave, linguaDoIdioma } from '../catalogos'
import { LEITURAS, NOMES, pedacos, type Glosa, type Leitura as Texto } from '../dados/leituras'
import { avisoTreino, useMarcarTreino } from '../revisao'
import { falar, paraFalar, useVoz } from '../voz'
import BotaoAudio from './BotaoAudio'
import { Botao, MensagemErro } from './ui'

// Aba "Leitura" do Vocabulário (francês e russo): textos curtos A1 com cada palavra clicável.
// Clicar mostra a forma de dicionário e a tradução, com o áudio e o botão de adicionar ao vocabulário.
// "Terminei de ler" marca "Ler um texto curto" no checklist do dia.

// Compara sem o acento tônico do russo e sem maiúsculas.
const semAcento = (t: string) => t.replace(/\u0301/g, '').toLowerCase()

type Props = { idioma: Idioma; lingua: 'frances' | 'russo'; minhas: Palavra[] }

export default function Leitura({ idioma, lingua, minhas }: Props) {
  const textos = LEITURAS[lingua]
  const [indice, setIndice] = useState(0)

  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Textos" className="flex flex-wrap gap-2">
        {textos.map((t, i) => (
          <button
            key={t.titulo}
            type="button"
            aria-pressed={i === indice}
            onClick={() => setIndice(i)}
            className={`inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold ${
              i === indice ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
            }`}
          >
            <span lang={lingua === 'frances' ? 'fr' : 'ru'}>{t.titulo}</span>
          </button>
        ))}
      </div>
      {/* key: trocar de texto limpa a palavra escolhida e a tradução aberta */}
      <TextoClicavel key={indice} texto={textos[indice]} idioma={idioma} minhas={minhas} />
    </div>
  )
}

function TextoClicavel({ texto, idioma, minhas }: { texto: Texto; idioma: Idioma; minhas: Palavra[] }) {
  const codigo = linguaDoIdioma(idioma) ?? ''
  const voz = useVoz(codigo)
  const [escolhida, setEscolhida] = useState<{ chave: string; texto: string } | null>(null) // a palavra clicada, como está no texto
  const [traduzido, setTraduzido] = useState(false)
  const [terminou, setTerminou] = useState(false)
  const marcar = useMarcarTreino(idioma, 'leitura', terminou)
  const aviso = avisoTreino(marcar.data)
  const glosa = escolhida ? texto.glossario[escolhida.chave] : null

  return (
    <article className="flex flex-col gap-4">
      <p lang={codigo} className="m-0 rounded-2xl bg-creme p-5 text-xl leading-loose">
        {pedacos(texto.texto).map((p, i) => {
          const g = p.chave && !NOMES.has(p.chave) ? texto.glossario[p.chave] : undefined
          if (!g) return <span key={i}>{p.texto}</span>
          return (
            <button
              key={i}
              type="button"
              onClick={() => setEscolhida({ chave: p.chave!, texto: p.texto })}
              aria-label={`${p.texto}: ${g.traducao}`}
              className={`cursor-pointer rounded border-0 px-0.5 font-[inherit] text-[length:inherit] underline decoration-dotted decoration-cinza underline-offset-4 ${
                escolhida?.chave === p.chave ? 'bg-marinho text-white' : 'bg-transparent text-tinta hover:bg-areia'
              }`}
            >
              {p.texto}
            </button>
          )
        })}
      </p>

      {glosa && escolhida && (
        <CartaoPalavra
          key={escolhida.chave}
          vista={glosa.exibir ?? escolhida.texto}
          glosa={glosa}
          idioma={idioma}
          codigo={codigo}
          minhas={minhas}
        />
      )}
      {!glosa && <p className="m-0 text-sm text-cinza">Toque numa palavra sublinhada para ver a tradução.</p>}

      <div className="flex flex-wrap gap-2">
        {voz && (
          <Botao tamanho="p" onClick={() => falar(voz, paraFalar(texto.texto))}>
            ▶ Ouvir o texto
          </Botao>
        )}
        <Botao tamanho="p" onClick={() => setTraduzido((t) => !t)}>
          {traduzido ? 'Esconder tradução' : 'Mostrar tradução'}
        </Botao>
      </div>
      {traduzido && <p className="m-0 border-l-3 border-areia pl-4 text-cinza">{texto.traducao}</p>}

      <div className="flex flex-col items-start gap-1 border-t border-areia pt-4">
        <Botao variante="destaque" onClick={() => setTerminou(true)} disabled={terminou}>
          {terminou ? '✓ Leitura concluída' : 'Terminei de ler'}
        </Botao>
        {aviso && <p className="m-0 text-sm font-semibold text-marinho">{aviso}</p>}
      </div>
    </article>
  )
}

// vista: a forma que está no texto (живу́, J'aime). glosa.termo: a forma de dicionário que vai para o vocabulário (жить, aimer).
type PropsCartao = { vista: string; glosa: Glosa; idioma: Idioma; codigo: string; minhas: Palavra[] }

function CartaoPalavra({ vista, glosa, idioma, codigo, minhas }: PropsCartao) {
  const cliente = useQueryClient()
  const adicionar = useMutation({
    mutationFn: () => api.criarPalavra({ idioma_id: idioma.id, termo: glosa.termo, traducao: glosa.traducao, nota: glosa.exibir ?? '' }),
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
