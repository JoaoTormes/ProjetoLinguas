import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma, type LinguaCurso } from '../api'
import { avisoTreino, compararFrase, contar, useMarcarTreino } from '../revisao'
import { classeCampo } from '../estilos'
import { falar, paraFalar, useVoz } from '../voz'
import { Botao, Carregando, Erro } from './ui'

// Modo Ditado da página Treinar: a voz lê uma frase do Curso A1 (diálogos e frases de socorro),
// você escreve o que ouviu e o site marca palavra por palavra. Não usa o SM-2 (frases não são palavras
// do vocabulário); terminar a rodada marca "Escrever frases" no checklist do dia.

const POR_RODADA = 5

type Frase = { texto: string; traducao: string }

export default function Ditado({ idioma, lingua, codigo }: { idioma: Idioma; lingua: LinguaCurso; codigo: string }) {
  const curso = useQuery({ queryKey: ['curso', lingua], queryFn: () => api.curso(lingua), staleTime: Infinity })
  const voz = useVoz(codigo)
  const [numero, setNumero] = useState(0)

  if (curso.error) return <Erro erro={curso.error} />
  if (!curso.data) return <Carregando />
  if (!voz) {
    return (
      <p className="mx-auto max-w-xl rounded-2xl border border-borda bg-white p-6 text-cinza">
        Este navegador não tem voz de {idioma.nome}: o ditado precisa dela. No Windows, instale em Configurações → Hora e idioma → Fala.
      </p>
    )
  }

  // Todas as frases do curso, na ordem: primeiro as de socorro (curtas), depois as falas dos diálogos.
  const frases: Frase[] = [
    ...curso.data.socorro.frases.map(({ texto, traducao }) => ({ texto, traducao })),
    ...curso.data.dialogos.flatMap((d) => d.falas.map(({ texto, traducao }) => ({ texto, traducao }))),
  ]
  // Cada rodada pega as próximas 5, dando a volta no fim da lista.
  const inicio = (numero * POR_RODADA) % frases.length
  const daRodada = [...frases.slice(inicio), ...frases.slice(0, inicio)].slice(0, POR_RODADA)

  return <Rodada key={numero} idioma={idioma} voz={voz} frases={daRodada} onNova={() => setNumero((n) => n + 1)} />
}

function Rodada({ idioma, voz, frases, onNova }: { idioma: Idioma; voz: SpeechSynthesisVoice; frases: Frase[]; onNova: () => void }) {
  const [indice, setIndice] = useState(0)
  const [acertos, setAcertos] = useState({ palavras: 0, total: 0 })
  const terminou = indice >= frases.length
  const marcar = useMarcarTreino(idioma, 'ditado', terminou)
  const aviso = avisoTreino(marcar.data)

  return (
    <section aria-label="Ditado" className="mx-auto flex w-full max-w-xl flex-col gap-4 rounded-2xl border border-borda bg-white p-6">
      {!terminou ? (
        <>
          <div className="flex justify-between gap-2 text-sm text-cinza">
            <span>
              Frase <b className="text-tinta">{indice + 1}</b> de {frases.length}
            </span>
            {acertos.total > 0 && <span>{Math.round((acertos.palavras * 100) / acertos.total)}% das palavras certas</span>}
          </div>
          <FraseDitado
            key={indice}
            frase={frases[indice]}
            voz={voz}
            nomeIdioma={idioma.nome}
            onProxima={(certas, total) => {
              setAcertos((a) => ({ palavras: a.palavras + certas, total: a.total + total }))
              setIndice((i) => i + 1)
            }}
          />
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <p className="m-0 font-titulo text-secao font-bold">Ditado concluído 🎉</p>
          <p className="m-0 text-cinza">
            {contar(acertos.palavras, 'palavra certa', 'palavras certas')} de {acertos.total} (
            {acertos.total ? Math.round((acertos.palavras * 100) / acertos.total) : 0}%).
          </p>
          {aviso && <p className="m-0 text-sm font-semibold text-marinho">{aviso}</p>}
          <Botao variante="destaque" className="mt-2 min-h-12 self-stretch" onClick={onNova}>
            Próximas frases
          </Botao>
        </div>
      )}
    </section>
  )
}

const COR = { certa: 'text-marinho', acento: 'text-[#9a6b00] underline decoration-wavy', faltou: 'text-coral-escuro line-through' }

function FraseDitado({
  frase,
  voz,
  nomeIdioma,
  onProxima,
}: {
  frase: Frase
  voz: SpeechSynthesisVoice
  nomeIdioma: string
  onProxima: (certas: number, total: number) => void
}) {
  const [texto, setTexto] = useState('')
  const [resultado, setResultado] = useState<ReturnType<typeof compararFrase> | null>(null)
  const ouvir = (velocidade: number) => falar(voz, paraFalar(frase.texto), undefined, velocidade)

  const conferir = (e: FormEvent) => {
    e.preventDefault()
    if (!resultado) setResultado(compararFrase(paraFalar(frase.texto), texto))
  }

  return (
    <form onSubmit={conferir} className="flex flex-col gap-3">
      <div className="flex flex-wrap justify-center gap-2 rounded-2xl bg-creme p-5">
        <Botao variante="primario" onClick={() => ouvir(0.8)}>
          ▶ Ouvir
        </Botao>
        <Botao onClick={() => ouvir(0.55)}>Devagar</Botao>
      </div>
      <textarea
        aria-label={`O que você ouviu, em ${nomeIdioma}`}
        lang={voz.lang}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        disabled={resultado !== null}
        rows={2}
        autoComplete="off"
        spellCheck={false}
        placeholder="Escreva a frase que ouviu"
        className={`${classeCampo} py-2.5 text-lg`}
      />
      {!resultado ? (
        <Botao type="submit" variante="destaque" className="min-h-12" disabled={!texto.trim()}>
          Conferir
        </Botao>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-lg leading-relaxed" lang={voz.lang}>
            {resultado.palavras.map((p, i) => (
              <span key={i} className={`font-semibold ${COR[p.estado]}`}>
                {p.texto}{' '}
              </span>
            ))}
          </p>
          <p className="m-0 text-cinza">{frase.traducao}</p>
          <p className="m-0 text-xs text-cinza">
            <span className="font-semibold text-marinho">azul</span>: certa · <span className="font-semibold text-[#9a6b00]">ondulado</span>
            : só o acento · <span className="font-semibold text-coral-escuro">riscada</span>: faltou ou errada
          </p>
          <Botao variante="destaque" className="min-h-12" onClick={() => onProxima(resultado.acertos, resultado.palavras.length)}>
            Continuar
          </Botao>
        </div>
      )}
    </form>
  )
}
