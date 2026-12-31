import { useState } from 'react'
import type { Curso } from '../../api'
import { classeCampo } from '../../estilos'
import { Botao } from '../ui'
import TextoRico from './TextoRico'

// Exercícios com gabarito: escreva, confira e diga você mesmo se acertou.
// A correção é sua (há respostas com mais de um jeito certo); o placar não vai para o banco.

type Resposta = { texto: string; conferida: boolean; certa?: boolean }

type Props = { curso: Curso; semana: number; onSemana: (s: number) => void }

export default function Exercicios({ curso, semana, onSemana }: Props) {
  const atual = curso.exercicios.find((e) => e.semana === semana) ?? curso.exercicios[0]
  const pilula = (ativo: boolean) =>
    `inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold ${
      ativo ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
    }`
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Semana" className="flex flex-wrap gap-2">
        {curso.exercicios.map((e) => (
          <button
            key={e.semana}
            type="button"
            aria-pressed={e.semana === atual.semana}
            onClick={() => onSemana(e.semana)}
            className={pilula(e.semana === atual.semana)}
          >
            Semana {e.semana}
          </button>
        ))}
      </div>
      {/* key: trocar de semana recomeça as respostas */}
      <Lista key={atual.semana} questoes={atual.questoes} />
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
