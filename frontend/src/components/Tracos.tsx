import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Tracos as DadosTracos } from '../api'
import { NIVEIS_HSK, useHsk } from '../hsk'
import BotaoAudio from './BotaoAudio'
import { Botao, Carregando, Erro } from './ui'
import { Secao } from './Sons'

// Aba "Traços" do chinês: a ordem de escrita de cada caractere do HSK 1 e 2, animada.
// Dados: Make Me a Hanzi (Arphic Public License), recortados por api/hanzi.py.

export default function Tracos() {
  const hsk = useHsk()
  const [escolhido, setEscolhido] = useState<string | null>(null)

  if (hsk.error) return <Erro erro={hsk.error} />
  if (!hsk.data) return <Carregando />
  // Os caracteres distintos, na ordem da lista; cada um fica no nível em que aparece primeiro.
  const nivelDe = new Map<string, number>()
  for (const p of hsk.data) for (const c of p.hanzi) if (!nivelDe.has(c)) nivelDe.set(c, p.nivel)
  const caracteres = [...nivelDe.keys()]
  const atual = escolhido ?? caracteres[0]
  const palavras = hsk.data.filter((p) => p.hanzi.includes(atual))

  return (
    <div className="flex flex-col gap-7">
      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
        <Quadro key={atual} caractere={atual} />
        <div className="flex flex-col gap-3">
          <h3 className="m-0 font-titulo text-secao font-bold">
            <span lang="zh-CN">{atual}</span> nas palavras do HSK
          </h3>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {palavras.map((p) => (
              <li key={p.hanzi} className="flex items-center gap-3 rounded-xl border border-borda bg-white px-3.5 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col">
                  <b lang="zh-CN" className="font-titulo text-lg">
                    {p.hanzi} <span className="text-base font-semibold text-coral-escuro">{p.pinyin}</span>{' '}
                    <span className="text-xs font-semibold text-cinza">HSK {p.nivel}</span>
                  </b>
                  <span className="truncate text-sm text-cinza" title={p.traducao}>
                    {p.traducao}
                  </span>
                </span>
                <BotaoAudio texto={p.hanzi} lingua="zh-CN" />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {NIVEIS_HSK.map((nivel) => {
        const doNivel = caracteres.filter((c) => nivelDe.get(c) === nivel)
        return (
          <Secao
            key={nivel}
            titulo={nivel === 1 ? `Os ${doNivel.length} caracteres do HSK 1` : `HSK ${nivel}: mais ${doNivel.length} caracteres`}
            descricao={nivel === 1 ? 'Escolha um para ver a ordem dos traços.' : `Os que aparecem pela primeira vez no HSK ${nivel}.`}
          >
            <div role="group" aria-label={`Caracteres do HSK ${nivel}`} className="flex flex-wrap gap-1.5">
              {doNivel.map((c) => (
                <button
                  key={c}
                  type="button"
                  lang="zh-CN"
                  aria-pressed={c === atual}
                  onClick={() => setEscolhido(c)}
                  className={`size-11 cursor-pointer rounded-lg border font-titulo text-xl ${
                    c === atual ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </Secao>
        )
      })}

      <p className="m-0 text-xs text-cinza">
        Traços:{' '}
        <a href="https://github.com/skishore/makemeahanzi" className="text-marinho">
          Make Me a Hanzi
        </a>{' '}
        (Arphic Public License).
      </p>
    </div>
  )
}

function Quadro({ caractere }: { caractere: string }) {
  const consulta = useQuery({ queryKey: ['tracos', caractere], queryFn: () => api.tracos(caractere), staleTime: Infinity })
  const [vez, setVez] = useState(0) // mudar a key do desenho recomeça a animação

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-borda bg-white p-5">
      {consulta.error ? (
        <p className="m-0 text-cinza">{consulta.error.message}</p>
      ) : !consulta.data ? (
        <div className="aspect-square w-full max-w-[280px]" />
      ) : (
        <>
          <Desenho key={vez} dados={consulta.data} />
          <p className="m-0 text-sm text-cinza">
            {consulta.data.tracos.length} {consulta.data.tracos.length === 1 ? 'traço' : 'traços'}
          </p>
          <Botao tamanho="p" onClick={() => setVez((v) => v + 1)}>
            ↻ Ver de novo
          </Botao>
        </>
      )}
    </div>
  )
}

// Comprimento da linha do meio (para o traço mais longo demorar mais).
const comprimento = (pontos: [number, number][]) =>
  pontos.slice(1).reduce((t, [x, y], i) => t + Math.hypot(x - pontos[i][0], y - pontos[i][1]), 0)

function Desenho({ dados }: { dados: DadosTracos }) {
  const id = useId() // ids únicos para os recortes (clipPath), mesmo com dois desenhos na tela
  // Cada traço começa quando o anterior termina (+ uma pausa curta).
  const duracoes = dados.medianas.map((m) => 0.25 + comprimento(m) / 1400)
  const tempos = duracoes.map((duracao, i) => ({
    duracao,
    atraso: 0.3 + duracoes.slice(0, i).reduce((t, d) => t + d + 0.15, 0),
  }))

  return (
    <svg
      viewBox="0 0 1024 1024"
      role="img"
      aria-label={`Ordem dos traços de ${dados.caractere}`}
      className="aspect-square w-full max-w-[280px] rounded-xl bg-creme"
    >
      {/* Guias do quadriculado de caligrafia: cruz e diagonais tracejadas */}
      <g stroke="#e3d6bd" strokeWidth="4" strokeDasharray="16 16">
        <path d="M512 0V1024M0 512H1024M0 0L1024 1024M1024 0L0 1024" />
      </g>
      {/* O sistema do Make Me a Hanzi tem o eixo y para cima: inverte e desce para caber na caixa. */}
      <g transform="scale(1, -1) translate(0, -900)">
        <defs>
          {dados.tracos.map((d, i) => (
            <clipPath key={i} id={`${id}-${i}`}>
              <path d={d} />
            </clipPath>
          ))}
        </defs>
        {/* O caractere inteiro, bem claro, por baixo */}
        {dados.tracos.map((d, i) => (
          <path key={i} d={d} fill="#e8dfcf" />
        ))}
        {/* A caneta: linha grossa pela mediana, recortada no formato do traço */}
        {dados.medianas.map((m, i) => (
          <path
            key={i}
            d={'M' + m.map(([x, y]) => `${x} ${y}`).join(' L')}
            clipPath={`url(#${id}-${i})`}
            fill="none"
            stroke="#1f2a3c"
            strokeWidth={190}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            style={{ animation: `tracar ${tempos[i].duracao}s linear ${tempos[i].atraso}s both` }}
          />
        ))}
      </g>
    </svg>
  )
}
