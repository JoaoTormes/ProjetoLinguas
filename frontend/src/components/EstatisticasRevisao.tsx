import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma } from '../api'
import { paraISO, somarDias } from '../datas'
import { Cartao } from './ui'

// Bloco "Revisão espaçada" da página Estatísticas. Segue as mesmas regras do gráfico de semanas:
// colunas finas empilhadas na cor do idioma, rótulo só no maior valor, dica ao passar o mouse, tabela como alternativa.

const DIAS = 14
const dataCurta = (iso: string) => iso.slice(8) + '/' + iso.slice(5, 7)

type Props = { idiomas: Idioma[]; filtro: number | 'todos' }

export default function EstatisticasRevisao({ idiomas, filtro }: Props) {
  const [agora] = useState(() => new Date())
  const consulta = useQuery({ queryKey: ['palavras', 'revisao', 'estatisticas'], queryFn: api.estatisticasRevisao })
  const [emFoco, setEmFoco] = useState<number | null>(null)

  if (consulta.error) return <p className="m-0 text-cinza">Não consegui carregar a revisão: {consulta.error.message}</p>
  if (!consulta.data) return null
  const vale = (id: number) => filtro === 'todos' || id === filtro
  const porDia = consulta.data.por_dia.filter((d) => vale(d.idioma_id))
  const previsao = consulta.data.previsao.filter((d) => vale(d.idioma_id))
  const estados = consulta.data.estados.filter((d) => vale(d.idioma_id))

  const revisoes = porDia.reduce((t, d) => t + d.revisoes, 0)
  const acertos = porDia.reduce((t, d) => t + d.acertos, 0)
  const diasComRevisao = new Set(porDia.map((d) => d.data)).size
  const soma = (campo: 'novas' | 'aprendendo' | 'maduras') => estados.reduce((t, e) => t + e[campo], 0)
  const totalPalavras = soma('novas') + soma('aprendendo') + soma('maduras')
  if (totalPalavras === 0) return null // sem palavras no vocabulário (no filtro), não há o que mostrar

  // Próximos 14 dias, empilhados por idioma (ordem fixa de id: a cor não muda com o filtro).
  const comPrevisao = idiomas.filter((i) => previsao.some((d) => d.idioma_id === i.id))
  const colunas = Array.from({ length: DIAS }, (_, k) => {
    const data = paraISO(somarDias(agora, k))
    const partes = comPrevisao.map((i) => ({ idioma: i, n: previsao.find((d) => d.data === data && d.idioma_id === i.id)?.n ?? 0 }))
    return { data, partes, total: partes.reduce((t, p) => t + p.n, 0) }
  })
  const maior = Math.max(1, ...colunas.map((c) => c.total))
  const indiceMaior = colunas.findIndex((c) => c.total === maior)
  const rotuloDia = (k: number, data: string) => (k === 0 ? 'hoje' : k === 1 ? 'amanhã' : dataCurta(data))

  const faixas = [
    { nome: 'Novas', detalhe: 'ainda não revisadas', n: soma('novas'), cor: 'bg-[#cfc6b6]' },
    { nome: 'Aprendendo', detalhe: 'voltam em menos de 21 dias', n: soma('aprendendo'), cor: 'bg-coral' },
    { nome: 'Maduras', detalhe: 'intervalo de 21 dias ou mais', n: soma('maduras'), cor: 'bg-marinho' },
  ]

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[1.6fr_1fr]">
      <section
        aria-label="Revisões nos próximos dias"
        className="flex min-w-0 flex-col gap-4 rounded-2xl border border-borda bg-white p-5 md:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2 className="m-0 font-titulo text-secao font-bold">Revisões nos próximos {DIAS} dias</h2>
          <p className="m-0 text-sm text-cinza">
            Nos últimos {DIAS} dias: <b className="text-tinta">{revisoes}</b> {revisoes === 1 ? 'revisão' : 'revisões'} em {diasComRevisao}{' '}
            {diasComRevisao === 1 ? 'dia' : 'dias'}
            {revisoes > 0 && (
              <>
                , <b className="text-tinta">{Math.round((acertos * 100) / revisoes)}%</b> de acerto
              </>
            )}
          </p>
        </div>

        <div className="grid min-h-[180px] flex-1 grid-rows-[1fr_auto]">
          <div className="relative mt-6 border-b border-[#cfc6b6]">
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${DIAS}, minmax(0, 1fr))` }}>
              {colunas.map((c, k) => {
                const altura = (c.total / maior) * 100
                return (
                  <div
                    key={c.data}
                    tabIndex={0}
                    aria-label={`${rotuloDia(k, c.data)}: ${c.total} ${c.total === 1 ? 'palavra' : 'palavras'}`}
                    onMouseEnter={() => setEmFoco(k)}
                    onMouseLeave={() => setEmFoco(null)}
                    onFocus={() => setEmFoco(k)}
                    onBlur={() => setEmFoco(null)}
                    className={`relative h-full rounded-md outline-offset-2 ${emFoco === k ? 'bg-creme' : ''}`}
                  >
                    <div
                      className="absolute bottom-0 left-1/2 flex w-4 -translate-x-1/2 flex-col-reverse gap-0.5 sm:w-5"
                      style={{ height: `${altura}%` }}
                    >
                      {c.partes
                        .filter((p) => p.n > 0)
                        .map((p, j, lista) => (
                          <div
                            key={p.idioma.id}
                            className={j === lista.length - 1 ? 'rounded-t-[4px]' : ''}
                            style={{ flexGrow: p.n, flexBasis: 0, background: p.idioma.cor }}
                          />
                        ))}
                    </div>
                    {c.total > 0 && (k === 0 || k === indiceMaior) && (
                      <span className="absolute left-1/2 -translate-x-1/2 text-sm font-bold" style={{ bottom: `calc(${altura}% + 4px)` }}>
                        {c.total}
                      </span>
                    )}
                    {emFoco === k && (
                      <div
                        role="tooltip"
                        className="absolute bottom-full left-1/2 z-10 mb-2 w-max -translate-x-1/2 rounded-lg bg-tinta px-3 py-2 text-sm text-white shadow-lg"
                      >
                        <b>{k < 2 ? rotuloDia(k, c.data) : dataCurta(c.data)}</b>
                        {c.partes.map((p) => (
                          <div key={p.idioma.id} className="flex items-center gap-1.5">
                            <span className="size-2.5 rounded-sm" style={{ background: p.idioma.cor }} />
                            {p.idioma.nome}: {p.n}
                          </div>
                        ))}
                        {c.total === 0 && <div>Nada vence neste dia</div>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          <div className="mt-2 grid" style={{ gridTemplateColumns: `repeat(${DIAS}, minmax(0, 1fr))` }} aria-hidden="true">
            {colunas.map((c, k) => (
              <span
                key={c.data}
                className={`text-center text-xs tabular-nums ${k === 0 ? 'font-bold text-tinta' : 'text-cinza'} ${k % 2 === 1 ? 'invisible sm:visible' : ''}`}
              >
                {k === 0 ? 'hoje' : dataCurta(c.data)}
              </span>
            ))}
          </div>
        </div>

        {comPrevisao.length > 1 && (
          <div className="flex flex-wrap gap-4 text-sm text-cinza">
            {comPrevisao.map((i) => (
              <span key={i.id} className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px]" style={{ background: i.cor }} />
                {i.nome}
              </span>
            ))}
          </div>
        )}
        {comPrevisao.length === 0 && <p className="m-0 text-cinza">Nenhuma revisão agendada para os próximos {DIAS} dias.</p>}

        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-marinho">Ver como tabela</summary>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full border-collapse text-left tabular-nums">
              <thead>
                <tr className="border-b border-borda">
                  <th className="py-1.5 pr-3 font-semibold">Dia</th>
                  {comPrevisao.map((i) => (
                    <th key={i.id} className="py-1.5 pr-3 font-semibold">
                      {i.nome}
                    </th>
                  ))}
                  <th className="py-1.5 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {colunas.map((c, k) => (
                  <tr key={c.data} className="border-b border-areia">
                    <td className="py-1.5 pr-3">{rotuloDia(k, c.data)}</td>
                    {c.partes.map((p) => (
                      <td key={p.idioma.id} className="py-1.5 pr-3">
                        {p.n}
                      </td>
                    ))}
                    <td className="py-1.5 font-bold">{c.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <Cartao titulo="Como estão suas palavras">
        <p className="m-0 -mt-2 text-sm text-cinza">Pelo intervalo da revisão espaçada</p>
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {faixas.map((f) => (
            <li key={f.nome} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-3">
                <span>
                  {f.nome} <span className="text-sm text-cinza">· {f.detalhe}</span>
                </span>
                <b className="tabular-nums">{f.n}</b>
              </div>
              <div className="h-2 rounded-full bg-areia">
                {f.n > 0 && <div className={`h-full rounded-full ${f.cor}`} style={{ width: `${(f.n * 100) / totalPalavras}%` }} />}
              </div>
            </li>
          ))}
        </ul>
      </Cartao>
    </div>
  )
}
