import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma, type LinguaCurso } from '../api'
import { ehFrances, ehRusso } from '../catalogos'
import { paraISO } from '../datas'
import { caderno, chaveQuestoes } from './curso/questoes'
import { BarraProgresso, Cartao } from './ui'

// Bloco "Curso A1" da página Estatísticas: dias do roteiro, questões dos exercícios e caderno de erros.
// Só aparece para francês e russo (os idiomas que têm curso) e respeita o filtro de idioma da página.

type Props = { idiomas: Idioma[]; filtro: number | 'todos' }

const linguaDe = (i: Idioma): LinguaCurso | null => (ehFrances(i) ? 'frances' : ehRusso(i) ? 'russo' : null)

export default function EstatisticasCurso({ idiomas, filtro }: Props) {
  const comCurso = idiomas.filter((i) => i.ativo && linguaDe(i) && (filtro === 'todos' || i.id === filtro))
  if (comCurso.length === 0) return null
  return (
    <Cartao titulo="Curso A1">
      <ul className="m-0 flex list-none flex-col gap-5 p-0">
        {comCurso.map((i) => (
          <LinhaCurso key={i.id} idioma={i} lingua={linguaDe(i)!} />
        ))}
      </ul>
    </Cartao>
  )
}

function LinhaCurso({ idioma, lingua }: { idioma: Idioma; lingua: LinguaCurso }) {
  const [hoje] = useState(() => paraISO(new Date()))
  // As mesmas chaves de cache do Curso: se você acabou de passar por lá, não busca de novo.
  const curso = useQuery({ queryKey: ['curso', lingua], queryFn: () => api.curso(lingua), staleTime: Infinity })
  const dias = useQuery({ queryKey: ['curso-progresso', idioma.id], queryFn: () => api.diasConcluidos(idioma.id) })
  const questoes = useQuery({ queryKey: chaveQuestoes(idioma.id), queryFn: () => api.questoesCurso(idioma.id) })

  const erro = curso.error ?? dias.error ?? questoes.error
  if (erro)
    return (
      <li className="text-cinza">
        Não consegui carregar o curso de {idioma.nome}: {erro.message}
      </li>
    )
  if (!curso.data || !dias.data || !questoes.data) return <li className="text-cinza">Carregando {idioma.nome}…</li>

  const totalDias = curso.data.roteiro.semanas.reduce((t, s) => t + s.dias.length, 0)
  const totalQuestoes = curso.data.exercicios.reduce((t, e) => t + e.questoes.length, 0)
  const respondidas = questoes.data.length
  const certas = questoes.data.filter((q) => q.certa).length
  const { paraHoje, amanha } = caderno(questoes.data, hoje)
  const pct = Math.round((dias.data.length * 100) / totalDias)

  return (
    <li className="flex flex-col gap-2">
      <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-3">
        <b>{idioma.nome}</b>
        <span className="text-sm text-cinza">
          <b className="text-tinta">{dias.data.length}</b> de {totalDias} dias concluídos
        </span>
      </p>
      <BarraProgresso pct={pct} rotulo={`Dias do Curso A1 de ${idioma.nome}`} batida={pct === 100} />
      <dl className="m-0 grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-lg bg-creme px-3 py-2">
          <dt className="text-cinza">Questões feitas</dt>
          <dd className="m-0 font-semibold">
            {respondidas} de {totalQuestoes}
          </dd>
        </div>
        <div className="rounded-lg bg-creme px-3 py-2">
          <dt className="text-cinza">Acertos</dt>
          <dd className="m-0 font-semibold">{respondidas ? `${Math.round((certas * 100) / respondidas)}%` : '—'}</dd>
        </div>
        <div className="rounded-lg bg-creme px-3 py-2">
          <dt className="text-cinza">No caderno</dt>
          <dd className="m-0 font-semibold">
            {paraHoje.length + amanha.length}
            {paraHoje.length > 0 && <span className="font-normal text-cinza"> ({paraHoje.length} hoje)</span>}
          </dd>
        </div>
      </dl>
    </li>
  )
}
