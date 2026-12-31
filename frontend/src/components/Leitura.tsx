import { useState } from 'react'
import { type Idioma, type Palavra } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { classePilula } from '../estilos'
import { LEITURAS, NOMES, type Leitura as Texto, type LinguaLeitura } from '../dados/leituras'
import { avisoTreino, useMarcarTreino } from '../revisao'
import { falar, paraFalar, useVoz } from '../voz'
import { Clicavel, PalavraEscolhida, ProvedorClicavel } from './Clicavel'
import Cotidiano from './Cotidiano'
import { Botao } from './ui'

// Aba "Leitura" do Vocabulário. Francês e russo têm dois grupos (o chinês, por enquanto, só os Textos):
// - Textos: textos curtos A1 com cada palavra clicável; "Terminei de ler" marca "Ler um texto curto".
// - Dia a dia: cardápio, mensagens, horário de trem... com perguntas práticas (components/Cotidiano.tsx).

type Props = { idioma: Idioma; lingua: LinguaLeitura; minhas: Palavra[] }
type Grupo = 'textos' | 'cotidiano'

const GRUPOS: [Grupo, string][] = [
  ['textos', 'Textos'],
  ['cotidiano', 'Dia a dia'],
]

export default function Leitura({ idioma, lingua, minhas }: Props) {
  const [grupo, setGrupo] = useState<Grupo>('textos')
  if (lingua === 'chines') return <Textos idioma={idioma} lingua={lingua} minhas={minhas} />
  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Tipo de leitura" className="flex gap-1 self-start rounded-full bg-creme p-1">
        {GRUPOS.map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={grupo === id}
            onClick={() => setGrupo(id)}
            className={`min-h-9 cursor-pointer rounded-full border-0 px-4 text-sm font-semibold ${
              grupo === id ? 'bg-white text-tinta shadow-sm' : 'bg-transparent text-cinza hover:text-tinta'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {grupo === 'textos' ? (
        <Textos idioma={idioma} lingua={lingua} minhas={minhas} />
      ) : (
        <Cotidiano idioma={idioma} lingua={lingua} minhas={minhas} />
      )}
    </div>
  )
}

function Textos({ idioma, lingua, minhas }: Props) {
  const textos = LEITURAS[lingua]
  const [indice, setIndice] = useState(0)

  return (
    <>
      <div role="group" aria-label="Textos" className="flex flex-wrap gap-2">
        {textos.map((t, i) => (
          <button
            key={t.titulo}
            type="button"
            aria-pressed={i === indice}
            onClick={() => setIndice(i)}
            className={classePilula(i === indice)}
          >
            <span lang={{ frances: 'fr', russo: 'ru', chines: 'zh' }[lingua]}>{t.titulo}</span>
          </button>
        ))}
      </div>
      {/* key: trocar de texto limpa a palavra escolhida e a tradução aberta */}
      <ProvedorClicavel key={indice} glossario={textos[indice].glossario} nomes={NOMES}>
        <TextoClicavel texto={textos[indice]} idioma={idioma} minhas={minhas} />
      </ProvedorClicavel>
    </>
  )
}

function TextoClicavel({ texto, idioma, minhas }: { texto: Texto; idioma: Idioma; minhas: Palavra[] }) {
  const codigo = linguaDoIdioma(idioma) ?? ''
  const voz = useVoz(codigo)
  const [traduzido, setTraduzido] = useState(false)
  const [terminou, setTerminou] = useState(false)
  const marcar = useMarcarTreino(idioma, 'leitura', terminou)
  const aviso = avisoTreino(marcar.data)

  return (
    <article className="flex flex-col gap-4">
      <p lang={codigo} className="m-0 rounded-2xl bg-creme p-5 text-xl leading-loose">
        <Clicavel texto={texto.texto} />
      </p>

      <PalavraEscolhida idioma={idioma} codigo={codigo} minhas={minhas} />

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
