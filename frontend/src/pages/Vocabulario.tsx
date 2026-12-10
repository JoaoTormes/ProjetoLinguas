import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type MetaIdioma } from '../api'
import LinhaPalavra from '../components/LinhaPalavra'
import Revisao from '../components/Revisao'
import { BarraProgresso, Botao, Carregando, Erro, MensagemErro, SeletorIdioma } from '../components/ui'
import { classeCampo } from '../estilos'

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
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="m-0 font-titulo text-titulo font-extrabold">Vocabulário</h1>
        <SeletorIdioma
          idiomas={ativos}
          atual={idioma.id}
          onTrocar={trocarIdioma}
          detalhe={(i) => String(palavras.data.filter((p) => p.idioma_id === i.id).length)}
        />
      </div>

      {/* key: ao trocar de idioma, o formulário da meta recomeça com o valor certo */}
      <CartaoMeta key={idioma.id} idioma={idioma} meta={meta} semana={`${dataCurta(inicio)} a ${dataCurta(fim)}`} />

      <div className="flex flex-wrap items-start gap-6">
        <section aria-label="Lista de palavras" className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-2xl border border-borda bg-white p-6">
          <form onSubmit={enviar} className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_auto]">
            <input id="nova-palavra" aria-label="Palavra" className={classeCampo} placeholder="Palavra ou expressão" value={termo} maxLength={80} required onChange={(e) => setTermo(e.target.value)} />
            <input id="nova-traducao" aria-label="Tradução" className={classeCampo} placeholder="Tradução" value={traducao} maxLength={200} onChange={(e) => setTraducao(e.target.value)} />
            <input id="nova-nota" aria-label="Pronúncia ou nota" className={classeCampo} placeholder="Pronúncia ou nota" value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
            <Botao type="submit" variante="primario" disabled={adicionar.isPending}>
              {adicionar.isPending ? 'Adicionando...' : 'Adicionar'}
            </Botao>
          </form>
          {adicionar.error && <MensagemErro>{adicionar.error.message}</MensagemErro>}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-areia pt-5">
            <h2 className="m-0 font-titulo text-secao font-bold">
              {doIdioma.length} {doIdioma.length === 1 ? 'palavra' : 'palavras'} de {idioma.nome}
            </h2>
            {doIdioma.length > 0 && (
              <div className="relative w-full max-w-xs">
                <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-cinza" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" />
                </svg>
                <input
                  id="busca-palavra"
                  type="search"
                  aria-label="Buscar na lista"
                  placeholder="Buscar palavra ou tradução"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className={`${classeCampo} rounded-full pl-10`}
                />
              </div>
            )}
          </div>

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
    <section aria-label="Meta da semana" className="flex flex-col gap-3.5 rounded-2xl border border-borda bg-white px-7 py-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="m-0">
          {alvo > 0 ? (
            <>
              <b className="mr-1.5 font-titulo text-numero font-extrabold text-coral-escuro">{feitas} de {alvo}</b>
              <span className="text-cinza">{batida ? 'meta batida' : 'palavras novas'} na semana de {semana}</span>
            </>
          ) : (
            <>
              <b className="mr-1.5 font-titulo text-numero font-extrabold text-coral-escuro">{feitas}</b>
              <span className="text-cinza">{feitas === 1 ? 'palavra nova' : 'palavras novas'} na semana de {semana} · sem meta definida</span>
            </>
          )}
        </p>
        <form onSubmit={enviar} className="flex items-center gap-2.5">
          <label htmlFor="meta-semanal" className="font-semibold whitespace-nowrap">Meta semanal</label>
          <input
            id="meta-semanal"
            type="number"
            min={0}
            max={500}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${classeCampo} w-24! text-center`}
          />
          {mudou && (
            <Botao type="submit" variante="primario" disabled={!valido || salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : 'Salvar'}
            </Botao>
          )}
        </form>
      </div>
      {alvo > 0 && <BarraProgresso pct={meta?.progresso ?? 0} rotulo="Progresso da meta semanal" batida={batida} />}
      {!valido && <MensagemErro>Use um número de 0 a 500 (0 = sem meta).</MensagemErro>}
      {salvar.error && <MensagemErro>Não salvou: {salvar.error.message}</MensagemErro>}
    </section>
  )
}
