import { useState } from 'react'
import type { Curso, Idioma, QuestaoRespondida } from '../../api'
import { paraISO } from '../../datas'
import { Carregando, Erro, MensagemErro } from '../ui'
import Questao from './Questao'
import { caderno, useQuestoes } from './questoes'
import TextoRico from './TextoRico'

// Caderno de erros: as questões dos Exercícios cujo último resultado foi "Errei".
// - Erradas em dias anteriores: aparecem aqui para refazer. Acertou? Sai do caderno. Errou de novo? Volta amanhã.
// - Erradas hoje: esperam até amanhã (refazer na mesma hora só testa a memória de curto prazo).

type Props = { curso: Curso; idioma: Idioma; irPara: (dia: number) => void }

const chave = (q: { dia: number; numero: number }) => `${q.dia}-${q.numero}`

export default function Caderno({ curso, idioma, irPara }: Props) {
  const { consulta } = useQuestoes(idioma)
  if (consulta.error) return <Erro erro={consulta.error} />
  if (!consulta.data) return <Carregando />
  return <Lista curso={curso} idioma={idioma} lista={consulta.data} irPara={irPara} />
}

function Lista({ curso, idioma, lista, irPara }: Props & { lista: QuestaoRespondida[] }) {
  const { responder } = useQuestoes(idioma)
  const [hoje] = useState(() => paraISO(new Date()))
  // A lista de hoje é tirada UMA vez, quando você abre o caderno: assim a questão não some da tela
  // no instante em que você responde (dá para ver o resultado e seguir para a próxima).
  const [daVez] = useState(() => caderno(lista, hoje).paraHoje)
  const [marcadas, setMarcadas] = useState<Record<string, boolean>>({})
  const amanha = caderno(lista, hoje).amanha.filter((q) => !(chave(q) in marcadas))
  const questao = (q: { dia: number; numero: number }) =>
    curso.exercicios.find((e) => e.dia === q.dia)?.questoes.find((x) => x.numero === q.numero)

  const restam = daVez.filter((q) => !(chave(q) in marcadas)).length
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-sm text-cinza">
        Aqui ficam as questões dos Exercícios que você marcou como <b>Errei</b>. Elas voltam a partir do dia seguinte, até você acertar.
      </p>
      {responder.error && <MensagemErro>Não salvou: {responder.error.message}</MensagemErro>}

      {daVez.length === 0 ? (
        <p className="m-0 rounded-xl border border-borda bg-white p-4">
          <b>Nada para refazer hoje.</b>{' '}
          {lista.length === 0 ? 'Responda os Exercícios e marque Acertei ou Errei: as erradas aparecem aqui.' : 'Bom trabalho!'}
        </p>
      ) : (
        <>
          <p className="m-0 font-semibold">
            {restam > 0 ? `Para hoje: ${restam} de ${daVez.length}` : `Caderno de hoje feito (${daVez.length} questões).`}
          </p>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {daVez.map((q) => {
              const dados = questao(q)
              if (!dados) return null // questão que não existe mais no curso (o plano mudou)
              const marcada = marcadas[chave(q)]
              return (
                <Questao
                  key={chave(q)}
                  titulo={`Dia ${q.dia} · ${q.numero}.`}
                  pergunta={dados.pergunta}
                  resposta={dados.resposta}
                  certa={marcada}
                  onMarcar={(certa) => {
                    responder.mutate({ dia: q.dia, numero: q.numero, certa })
                    setMarcadas((m) => ({ ...m, [chave(q)]: certa }))
                  }}
                  rodape={
                    marcada !== undefined && <span className="text-sm text-cinza">{marcada ? 'Saiu do caderno ✓' : 'Volta amanhã'}</span>
                  }
                />
              )
            })}
          </ol>
        </>
      )}

      {amanha.length > 0 && (
        <details className="rounded-xl border border-borda bg-white px-4 py-3">
          <summary className="cursor-pointer font-semibold">
            {amanha.length === 1 ? '1 questão errada hoje volta amanhã' : `${amanha.length} questões erradas hoje voltam amanhã`}
          </summary>
          <ul className="mt-2 mb-0 flex list-none flex-col gap-1.5 p-0 text-sm">
            {amanha.map((q) => {
              const dados = questao(q)
              return (
                dados && (
                  <li key={chave(q)}>
                    <button
                      type="button"
                      onClick={() => irPara(q.dia)}
                      className="mr-1.5 cursor-pointer font-semibold text-marinho underline"
                    >
                      Dia {q.dia} · {q.numero}.
                    </button>
                    <TextoRico texto={dados.pergunta} />
                  </li>
                )
              )
            })}
          </ul>
        </details>
      )}
    </div>
  )
}
