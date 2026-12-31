import { useState } from 'react'
import type { Curso } from '../../api'
import { classeCampo } from '../../estilos'
import { Botao } from '../ui'
import TextoRico from './TextoRico'

// Exercícios com gabarito: 15 questões para cada dia do roteiro (escolha a semana e depois o dia).
// Escreva, confira e diga você mesmo se acertou: a correção é sua (há respostas com mais de um jeito certo)
// e o placar não vai para o banco.

type Resposta = { texto: string; conferida: boolean; certa?: boolean }

type Props = { curso: Curso; dia: number; onDia: (d: number) => void }

export default function Exercicios({ curso, dia, onDia }: Props) {
  const atual = curso.exercicios.find((e) => e.dia === dia) ?? curso.exercicios[0]
  // As semanas e os temas de cada dia vêm do roteiro.
  const semanas = curso.roteiro.semanas
  const semana = semanas.find((s) => s.dias.some((d) => d.dia === atual.dia)) ?? semanas[0]
  const tema = semana.dias.find((d) => d.dia === atual.dia)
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
        {semana.dias.map((d) => (
          <button
            key={d.dia}
            type="button"
            aria-pressed={d.dia === atual.dia}
            onClick={() => onDia(d.dia)}
            className={`min-h-9 min-w-16 cursor-pointer rounded-lg border px-2.5 text-sm font-semibold ${
              d.dia === atual.dia ? 'border-coral bg-coral text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
            }`}
          >
            Dia {d.dia}
          </button>
        ))}
      </div>
      {tema && (
        <h3 className="m-0 font-titulo text-lg font-bold">
          Dia {tema.dia}: <TextoRico texto={tema.conteudo} />
        </h3>
      )}
      {/* key: trocar de dia recomeça as respostas */}
      <Lista key={atual.dia} questoes={atual.questoes} />
    </div>
  )
}

function Lista({ questoes }: { questoes: Curso['exercicios'][number]['questoes'] }) {
  const vazia: Resposta = { texto: '', conferida: false }
  const [respostas, setRespostas] = useState<Record<number, Resposta>>({})
  const de = (n: number) => respostas[n] ?? vazia
  const mudar = (n: number, parte: Partial<Resposta>) => setRespostas((r) => ({ ...r, [n]: { ...(r[n] ?? vazia), ...parte } }))

  const avaliadas = questoes.filter((q) => de(q.numero).certa !== undefined)
  const certas = avaliadas.filter((q) => de(q.numero).certa).length

  return (
    <>
      <p className="m-0 text-sm text-cinza">
        Faça sem olhar o gabarito.{' '}
        {avaliadas.length > 0 && (
          <b className="text-tinta">
            Placar: {certas} de {avaliadas.length} certas.
          </b>
        )}
      </p>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {questoes.map((q) => {
          const r = de(q.numero)
          return (
            <li key={q.numero} className="flex flex-col gap-2 rounded-xl border border-borda bg-white p-3.5">
              <p className="m-0">
                <b className="mr-1.5">{q.numero}.</b>
                <TextoRico texto={q.pergunta} />
              </p>
              <textarea
                aria-label={`Sua resposta da questão ${q.numero}`}
                rows={2}
                value={r.texto}
                onChange={(e) => mudar(q.numero, { texto: e.target.value })}
                placeholder="Sua resposta"
                className={`${classeCampo} resize-y`}
              />
              {!r.conferida ? (
                <Botao tamanho="p" className="self-start" onClick={() => mudar(q.numero, { conferida: true })}>
                  Ver resposta
                </Botao>
              ) : (
                <div className="flex flex-col gap-2 rounded-lg bg-creme px-3 py-2">
                  <p className="m-0 text-sm">
                    <b className="mr-1">Gabarito:</b>
                    <TextoRico texto={q.resposta} />
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Botao
                      tamanho="p"
                      variante={r.certa === true ? 'primario' : 'secundario'}
                      aria-pressed={r.certa === true}
                      onClick={() => mudar(q.numero, { certa: true })}
                    >
                      Acertei
                    </Botao>
                    <Botao
                      tamanho="p"
                      variante={r.certa === false ? 'primario' : 'secundario'}
                      aria-pressed={r.certa === false}
                      onClick={() => mudar(q.numero, { certa: false })}
                    >
                      Errei
                    </Botao>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {Object.keys(respostas).length > 0 && (
        <Botao className="self-start" onClick={() => setRespostas({})}>
          Recomeçar
        </Botao>
      )}
    </>
  )
}
