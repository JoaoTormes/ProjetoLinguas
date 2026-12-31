import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Curso, type Idioma } from '../../api'
import { BarraProgresso, Botao, Carregando, Erro, MensagemErro } from '../ui'
import { notasPorDia, useQuestoes } from './questoes'
import TextoRico from './TextoRico'

// Roteiro de 28 dias: você marca o dia concluído e o progresso fica no banco (tabela curso_dia).
// irPara: atalho para outra parte do curso ("Diálogo 2" abre o diálogo; "Exercícios" abre as 15 questões do dia).

export type Destino = { parte: 'dialogos'; numero: number } | { parte: 'exercicios'; dia: number }

type Props = { curso: Curso; idioma: Idioma; irPara: (d: Destino) => void }

export default function Roteiro({ curso, idioma, irPara }: Props) {
  const chaveConsulta = ['curso-progresso', idioma.id]
  const progresso = useQuery({ queryKey: chaveConsulta, queryFn: () => api.diasConcluidos(idioma.id) })
  const cliente = useQueryClient()
  const questoes = useQuestoes(idioma).consulta.data // só para a nota dos exercícios (se falhar, o roteiro segue sem ela)
  const marcar = useMutation({
    mutationFn: ({ dia, feito }: { dia: number; feito: boolean }) =>
      feito ? api.desmarcarDia(idioma.id, dia) : api.concluirDia(idioma.id, dia),
    onSuccess: () => cliente.invalidateQueries({ queryKey: chaveConsulta }),
  })

  if (progresso.error) return <Erro erro={progresso.error} />
  if (!progresso.data) return <Carregando />

  const feitos = new Set(progresso.data.map((d) => d.dia))
  const notas = notasPorDia(questoes ?? [])
  const todos = curso.roteiro.semanas.flatMap((s) => s.dias)
  const proximo = todos.find((d) => !feitos.has(d.dia))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="m-0">
          <b className="mr-1.5 font-titulo text-numero font-extrabold text-coral-escuro">
            {feitos.size} de {todos.length}
          </b>
          <span className="text-cinza">dias concluídos</span>
        </p>
        <BarraProgresso pct={Math.round((feitos.size * 100) / todos.length)} rotulo="Progresso no roteiro" batida={!proximo} />
        <p className="m-0 text-sm">
          {proximo ? (
            <>
              <b>Próximo: dia {proximo.dia}.</b> <TextoRico texto={proximo.conteudo} />
            </>
          ) : (
            <b>Roteiro completo. Hora de revisar e conversar!</b>
          )}
        </p>
        <p className="m-0 text-sm text-cinza">{curso.roteiro.intro}</p>
        {marcar.error && <MensagemErro>Não salvou: {marcar.error.message}</MensagemErro>}
      </div>

      {curso.roteiro.semanas.map((s) => (
        <section key={s.numero} aria-label={`Semana ${s.numero}`} className="flex flex-col gap-2">
          <h3 className="m-0 font-titulo text-lg font-bold">
            Semana {s.numero}: <TextoRico texto={s.titulo} />
          </h3>
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            {s.dias.map((d) => {
              const feito = feitos.has(d.dia)
              const dialogo = d.pratica.match(/Diálogo (\d)/)
              const nota = notas.get(d.dia)
              return (
                <li
                  key={d.dia}
                  className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 ${
                    d.dia === proximo?.dia ? 'border-coral bg-white' : feito ? 'border-areia bg-creme' : 'border-borda bg-white'
                  }`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={feito}
                    aria-label={`Dia ${d.dia} concluído`}
                    disabled={marcar.isPending}
                    onClick={() => marcar.mutate({ dia: d.dia, feito })}
                    className={`mt-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md border-2 ${
                      feito ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white hover:border-cinza'
                    }`}
                  >
                    {feito && (
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                        <path
                          d="M2.5 7.5l3 3 6-7"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={feito ? 'text-cinza' : ''}>
                      <b className="mr-1.5">Dia {d.dia}</b>
                      <TextoRico texto={d.conteudo} />
                    </span>
                    <span className="text-sm text-cinza">
                      Prática: <TextoRico texto={d.pratica} />
                    </span>
                  </span>
                  {dialogo && (
                    <Botao tamanho="p" onClick={() => irPara({ parte: 'dialogos', numero: Number(dialogo[1]) })}>
                      Diálogo {dialogo[1]}
                    </Botao>
                  )}
                  {/* Todo dia tem o seu bloco de 15 questões */}
                  <Botao
                    tamanho="p"
                    onClick={() => irPara({ parte: 'exercicios', dia: d.dia })}
                    aria-label={nota ? `Exercícios: ${nota.certas} certas de ${nota.respondidas}` : undefined}
                  >
                    Exercícios{nota && <span className="ml-1 font-normal text-cinza">{`${nota.certas}/${nota.respondidas}`}</span>}
                  </Botao>
                </li>
              )
            })}
          </ol>
        </section>
      ))}

      <details className="rounded-xl border border-borda bg-white px-4 py-3">
        <summary className="cursor-pointer font-semibold">Se você só tem 7 dias</summary>
        <p className="mt-2 mb-2 text-sm text-cinza">{curso.roteiro.curto_intro}</p>
        <ol className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
          {curso.roteiro.curto.map((d) => (
            <li key={d.dia}>
              <b>Dia {d.dia}:</b> <TextoRico texto={d.foco} />
            </li>
          ))}
        </ol>
      </details>
    </div>
  )
}
