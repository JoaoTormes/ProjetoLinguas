import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma } from '../api'
import { paraISO, segundaDaSemana, somarDias } from '../datas'
import { Cartao, Carregando, Erro, TituloPagina } from '../components/ui'
import EstatisticasCurso from '../components/EstatisticasCurso'
import EstatisticasRevisao from '../components/EstatisticasRevisao'

// Observação: o checklist não grava minutos, então as estatísticas contam ATIVIDADES marcadas.
// Regras de gráfico seguidas aqui (skill dataviz): barras de até 24px, 2px entre pedaços empilhados,
// canto arredondado só na ponta, grade finíssima, rótulo só onde importa, tabela como alternativa.

const dataCurta = (iso: string) => iso.slice(8) + '/' + iso.slice(5, 7)
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const VERDE = '#2e7d4f' // só para "subiu" (status bom), sempre com seta e texto

// Escala do eixo: passo "redondo" (1, 2, 5, 10...) com no máximo 4 divisões.
function escala(maximo: number) {
  const passo = [1, 2, 5, 10, 20, 50, 100].find((p) => maximo / p <= 4) ?? 200
  const topo = Math.max(passo, Math.ceil(maximo / passo) * passo)
  return { topo, marcas: Array.from({ length: topo / passo + 1 }, (_, i) => i * passo) }
}

function Variacao({ diferenca }: { diferenca: number }) {
  if (diferenca === 0) return <span className="text-sm text-cinza">igual às 4 semanas anteriores</span>
  const subiu = diferenca > 0
  return (
    <span className="inline-flex items-center gap-1 text-sm text-tinta">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ color: subiu ? VERDE : '#c4483a' }}>
        <path d={subiu ? 'M6 1.5l4.5 7h-9z' : 'M6 10.5l4.5-7h-9z'} fill="currentColor" />
      </svg>
      <b>{Math.abs(diferenca)}</b> {subiu ? 'a mais' : 'a menos'} que nas 4 anteriores
    </span>
  )
}

function Numero({ valor, rotulo, detalhe }: { valor: string; rotulo: string; detalhe: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 bg-white px-5 py-4">
      <span className="text-sm text-cinza">{rotulo}</span>
      <span className="font-titulo text-numero font-extrabold">{valor}</span>
      <span className="text-sm text-cinza">{detalhe}</span>
    </div>
  )
}

export default function Estatisticas() {
  const [agora] = useState(() => new Date())
  const hoje = paraISO(agora)
  const segunda = segundaDaSemana(agora)
  // Segundas-feiras das últimas 8 semanas (a última é a semana atual)
  const semanas = Array.from({ length: 8 }, (_, i) => paraISO(somarDias(segunda, (i - 7) * 7)))
  // Últimos 28 dias (contando hoje) e os 28 anteriores, para comparar
  const inicio28 = paraISO(somarDias(agora, -27))
  const inicio56 = paraISO(somarDias(agora, -55))
  const inicioBusca = semanas[0] < inicio56 ? semanas[0] : inicio56

  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  const atividades = useQuery({ queryKey: ['atividades'], queryFn: api.atividades })
  const registros = useQuery({ queryKey: ['registros', inicioBusca, hoje], queryFn: () => api.registros(inicioBusca, hoje) })
  const palavras = useQuery({ queryKey: ['palavras', 'todas'], queryFn: api.todasPalavras })
  const streak = useQuery({ queryKey: ['streak'], queryFn: api.streak })

  const [filtro, setFiltro] = useState<number | 'todos'>('todos')
  const [emFoco, setEmFoco] = useState<number | null>(null) // semana com o mouse (ou o foco do teclado) em cima

  const falhou = [idiomas, atividades, registros, palavras, streak].find((c) => c.error)?.error
  if (falhou) return <Erro erro={falhou} />
  if (!idiomas.data || !atividades.data || !registros.data || !palavras.data || !streak.data) return <Carregando />

  // ---------- Números gerais (sem filtro) ----------
  const ultimas4 = registros.data.filter((r) => r.data >= inicio28)
  const anteriores4 = registros.data.filter((r) => r.data >= inicio56 && r.data < inicio28)
  const diferenca = ultimas4.length - anteriores4.length
  const diasEstudados = new Set(ultimas4.map((r) => r.data)).size
  const palavrasNovas = palavras.data.filter((p) => p.criada_em >= inicio28)
  const porId = new Map(idiomas.data.map((i) => [i.id, i]))

  let manchete: string
  if (ultimas4.length === 0) manchete = 'Nenhuma atividade nas últimas 4 semanas'
  else if (anteriores4.length === 0) manchete = `${plural(ultimas4.length, 'atividade', 'atividades')} nas últimas 4 semanas`
  else if (diferenca === 0) manchete = `${ultimas4.length} atividades nas últimas 4 semanas, o mesmo que nas 4 anteriores`
  else {
    const pct = Math.round((Math.abs(diferenca) * 100) / anteriores4.length)
    manchete = `${plural(ultimas4.length, 'atividade', 'atividades')} nas últimas 4 semanas, ${pct}% a ${diferenca > 0 ? 'mais' : 'menos'} que nas 4 anteriores`
  }

  const novasPorIdioma = [...new Set(palavrasNovas.map((p) => p.idioma_id))]
    .map((id) => `${palavrasNovas.filter((p) => p.idioma_id === id).length} de ${porId.get(id)?.nome ?? '?'}`)
    .join(', ')

  // ---------- Gráficos (com filtro) ----------
  // Idiomas que aparecem no período, em ordem fixa de id: a cor de cada um nunca muda com o filtro.
  const comDados: Idioma[] = idiomas.data.filter((i) => registros.data.some((r) => r.idioma_id === i.id))
  const visiveis = filtro === 'todos' ? comDados : comDados.filter((i) => i.id === filtro)
  const filtrados = registros.data.filter((r) => filtro === 'todos' || r.idioma_id === filtro)

  const colunas = semanas.map((seg, k) => {
    const fim = k < 7 ? semanas[k + 1] : '9999-12-31'
    const daSemana = filtrados.filter((r) => r.data >= seg && r.data < fim)
    const partes = visiveis.map((i) => ({ idioma: i, n: daSemana.filter((r) => r.idioma_id === i.id).length }))
    return { seg, partes, total: daSemana.length }
  })
  const maior = Math.max(0, ...colunas.map((c) => c.total))
  const { topo, marcas } = escala(Math.max(1, maior))
  const indiceRecorde = maior > 0 ? colunas.findIndex((c) => c.total === maior) : -1

  const recentesFiltrados = filtrados.filter((r) => r.data >= inicio28)
  const porAtividade = atividades.data
    .map((a) => ({ nome: a.nome, n: recentesFiltrados.filter((r) => r.atividade_id === a.id).length }))
    .sort((x, y) => y.n - x.n)
  const maiorAtividade = Math.max(1, porAtividade[0]?.n ?? 0)
  const primeiraAtividade = porAtividade[0]
  const ultimaAtividade = porAtividade[porAtividade.length - 1]

  const pilula = (ativo: boolean) =>
    `inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
      ativo ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
    }`

  return (
    <>
      <div className="max-w-[860px]">
        <TituloPagina>{manchete}</TituloPagina>
      </div>

      {/* Faixa de números: gap-px sobre fundo bege desenha as linhas finas entre eles */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-borda bg-borda sm:grid-cols-2 lg:grid-cols-4">
        <Numero valor={String(ultimas4.length)} rotulo="Atividades em 4 semanas" detalhe={<Variacao diferenca={diferenca} />} />
        <Numero valor={`${diasEstudados} de 28`} rotulo="Dias estudados" detalhe={<>recorde de streak: <b className="text-tinta">{streak.data.recorde}</b></>} />
        <Numero valor={String(palavrasNovas.length)} rotulo="Palavras novas em 4 semanas" detalhe={novasPorIdioma || 'nenhuma ainda'} />
        <Numero
          valor={String(palavras.data.length)}
          rotulo="Palavras no vocabulário"
          detalhe={`em ${plural(new Set(palavras.data.map((p) => p.idioma_id)).size, 'idioma', 'idiomas')}`}
        />
      </div>

      {/* Filtro: uma linha, acima dos dois gráficos, vale para ambos */}
      {comDados.length > 1 && (
        <div role="group" aria-label="Filtrar gráficos por idioma" className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-cinza">Mostrar</span>
          <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')} className={pilula(filtro === 'todos')}>Todos</button>
          {comDados.map((i) => (
            <button key={i.id} type="button" aria-pressed={filtro === i.id} onClick={() => setFiltro(i.id)} className={pilula(filtro === i.id)}>
              <span className="size-2.5 rounded-full" style={{ background: i.cor, boxShadow: filtro === i.id ? '0 0 0 2px #fff' : undefined }} />
              {i.nome}
            </button>
          ))}
        </div>
      )}

      <div className="grid items-stretch gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* ---------- Atividades por semana ---------- */}
        <section aria-label="Atividades por semana" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-borda bg-white p-5 md:p-6">
          <h2 className="m-0 font-titulo text-secao font-bold">
            Atividades por semana{visiveis.length === 1 ? ` · ${visiveis[0].nome}` : ''}
          </h2>

          <div className="grid min-h-[240px] flex-1 grid-cols-[2rem_1fr] grid-rows-[1fr_auto] gap-x-2">
            {/* Eixo vertical: números redondos */}
            <div className="relative" aria-hidden="true">
              {marcas.map((m) => (
                <span key={m} className="absolute right-0 translate-y-1/2 text-xs text-cinza tabular-nums" style={{ bottom: `${(m / topo) * 100}%` }}>
                  {m}
                </span>
              ))}
            </div>

            {/* Área do gráfico: grade fina + colunas */}
            <div className="relative">
              {marcas.map((m) => (
                <div key={m} className={`absolute inset-x-0 h-px ${m === 0 ? 'bg-[#cfc6b6]' : 'bg-areia'}`} style={{ bottom: `${(m / topo) * 100}%` }} />
              ))}
              <div className="absolute inset-0 grid grid-cols-8">
                {colunas.map((c, k) => {
                  const altura = (c.total / topo) * 100
                  const rotular = c.total > 0 && (k === 7 || k === indiceRecorde)
                  return (
                    <div
                      key={c.seg}
                      tabIndex={0}
                      aria-label={`Semana de ${dataCurta(c.seg)}: ${plural(c.total, 'atividade', 'atividades')}`}
                      onMouseEnter={() => setEmFoco(k)}
                      onMouseLeave={() => setEmFoco(null)}
                      onFocus={() => setEmFoco(k)}
                      onBlur={() => setEmFoco(null)}
                      className={`relative h-full rounded-md outline-offset-2 ${emFoco === k ? 'bg-creme' : ''}`}
                    >
                      {/* A pilha: altura proporcional ao total; cada idioma cresce na proporção da sua parte */}
                      <div className="absolute bottom-0 left-1/2 flex w-6 -translate-x-1/2 flex-col-reverse gap-0.5" style={{ height: `${altura}%` }}>
                        {c.partes.filter((p) => p.n > 0).map((p, j, lista) => (
                          <div
                            key={p.idioma.id}
                            className={j === lista.length - 1 ? 'rounded-t-[4px]' : ''}
                            style={{ flexGrow: p.n, flexBasis: 0, background: p.idioma.cor }}
                          />
                        ))}
                      </div>
                      {rotular && (
                        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-bold" style={{ bottom: `calc(${altura}% + 4px)` }}>
                          {c.total}
                        </span>
                      )}

                      {emFoco === k && (
                        <div role="tooltip" className="absolute bottom-full left-1/2 z-10 mb-2 w-max -translate-x-1/2 rounded-lg bg-tinta px-3 py-2 text-sm text-white shadow-lg">
                          <b>Semana de {dataCurta(c.seg)}</b>
                          {c.partes.map((p) => (
                            <div key={p.idioma.id} className="flex items-center gap-1.5">
                              <span className="size-2.5 rounded-sm" style={{ background: p.idioma.cor }} />
                              {p.idioma.nome}: {p.n}
                            </div>
                          ))}
                          {c.partes.length === 0 && <div>Nenhuma atividade</div>}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Eixo horizontal: início de cada semana */}
            <span />
            <div className="mt-2 grid grid-cols-8" aria-hidden="true">
              {colunas.map((c, k) => (
                <span key={c.seg} className={`text-center text-xs tabular-nums ${k === 7 ? 'font-bold text-tinta' : 'text-cinza'} ${k % 2 === 1 && k !== 7 ? 'max-sm:invisible' : ''}`}>
                  {k === 7 ? 'esta' : dataCurta(c.seg)}
                </span>
              ))}
            </div>
          </div>

          {visiveis.length > 1 && (
            <div className="flex flex-wrap gap-4 text-sm text-cinza">
              {visiveis.map((i) => (
                <span key={i.id} className="flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px]" style={{ background: i.cor }} />
                  {i.nome}
                </span>
              ))}
            </div>
          )}
          {comDados.length === 0 && <p className="m-0 text-cinza">Ainda não há atividades nessas 8 semanas.</p>}

          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-marinho">Ver como tabela</summary>
            <div className="overflow-x-auto">
              <table className="mt-2 w-full border-collapse text-left tabular-nums">
                <thead>
                  <tr className="border-b border-borda">
                    <th className="py-1.5 pr-3 font-semibold">Semana de</th>
                    {visiveis.map((i) => <th key={i.id} className="py-1.5 pr-3 font-semibold">{i.nome}</th>)}
                    <th className="py-1.5 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {colunas.map((c) => (
                    <tr key={c.seg} className="border-b border-areia">
                      <td className="py-1.5 pr-3">{dataCurta(c.seg)}</td>
                      {c.partes.map((p) => <td key={p.idioma.id} className="py-1.5 pr-3">{p.n}</td>)}
                      <td className="py-1.5 font-bold">{c.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        {/* ---------- Por atividade (lista de barras horizontais) ---------- */}
        <Cartao titulo={primeiraAtividade && primeiraAtividade.n > 0 ? `${primeiraAtividade.nome} é o que você mais faz` : 'Por atividade'}>
          <p className="m-0 -mt-2 text-sm text-cinza">Vezes que cada atividade foi marcada nas últimas 4 semanas</p>
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
            {porAtividade.map((a) => (
              <li key={a.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3">
                  <span>{a.nome}</span>
                  <b className="tabular-nums">{a.n}</b>
                </div>
                <div className="h-2 rounded-full bg-areia">
                  {a.n > 0 && <div className="h-full rounded-full bg-marinho" style={{ width: `${(a.n * 100) / maiorAtividade}%` }} />}
                </div>
              </li>
            ))}
          </ul>
          {primeiraAtividade && ultimaAtividade && primeiraAtividade.n > ultimaAtividade.n && (
            <p className="m-0 mt-auto border-t border-areia pt-3 text-sm text-cinza">
              <b className="text-tinta">{ultimaAtividade.nome}</b> é o que menos aparece: vale tentar encaixar no dia a dia.
            </p>
          )}
        </Cartao>
      </div>

      {/* ---------- Revisão espaçada (o mesmo filtro de idioma vale aqui) ---------- */}
      <EstatisticasRevisao idiomas={idiomas.data} filtro={filtro} />

      {/* ---------- Curso A1 (francês e russo) ---------- */}
      <EstatisticasCurso idiomas={idiomas.data} filtro={filtro} />
    </>
  )
}
