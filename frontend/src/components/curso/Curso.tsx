import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma, type LinguaCurso, type Palavra } from '../../api'
import { ContextoFala, useTocador } from '../../tocador'
import { CatalogoCurso } from '../Catalogo'
import { AvisoSemVoz } from '../Sons'
import { Carregando, Erro } from '../ui'
import { paraISO } from '../../datas'
import Caderno from './Caderno'
import Dialogos from './Dialogos'
import Exercicios from './Exercicios'
import FalsosAmigos from './FalsosAmigos'
import { caderno, useQuestoes } from './questoes'
import Roteiro, { type Destino } from './Roteiro'
import TextoRico, { Blocos } from './TextoRico'

// Aba "Curso A1" do Vocabulário (francês e russo). O conteúdo vem de GET /api/curso/<lingua>,
// que lê o JSON gerado dos planos em docs/planos/ (python -m api.curso).

type Parte = 'roteiro' | 'dialogos' | 'vocabulario' | 'falsos' | 'exercicios' | 'caderno'
const PARTES: { id: Parte; rotulo: string }[] = [
  { id: 'roteiro', rotulo: 'Roteiro' },
  { id: 'dialogos', rotulo: 'Diálogos' },
  { id: 'vocabulario', rotulo: 'Vocabulário por tema' },
  { id: 'falsos', rotulo: 'Falsos amigos' },
  { id: 'exercicios', rotulo: 'Exercícios' },
  { id: 'caderno', rotulo: 'Caderno de erros' },
]

// Mesma consulta para o Curso e a Pronúncia: o React Query guarda e não busca duas vezes.
const useCurso = (lingua: LinguaCurso) => useQuery({ queryKey: ['curso', lingua], queryFn: () => api.curso(lingua), staleTime: Infinity })

const VOZ = {
  frances: { lang: 'fr', bcp: 'fr-FR', nome: 'francês', instalar: 'Francês (França)' },
  russo: { lang: 'ru', bcp: 'ru-RU', nome: 'russo', instalar: 'Russo' },
} as const

// Escolhe a voz uma vez e oferece para todo mundo de dentro (TextoRico, Diálogos...).
export function ComVoz({ lingua, children }: { lingua: LinguaCurso; children: ReactNode }) {
  const v = VOZ[lingua]
  const tocador = useTocador(v.bcp)
  return (
    <ContextoFala value={{ ...tocador, lang: v.lang }}>
      {!tocador.voz && <AvisoSemVoz lingua={v.nome} instalar={v.instalar} />}
      {children}
    </ContextoFala>
  )
}

type Props = { idioma: Idioma; lingua: LinguaCurso; minhas: Palavra[] }

export default function Curso({ idioma, lingua, minhas }: Props) {
  const consulta = useCurso(lingua)
  const [parte, setParte] = useState<Parte>('roteiro')
  const [dialogo, setDialogo] = useState<number | null>(null)
  const [dia, setDia] = useState(1) // dia aberto na parte Exercícios
  const questoes = useQuestoes(idioma).consulta.data
  const [hoje] = useState(() => paraISO(new Date()))

  if (consulta.error) return <Erro erro={consulta.error} />
  if (!consulta.data) return <Carregando />
  const curso = consulta.data
  const paraHoje = questoes ? caderno(questoes, hoje).paraHoje.length : 0

  const irPara = (d: Destino) => {
    if (d.parte === 'dialogos') setDialogo(d.numero)
    else setDia(d.dia)
    setParte(d.parte)
  }
  const pilula = (ativo: boolean) =>
    `inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap ${
      ativo ? 'border-coral bg-coral text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
    }`

  return (
    <ComVoz lingua={lingua}>
      <div className="flex flex-col gap-4">
        <div role="group" aria-label="Parte do curso" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {PARTES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={parte === p.id}
              onClick={() => {
                setParte(p.id)
                setDialogo(null)
              }}
              className={pilula(parte === p.id)}
            >
              {p.rotulo}
              {/* Quantas questões do caderno esperam por você hoje */}
              {p.id === 'caderno' && paraHoje > 0 && (
                <span className={`ml-1.5 rounded-full px-1.5 text-xs ${parte === p.id ? 'bg-white text-coral' : 'bg-coral text-white'}`}>
                  {paraHoje}
                </span>
              )}
            </button>
          ))}
        </div>

        {parte === 'roteiro' ? (
          <Roteiro curso={curso} idioma={idioma} irPara={irPara} />
        ) : parte === 'dialogos' ? (
          <Dialogos curso={curso} aberto={dialogo} />
        ) : parte === 'vocabulario' ? (
          <CatalogoCurso curso={curso} idioma={idioma} minhas={minhas} />
        ) : parte === 'falsos' ? (
          <FalsosAmigos curso={curso} />
        ) : parte === 'exercicios' ? (
          <Exercicios curso={curso} idioma={idioma} dia={dia} onDia={setDia} />
        ) : (
          <Caderno curso={curso} idioma={idioma} irPara={(d) => irPara({ parte: 'exercicios', dia: d })} />
        )}

        <p className="m-0 text-xs text-cinza">
          {curso.titulo}. Material escrito para este projeto: os sons entre aspas são aproximações; confira ouvindo um nativo.
        </p>
      </div>
    </ComVoz>
  )
}

// Aba "Pronúncia" do francês: o guia de sons (docs/planos/pronuncia-francesa.md) em seções.
export function Pronuncia() {
  const consulta = useCurso('frances')
  if (consulta.error) return <Erro erro={consulta.error} />
  if (!consulta.data) return <Carregando />
  const guia = consulta.data.pronuncia
  if (!guia) return null

  return (
    <ComVoz lingua="frances">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Blocos blocos={guia.intro} />
          <p className="m-0 text-sm text-cinza">Clique numa palavra sublinhada para ouvir.</p>
        </div>
        {guia.secoes.map((s) => (
          <section key={s.titulo} aria-label={s.titulo} className="flex flex-col gap-4">
            <h3 className="m-0 border-b border-areia pb-1.5 font-titulo text-secao font-bold">{s.titulo}</h3>
            <Blocos blocos={s.blocos} />
            {s.subsecoes.map((sub) => (
              <div key={sub.titulo} className="flex flex-col gap-2.5">
                <h4 className="m-0 font-titulo text-base font-bold">
                  <TextoRico texto={sub.titulo} />
                </h4>
                <Blocos blocos={sub.blocos} />
              </div>
            ))}
          </section>
        ))}
      </div>
    </ComVoz>
  )
}
