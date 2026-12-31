import { useState } from 'react'
import type { Curso, Idioma } from '../../api'
import { Botao, Carregando, Erro, MensagemErro } from '../ui'
import Questao from './Questao'
import { notasPorDia, useQuestoes } from './questoes'
import TextoRico from './TextoRico'

// Exercícios com gabarito: 15 questões para cada dia do roteiro (escolha a semana e depois o dia).
// Escreva, confira e diga você mesmo se acertou: a correção é sua (há respostas com mais de um jeito certo).
// O Acertei/Errei fica salvo no banco (tabela curso_questao): dá a nota do dia, e as erradas vão para o Caderno de erros.

type Props = { curso: Curso; idioma: Idioma; dia: number; onDia: (d: number) => void }

export default function Exercicios({ curso, idioma, dia, onDia }: Props) {
  const { consulta, responder, recomecar } = useQuestoes(idioma)
  const [rodada, setRodada] = useState(0) // muda a cada "Recomeçar"
  if (consulta.error) return <Erro erro={consulta.error} />
  if (!consulta.data) return <Carregando />

  const atual = curso.exercicios.find((e) => e.dia === dia) ?? curso.exercicios[0]
  const notas = notasPorDia(consulta.data)
  // As semanas e os temas de cada dia vêm do roteiro.
  const semanas = curso.roteiro.semanas
  const semana = semanas.find((s) => s.dias.some((d) => d.dia === atual.dia)) ?? semanas[0]
  const tema = semana.dias.find((d) => d.dia === atual.dia)
  const salvas = new Map(consulta.data.filter((q) => q.dia === atual.dia).map((q) => [q.numero, q.certa]))
  const nota = notas.get(atual.dia)
  const total = atual.questoes.length

  const pilula = (ativo: boolean) =>
    `inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold ${
      ativo ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
    }`
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Semana" className="flex flex-wrap gap-2">
        {semanas.map((s) => (
          <button
            key={s.numero}
            type="button"
            aria-pressed={s.numero === semana.numero}
            onClick={() => onDia(s.dias[0].dia)}
            className={pilula(s.numero === semana.numero)}
          >
            Semana {s.numero}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Dia" className="flex flex-wrap gap-1.5">
        {semana.dias.map((d) => {
          const n = notas.get(d.dia)
          const ativo = d.dia === atual.dia
          return (
            <button
              key={d.dia}
              type="button"
              aria-pressed={ativo}
              onClick={() => onDia(d.dia)}
              className={`flex min-h-9 min-w-16 cursor-pointer flex-col items-center justify-center rounded-lg border px-2.5 py-1 text-sm leading-tight font-semibold ${
                ativo ? 'border-coral bg-coral text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
              }`}
            >
              Dia {d.dia}
              {/* Nota do dia: certas sobre as que você já marcou */}
              {n && <span className={`text-xs font-normal ${ativo ? 'text-white' : 'text-cinza'}`}>{`${n.certas}/${n.respondidas}`}</span>}
            </button>
          )
        })}
      </div>
      {tema && (
        <h3 className="m-0 font-titulo text-lg font-bold">
          Dia {tema.dia}: <TextoRico texto={tema.conteudo} />
        </h3>
      )}
      <p className="m-0 text-sm text-cinza">
        Faça sem olhar o gabarito.{' '}
        {nota && (
          <b className="text-tinta">
            Placar: {nota.certas} de {nota.respondidas} certas
            {nota.respondidas < total ? ` (faltam ${total - nota.respondidas})` : ''}.
          </b>
        )}
      </p>
      {(responder.error ?? recomecar.error) && <MensagemErro>Não salvou: {(responder.error ?? recomecar.error)?.message}</MensagemErro>}
      {/* key: trocar de dia ou recomeçar limpa o que você escreveu */}
      <ol key={`${atual.dia}-${rodada}`} className="m-0 flex list-none flex-col gap-3 p-0">
        {atual.questoes.map((q) => (
          <Questao
            key={q.numero}
            titulo={`${q.numero}.`}
            pergunta={q.pergunta}
            resposta={q.resposta}
            certa={salvas.get(q.numero)}
            onMarcar={(certa) => responder.mutate({ dia: atual.dia, numero: q.numero, certa })}
          />
        ))}
      </ol>
      {nota && (
        <Botao
          className="self-start"
          disabled={recomecar.isPending}
          onClick={() => {
            recomecar.mutate(atual.dia)
            setRodada((r) => r + 1)
          }}
        >
          Recomeçar o dia {atual.dia}
        </Botao>
      )}
    </div>
  )
}
