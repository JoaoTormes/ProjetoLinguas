import { useEffect, useRef, useState } from 'react'
import type { Curso, Dialogo } from '../../api'
import { useFala } from '../../tocador'
import { falarEmSequencia, paraFalar } from '../../voz'
import { Botao } from '../ui'
import TextoRico from './TextoRico'

// Diálogos-modelo: leia, tente entender, só depois olhe a tradução. "Ouvir tudo" toca as falas em fila,
// com a voz um pouco mais grave para "você" e mais aguda para a outra pessoa.

type Props = { curso: Curso; aberto: number | null } // aberto: diálogo vindo do atalho do Roteiro (rola até ele)

export default function Dialogos({ curso, aberto }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-sm text-cinza">
        Leia em voz alta. Tente entender cada fala antes de abrir a tradução; clique numa palavra marcada para ouvir só ela.
      </p>
      {curso.dialogos.map((d) => (
        <CartaoDialogo key={d.numero} dialogo={d} destacado={d.numero === aberto} />
      ))}
      <Socorro curso={curso} />
    </div>
  )
}

function CartaoDialogo({ dialogo, destacado }: { dialogo: Dialogo; destacado: boolean }) {
  const fala = useFala()
  const [todas, setTodas] = useState(false) // mostrar todas as traduções
  const [abertas, setAbertas] = useState<Set<number>>(new Set()) // traduções abertas uma a uma
  const [atual, setAtual] = useState<number | null>(null) // fala tocando no "ouvir tudo"
  const cartao = useRef<HTMLElement>(null)

  useEffect(() => {
    if (destacado) cartao.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [destacado])

  const ouvirTudo = () => {
    if (!fala?.voz) return
    if (atual !== null) {
      speechSynthesis.cancel() // já tocando: o botão vira "Parar"
      setAtual(null)
      return
    }
    falarEmSequencia(
      fala.voz,
      dialogo.falas.map((f) => paraFalar(f.texto)),
      setAtual,
      dialogo.falas.map((f) => (f.voce ? 0.9 : 1.15)),
    )
  }
  const abrir = (i: number) => setAbertas((a) => new Set(a).add(i))

  return (
    <section
      ref={cartao}
      aria-label={`Diálogo ${dialogo.numero}`}
      className={`flex scroll-mt-4 flex-col gap-3 rounded-2xl border p-4 ${destacado ? 'border-coral' : 'border-borda'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 font-titulo text-lg font-bold">
          Diálogo {dialogo.numero}: {dialogo.titulo}
          <span className="ml-2 text-sm font-normal text-cinza">semana {dialogo.semana}</span>
        </h3>
        <div className="flex gap-2">
          <Botao tamanho="p" disabled={!fala?.voz} onClick={ouvirTudo}>
            {atual !== null ? 'Parar' : 'Ouvir tudo'}
          </Botao>
          <Botao tamanho="p" aria-pressed={todas} onClick={() => setTodas(!todas)}>
            {todas ? 'Esconder traduções' : 'Mostrar traduções'}
          </Botao>
        </div>
      </div>

      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {dialogo.falas.map((f, i) => {
          const chave = `dialogo-${dialogo.numero}-${i}`
          const tocando = atual === i || fala?.tocando === chave
          const mostrar = todas || abertas.has(i)
          return (
            <li
              key={i}
              className={`flex gap-3 rounded-xl px-3 py-2.5 ${f.voce ? 'bg-[#fff4f2]' : 'bg-creme'} ${tocando ? 'ring-2 ring-coral' : ''}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span
                  className={`text-xs font-bold tracking-wide uppercase ${f.voce ? 'text-coral-escuro' : 'text-marinho'}`}
                  lang={fala?.lang}
                >
                  {f.quem}
                  {f.voce && <span className="ml-1 font-semibold text-cinza normal-case">(você)</span>}
                </span>
                <span lang={fala?.lang} className="text-lg">
                  {f.texto}
                </span>
                {f.som && <span className="text-sm text-cinza">"{f.som}"</span>}
                {mostrar ? (
                  <span className="text-sm text-marinho italic">{f.traducao}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => abrir(i)}
                    className="cursor-pointer self-start border-0 bg-transparent p-0 text-sm text-cinza underline decoration-dotted"
                  >
                    ver tradução
                  </button>
                )}
              </span>
              {fala?.voz && (
                <button
                  type="button"
                  onClick={() => fala.tocar(chave, paraFalar(f.texto))}
                  aria-label={`Ouvir a fala de ${f.quem}`}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center self-center rounded-full border border-borda bg-white text-marinho hover:border-cinza"
                >
                  <IconeSom />
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {dialogo.nota && (
        <p className="m-0 text-sm text-cinza">
          <TextoRico texto={dialogo.nota} />
        </p>
      )}
    </section>
  )
}

function Socorro({ curso }: { curso: Curso }) {
  const fala = useFala()
  return (
    <section aria-label="Frases de socorro" className="flex flex-col gap-3 rounded-2xl border border-borda p-4">
      <div>
        <h3 className="m-0 font-titulo text-lg font-bold">Frases de socorro</h3>
        <p className="m-0 text-sm text-cinza">Para quando a conversa travar. Vale decorar.</p>
      </div>
      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        {curso.socorro.frases.map((f) => {
          const chave = `socorro-${f.texto}`
          return (
            <li key={f.texto} className="flex items-center gap-3 rounded-xl border border-borda bg-white px-3 py-2">
              <span className="flex min-w-0 flex-1 flex-col">
                <b lang={fala?.lang}>{f.texto}</b>
                {f.som && <span className="text-xs text-cinza">"{f.som}"</span>}
                <span className="text-sm text-cinza">{f.traducao}</span>
              </span>
              {fala?.voz && (
                <button
                  type="button"
                  onClick={() => fala.tocar(chave, paraFalar(f.texto))}
                  aria-label={`Ouvir "${paraFalar(f.texto)}"`}
                  className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-borda bg-white text-marinho hover:border-cinza ${
                    fala.tocando === chave ? 'ring-2 ring-coral' : ''
                  }`}
                >
                  <IconeSom />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {curso.socorro.nota && <p className="m-0 text-sm text-cinza">{curso.socorro.nota}</p>}
    </section>
  )
}

export function IconeSom() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
      <path d="M15.5 9a4 4 0 0 1 0 6" />
      <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  )
}
