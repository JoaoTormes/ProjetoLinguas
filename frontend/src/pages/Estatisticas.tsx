import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma } from '../api'
import { paraISO, segundaDaSemana, somarDias } from '../datas'
import { Cartao, Carregando, Erro } from '../components/ui'

// Observação: o checklist não grava minutos, então as estatísticas contam ATIVIDADES marcadas.

const dataCurta = (iso: string) => iso.slice(8) + '/' + iso.slice(5, 7)
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

function Numero({ valor, rotulo, detalhe }: { valor: string; rotulo: string; detalhe: string }) {
  return (
    <div className="rounded-2xl border border-borda bg-white px-5 py-4.5">
      <div className="font-titulo text-[34px] leading-tight font-extrabold">{valor}</div>
      <div className="text-cinza">{rotulo}</div>
      <div className="mt-1 text-sm font-bold text-marinho">{detalhe}</div>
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
  const [emFoco, setEmFoco] = useState<number | null>(null) // semana com o mouse em cima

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
  const maximo = Math.max(1, ...colunas.map((c) => c.total))
  const ALTURA = 190 // px da barra mais alta

  const recentesFiltrados = filtrados.filter((r) => r.data >= inicio28)
  const porAtividade = atividades.data
    .map((a) => ({ nome: a.nome, n: recentesFiltrados.filter((r) => r.atividade_id === a.id).length }))
    .sort((x, y) => y.n - x.n)
  const maiorAtividade = Math.max(1, porAtividade[0]?.n ?? 0)
  const topo = porAtividade[0]
  const fundo = porAtividade[porAtividade.length - 1]

  const botaoFiltro = (ativo: boolean) =>
    `min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-semibold ${ativo ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta'}`

  return (
    <>
      <h1 className="m-0 max-w-[820px] font-titulo text-[40px] leading-tight font-extrabold tracking-tight text-balance">{manchete}</h1>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <Numero
          valor={String(ultimas4.length)}
          rotulo="atividades nas últimas 4 semanas"
          detalhe={diferenca === 0 ? 'igual às 4 anteriores' : `${diferenca > 0 ? '+' : '−'}${Math.abs(diferenca)} que nas 4 anteriores`}
        />
        <Numero valor={`${diasEstudados} de 28`} rotulo="dias estudados" detalhe={`recorde de streak: ${streak.data.recorde}`} />
        <Numero valor={String(palavrasNovas.length)} rotulo="palavras novas em 4 semanas" detalhe={novasPorIdioma || 'nenhuma ainda'} />
        <Numero
          valor={String(palavras.data.length)}
          rotulo="palavras no vocabulário"
          detalhe={plural(new Set(palavras.data.map((p) => p.idioma_id)).size, 'idioma', 'idiomas')}
        />
      </div>

      {/* Filtro: uma linha, acima dos dois gráficos, vale para ambos */}
      {comDados.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Filtrar gráficos por idioma">
          <span className="mr-1 font-semibold">Mostrar:</span>
          <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')} className={botaoFiltro(filtro === 'todos')}>Todos</button>
          {comDados.map((i) => (
            <button key={i.id} type="button" aria-pressed={filtro === i.id} onClick={() => setFiltro(i.id)} className={botaoFiltro(filtro === i.id)}>
              {i.nome}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-stretch gap-6">
        {/* ---------- Atividades por semana (barras empilhadas por idioma) ---------- */}
        <section aria-label="Atividades por semana" className="flex min-w-0 flex-[999_1_560px] flex-col gap-4 rounded-[18px] border border-borda bg-white p-6">
          <h2 className="m-0 font-titulo text-[22px] font-bold">
            Atividades por semana{visiveis.length === 1 ? ` · ${visiveis[0].nome}` : ''}
          </h2>

          <div className="relative grid grid-cols-8 items-end gap-2.5 border-b border-[#cfc6b6]" style={{ height: ALTURA + 30 }}>
            {colunas.map((c, k) => (
              <div
                key={c.seg}
                tabIndex={0}
                aria-label={`Semana de ${dataCurta(c.seg)}: ${plural(c.total, 'atividade', 'atividades')}`}
                onMouseEnter={() => setEmFoco(k)}
                onMouseLeave={() => setEmFoco(null)}
                onFocus={() => setEmFoco(k)}
                onBlur={() => setEmFoco(null)}
                className="relative flex h-full flex-col items-stretch justify-end outline-offset-4"
              >
                {c.total > 0 && <span className="mb-1 text-center text-[13px] font-bold">{c.total}</span>}
                {/* flex-col-reverse: o primeiro idioma fica embaixo; gap de 2px separa os pedaços */}
                <div className="mx-auto flex w-full max-w-11 flex-col-reverse gap-0.5">
                  {c.partes.filter((p) => p.n > 0).map((p, j, lista) => (
                    <div
                      key={p.idioma.id}
                      style={{ height: (p.n / maximo) * ALTURA, background: p.idioma.cor }}
                      className={j === lista.length - 1 ? 'rounded-t-[4px]' : ''}
                    />
                  ))}
                </div>

                {emFoco === k && (
                  <div role="tooltip" className="absolute bottom-full left-1/2 z-10 mb-1 w-max -translate-x-1/2 rounded-lg bg-tinta px-3 py-2 text-sm text-white shadow-lg">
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
            ))}
          </div>
          <div className="-mt-2 grid grid-cols-8 gap-2.5">
            {colunas.map((c) => <span key={c.seg} className="text-center text-[13px] text-cinza">{dataCurta(c.seg)}</span>)}
          </div>

          {visiveis.length > 1 && (
            <div className="flex flex-wrap gap-4.5 text-sm text-cinza">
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
            <table className="mt-2 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-borda">
                  <th className="py-1.5 pr-3">Semana de</th>
                  {visiveis.map((i) => <th key={i.id} className="py-1.5 pr-3">{i.nome}</th>)}
                  <th className="py-1.5">Total</th>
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
          </details>
        </section>

        {/* ---------- Por atividade (barras horizontais) ---------- */}
        <div className="min-w-0 flex-[1_1_320px]">
          <Cartao titulo={topo && topo.n > 0 ? `${topo.nome} é o que você mais faz` : 'Por atividade'}>
            <p className="m-0 -mt-2 text-sm text-cinza">Vezes que cada atividade foi marcada nas últimas 4 semanas</p>
            {porAtividade.map((a) => (
              <div key={a.nome} className="flex flex-col gap-1" title={`${a.nome}: ${a.n}`}>
                <div className="flex justify-between gap-3 text-[15px]">
                  <span>{a.nome}</span>
                  <span className="font-bold whitespace-nowrap">{a.n}</span>
                </div>
                <div className="h-2.5 rounded-full bg-areia">
                  <div className="h-full rounded-full bg-marinho" style={{ width: `${(a.n * 100) / maiorAtividade}%` }} />
                </div>
              </div>
            ))}
            {topo && fundo && topo.n > fundo.n && (
              <p className="m-0 mt-1 text-sm text-cinza">{fundo.nome} é o que menos aparece: vale tentar encaixar no dia a dia.</p>
            )}
          </Cartao>
        </div>
      </div>
    </>
  )
}
