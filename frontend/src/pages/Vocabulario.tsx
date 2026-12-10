import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type MetaIdioma } from '../api'
import LinhaPalavra from '../components/LinhaPalavra'
import Revisao from '../components/Revisao'
import { BarraProgresso, Carregando, Erro } from '../components/ui'

const campo = 'min-h-12 rounded-[10px] border border-borda bg-creme px-3.5 text-base text-tinta'
const dataCurta = (iso: string) => iso.slice(8) + '/' + iso.slice(5, 7)

export default function Vocabulario() {
  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  const palavras = useQuery({ queryKey: ['palavras', 'todas'], queryFn: api.todasPalavras })
  const metas = useQuery({ queryKey: ['metas'], queryFn: api.metas })

  const [idiomaEscolhido, setIdiomaEscolhido] = useState<number | null>(null)
  const [busca, setBusca] = useState('')
  const [termo, setTermo] = useState('')
  const [traducao, setTraducao] = useState('')
  const [nota, setNota] = useState('')

  const cliente = useQueryClient()
  const adicionar = useMutation({
    mutationFn: (idiomaId: number) =>
      api.criarPalavra({ idioma_id: idiomaId, termo: termo.trim(), traducao: traducao.trim(), nota: nota.trim() }),
    onSuccess: async () => {
      await Promise.all([
        cliente.invalidateQueries({ queryKey: ['palavras'] }),
        cliente.invalidateQueries({ queryKey: ['metas'] }),
      ])
      setTermo('')
      setTraducao('')
      setNota('')
    },
  })

  const falhou = [idiomas, palavras, metas].find((c) => c.error)?.error
  if (falhou) return <Erro erro={falhou} />
  if (!idiomas.data || !palavras.data || !metas.data) return <Carregando />

  const ativos = idiomas.data.filter((i) => i.ativo)
  const idioma = ativos.find((i) => i.id === idiomaEscolhido) ?? ativos[0]
  if (!idioma) {
    return <p className="text-cinza">Nenhum idioma ativo. Ative ou cadastre um idioma para montar o vocabulário.</p>
  }

  const { inicio, fim } = metas.data
  const doIdioma = palavras.data.filter((p) => p.idioma_id === idioma.id)
  const procura = busca.trim().toLowerCase()
  const lista = procura
    ? doIdioma.filter((p) => `${p.termo} ${p.traducao} ${p.nota}`.toLowerCase().includes(procura))
    : doIdioma
  const meta = metas.data.idiomas.find((m) => m.idioma_id === idioma.id)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (termo.trim()) adicionar.mutate(idioma.id)
  }
  const trocarIdioma = (id: number) => {
    setIdiomaEscolhido(id)
    setBusca('')
    adicionar.reset()
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="m-0 font-titulo text-[40px] leading-tight font-extrabold tracking-tight">Vocabulário</h1>
        <div className="flex flex-wrap gap-2" aria-label="Idioma">
          {ativos.map((i) => {
            const n = palavras.data.filter((p) => p.idioma_id === i.id).length
            return (
              <button
                key={i.id}
                type="button"
                aria-pressed={i.id === idioma.id}
                onClick={() => trocarIdioma(i.id)}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 font-semibold ${
                  i.id === idioma.id ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta'
                }`}
              >
                <span className="size-2.5 rounded-full" style={{ background: i.cor }} />
                {i.nome} · {n} {n === 1 ? 'palavra' : 'palavras'}
              </button>
            )
          })}
        </div>
      </div>

      {/* key: ao trocar de idioma, o formulário da meta recomeça com o valor certo */}
      <CartaoMeta key={idioma.id} idioma={idioma} meta={meta} semana={`${dataCurta(inicio)} a ${dataCurta(fim)}`} />

      <div className="flex flex-wrap items-start gap-6">
        <section aria-label="Lista de palavras" className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-[18px] border border-borda bg-white p-6">
          <form onSubmit={enviar} className="flex flex-wrap gap-2.5">
            <input aria-label="Palavra" className={`${campo} flex-[1_1_180px]`} placeholder="Palavra ou expressão" value={termo} maxLength={80} required onChange={(e) => setTermo(e.target.value)} />
            <input aria-label="Tradução" className={`${campo} flex-[1_1_160px]`} placeholder="Tradução" value={traducao} maxLength={200} onChange={(e) => setTraducao(e.target.value)} />
            <input aria-label="Pronúncia ou nota" className={`${campo} flex-[1_1_140px]`} placeholder="Pronúncia ou nota" value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
            <button type="submit" disabled={adicionar.isPending} className="min-h-12 cursor-pointer rounded-[10px] border-0 bg-marinho px-5 font-bold text-white disabled:cursor-wait">
              {adicionar.isPending ? 'Adicionando...' : 'Adicionar'}
            </button>
          </form>
          {adicionar.error && <p role="alert" className="m-0 font-semibold text-coral-escuro">{adicionar.error.message}</p>}

          <input
            type="search"
            aria-label="Buscar na lista"
            placeholder="Buscar na lista"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="min-h-11 max-w-[360px] rounded-full border border-borda bg-white px-3.5 text-base text-tinta"
          />

          <ul className="m-0 list-none p-0">
            {lista.map((p) => (
              <LinhaPalavra key={p.id} palavra={p} daSemana={p.criada_em >= inicio && p.criada_em <= fim} />
            ))}
          </ul>
          {doIdioma.length === 0 && <p className="m-0 text-cinza">Nenhuma palavra de {idioma.nome} ainda. Comece pelo formulário acima.</p>}
          {doIdioma.length > 0 && lista.length === 0 && <p className="m-0 text-cinza">Nenhuma palavra encontrada para "{busca}".</p>}
        </section>

        <div className="min-w-0 flex-[1_1_300px]">
          <Revisao key={idioma.id} idioma={idioma} />
        </div>
      </div>
    </>
  )
}

// Cartão da meta semanal: mostra o progresso e deixa mudar a meta.
function CartaoMeta({ idioma, meta, semana }: { idioma: Idioma; meta?: MetaIdioma; semana: string }) {
  const [valor, setValor] = useState(String(idioma.meta_semanal))
  const cliente = useQueryClient()
  const salvar = useMutation({
    mutationFn: () => api.alterarIdioma(idioma.id, { meta_semanal: Number(valor) }),
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: ['idiomas'] }),
        cliente.invalidateQueries({ queryKey: ['metas'] }),
      ]),
  })

  const feitas = meta?.feitas ?? 0
  const alvo = meta?.meta_semanal ?? 0
  const batida = alvo > 0 && feitas >= alvo
  const mudou = valor !== String(idioma.meta_semanal)
  const valido = /^\d+$/.test(valor) && Number(valor) <= 500

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (valido && mudou) salvar.mutate()
  }

  return (
    <section aria-label="Meta da semana" className="flex flex-col gap-3.5 rounded-[18px] border border-borda bg-white px-7 py-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="m-0">
          {alvo > 0 ? (
            <>
              <b className="mr-1.5 font-titulo text-[32px] font-extrabold text-coral-escuro">{feitas} de {alvo}</b>
              <span className="text-cinza">{batida ? 'meta batida' : 'palavras novas'} na semana de {semana}</span>
            </>
          ) : (
            <>
              <b className="mr-1.5 font-titulo text-[32px] font-extrabold text-coral-escuro">{feitas}</b>
              <span className="text-cinza">{feitas === 1 ? 'palavra nova' : 'palavras novas'} na semana de {semana} · sem meta definida</span>
            </>
          )}
        </p>
        <form onSubmit={enviar} className="flex items-center gap-2.5">
          <label htmlFor="meta-semanal" className="font-semibold">Meta semanal</label>
          <input
            id="meta-semanal"
            type="number"
            min={0}
            max={500}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className="min-h-11 w-[84px] rounded-[10px] border border-borda bg-creme px-2.5 text-base text-tinta"
          />
          <button
            type="submit"
            disabled={!mudou || !valido || salvar.isPending}
            className="min-h-11 cursor-pointer rounded-[10px] border border-borda bg-white px-4 font-bold text-tinta disabled:cursor-default disabled:opacity-50"
          >
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </form>
      </div>
      {alvo > 0 && <BarraProgresso pct={meta?.progresso ?? 0} rotulo="Progresso da meta semanal" batida={batida} />}
      {!valido && <p role="alert" className="m-0 text-sm font-semibold text-coral-escuro">Use um número de 0 a 500 (0 = sem meta).</p>}
      {salvar.error && <p role="alert" className="m-0 font-semibold text-coral-escuro">Não salvou: {salvar.error.message}</p>}
    </section>
  )
}
