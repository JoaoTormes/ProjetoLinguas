import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type MetaIdioma } from '../api'
import { CatalogoFrances, CatalogoHsk, CatalogoRusso } from '../components/Catalogo'
import LinhaPalavra from '../components/LinhaPalavra'
import { Pinyin, Radicais } from '../components/Sons'
import Cirilico from '../components/Cirilico'
import Leitura from '../components/Leitura'
import LeituraRusso from '../components/LeituraRusso'
import Numeros from '../components/Numeros'
import Passado from '../components/Passado'
import Tracos from '../components/Tracos'
import Curso, { Pronuncia } from '../components/curso/Curso'
import SugestoesDicionario, { type LinguaDicionario, type Preenchimento } from '../components/SugestoesDicionario'
import { ehChines, ehFrances, ehRusso, linguaDoIdioma } from '../catalogos'
import Revisao from '../components/Revisao'
import { BarraProgresso, Botao, Carregando, Erro, MensagemErro, SeletorIdioma } from '../components/ui'
import { classeCampo } from '../estilos'

type Aba = 'minhas' | 'catalogo' | 'curso' | 'leitura' | 'passado' | 'numeros' | 'pronuncia' | 'pinyin' | 'radicais' | 'tracos' | 'alfabeto'

const dataCurta = (iso: string) => iso.slice(8) + '/' + iso.slice(5, 7)

export default function Vocabulario() {
  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  const palavras = useQuery({ queryKey: ['palavras', 'todas'], queryFn: api.todasPalavras })
  const metas = useQuery({ queryKey: ['metas'], queryFn: api.metas })

  const [idiomaEscolhido, setIdiomaEscolhido] = useState<number | null>(null)
  const [busca, setBusca] = useState('')
  const [aba, setAba] = useState<Aba>('minhas')
  const [termo, setTermo] = useState('')
  const [traducao, setTraducao] = useState('')
  const [nota, setNota] = useState('')
  const [preenchidoPor, setPreenchidoPor] = useState<string | null>(null) // termo vindo do dicionário

  const cliente = useQueryClient()
  const adicionar = useMutation({
    mutationFn: (idiomaId: number) =>
      api.criarPalavra({ idioma_id: idiomaId, termo: termo.trim(), traducao: traducao.trim(), nota: nota.trim() }),
    onSuccess: async () => {
      await Promise.all([cliente.invalidateQueries({ queryKey: ['palavras'] }), cliente.invalidateQueries({ queryKey: ['metas'] })])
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
  const lista = procura ? doIdioma.filter((p) => `${p.termo} ${p.traducao} ${p.nota}`.toLowerCase().includes(procura)) : doIdioma
  const meta = metas.data.idiomas.find((m) => m.idioma_id === idioma.id)
  // Cada idioma com catálogo ganha a aba; os outros só têm "Minhas palavras".
  const chines = ehChines(idioma)
  const russo = ehRusso(idioma)
  const frances = ehFrances(idioma)
  // Idiomas com o Curso A1 (plano de 28 dias, diálogos, exercícios): docs/planos/.
  const linguaCurso = frances ? 'frances' : russo ? 'russo' : null
  // Idiomas com dicionário local (sugestões ao digitar no campo Palavra).
  const dicionario: LinguaDicionario | null = chines ? 'zh' : russo ? 'ru' : null
  const catalogo = chines ? 'HSK' : frances ? 'Francês A1' : russo ? 'Top 1000' : null
  // As abas que este idioma tem; Pinyin e Radicais só existem no chinês.
  const abas: { id: Aba; rotulo: string; curto?: string }[] = [
    { id: 'minhas', rotulo: 'Minhas palavras', curto: 'Minhas' },
    ...(catalogo ? [{ id: 'catalogo' as const, rotulo: `Catálogo ${catalogo}`, curto: catalogo }] : []),
    ...(linguaCurso ? [{ id: 'curso' as const, rotulo: 'Curso A1', curto: 'Curso' }] : []),
    ...(linguaCurso || chines ? [{ id: 'leitura' as const, rotulo: 'Leitura' }] : []),
    ...(linguaCurso ? [{ id: 'passado' as const, rotulo: 'Passado' }] : []),
    ...(linguaDoIdioma(idioma) ? [{ id: 'numeros' as const, rotulo: 'Números 1–100', curto: '1–100' }] : []),
    ...(frances || russo ? [{ id: 'pronuncia' as const, rotulo: 'Pronúncia', curto: 'Sons' }] : []),
    ...(chines
      ? [
          { id: 'pinyin' as const, rotulo: 'Pinyin' },
          { id: 'radicais' as const, rotulo: 'Radicais' },
          { id: 'tracos' as const, rotulo: 'Traços' },
        ]
      : []),
    ...(russo ? [{ id: 'alfabeto' as const, rotulo: 'Alfabeto cirílico', curto: 'Alfabeto' }] : []),
  ]
  // Se a aba guardada não existe neste idioma, volta para "Minhas palavras".
  const abaAtual: Aba = abas.some((a) => a.id === aba) ? aba : 'minhas'
  const estiloAba = (ativa: boolean) =>
    `-mb-px cursor-pointer border-0 border-b-3 bg-transparent px-1 pb-2.5 text-base font-semibold ${
      ativa ? 'border-coral text-tinta' : 'border-transparent text-cinza hover:text-tinta'
    }`

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (termo.trim()) adicionar.mutate(idioma.id)
  }
  // Clicou numa sugestão do dicionário: preenche os três campos de uma vez.
  const usarVerbete = (p: Preenchimento) => {
    setTermo(p.termo)
    setTraducao(p.traducao)
    setNota(p.nota)
    setPreenchidoPor(p.termo)
  }
  const trocarIdioma = (id: number) => {
    setIdiomaEscolhido(id)
    setBusca('')
    setAba('minhas')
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
        <section
          aria-label="Lista de palavras"
          className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-2xl border border-borda bg-white p-6"
        >
          {abas.length > 1 && (
            <div
              role="tablist"
              aria-label="O que mostrar"
              className="-mx-1 flex gap-4 overflow-x-auto overflow-y-hidden border-b border-areia px-1 sm:gap-6"
            >
              {abas.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={abaAtual === a.id}
                  onClick={() => setAba(a.id)}
                  className={`${estiloAba(abaAtual === a.id)} whitespace-nowrap`}
                >
                  {/* no celular, o nome curto (se houver) para as quatro abas caberem */}
                  {a.curto ? (
                    <>
                      <span className="sm:hidden">{a.curto}</span>
                      <span className="max-sm:hidden">{a.rotulo}</span>
                    </>
                  ) : (
                    a.rotulo
                  )}
                </button>
              ))}
            </div>
          )}
          {abaAtual === 'catalogo' ? (
            chines ? (
              <CatalogoHsk idioma={idioma} minhas={doIdioma} />
            ) : russo ? (
              <CatalogoRusso idioma={idioma} minhas={doIdioma} />
            ) : (
              <CatalogoFrances idioma={idioma} minhas={doIdioma} />
            )
          ) : abaAtual === 'curso' && linguaCurso ? (
            <Curso key={idioma.id} idioma={idioma} lingua={linguaCurso} minhas={doIdioma} />
          ) : abaAtual === 'leitura' && (linguaCurso || chines) ? (
            <Leitura key={idioma.id} idioma={idioma} lingua={linguaCurso ?? 'chines'} minhas={doIdioma} />
          ) : abaAtual === 'passado' && linguaCurso ? (
            <Passado key={idioma.id} idioma={idioma} lingua={linguaCurso} minhas={doIdioma} />
          ) : abaAtual === 'numeros' ? (
            <Numeros idioma={idioma} />
          ) : abaAtual === 'pronuncia' ? (
            russo ? (
              <LeituraRusso />
            ) : (
              <Pronuncia />
            )
          ) : abaAtual === 'pinyin' ? (
            <Pinyin />
          ) : abaAtual === 'radicais' ? (
            <Radicais />
          ) : abaAtual === 'tracos' ? (
            <Tracos />
          ) : abaAtual === 'alfabeto' ? (
            <Cirilico />
          ) : (
            <>
              <form onSubmit={enviar} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_auto]">
                <input
                  id="nova-palavra"
                  aria-label="Palavra"
                  className={classeCampo}
                  placeholder={
                    chines
                      ? 'Palavra (hanzi, pinyin ou inglês)'
                      : dicionario === 'ru'
                        ? 'Palavra (cirílico ou inglês)'
                        : 'Palavra ou expressão'
                  }
                  value={termo}
                  maxLength={80}
                  required
                  onChange={(e) => setTermo(e.target.value)}
                />
                {/* Sugestões do dicionário. No celular ficam logo abaixo do campo "Palavra";
                    a partir de sm, order-last + col-span as jogam para uma faixa larga embaixo da linha.
                    Somem depois de escolher uma sugestão e voltam se você mudar a palavra. */}
                {dicionario && termo !== preenchidoPor && (
                  <div className="min-w-0 sm:order-last sm:col-span-2 xl:col-span-4">
                    <SugestoesDicionario lingua={dicionario} texto={termo} onEscolher={usarVerbete} />
                  </div>
                )}
                <input
                  id="nova-traducao"
                  aria-label="Tradução"
                  className={classeCampo}
                  placeholder="Tradução"
                  value={traducao}
                  maxLength={200}
                  onChange={(e) => setTraducao(e.target.value)}
                />
                <input
                  id="nova-nota"
                  aria-label="Pronúncia ou nota"
                  className={classeCampo}
                  placeholder="Pronúncia ou nota"
                  value={nota}
                  maxLength={500}
                  onChange={(e) => setNota(e.target.value)}
                />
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
                    <svg
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-cinza"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    >
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="M16 16l4 4" />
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
                  <LinhaPalavra
                    key={p.id}
                    palavra={p}
                    daSemana={p.criada_em >= inicio && p.criada_em <= fim}
                    lingua={linguaDoIdioma(idioma)}
                  />
                ))}
              </ul>
              {doIdioma.length === 0 && (
                <p className="m-0 text-cinza">Nenhuma palavra de {idioma.nome} ainda. Comece pelo formulário acima.</p>
              )}
              {doIdioma.length > 0 && lista.length === 0 && <p className="m-0 text-cinza">Nenhuma palavra encontrada para "{busca}".</p>}
            </>
          )}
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
      Promise.all([cliente.invalidateQueries({ queryKey: ['idiomas'] }), cliente.invalidateQueries({ queryKey: ['metas'] })]),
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
              <b className="mr-1.5 font-titulo text-numero font-extrabold text-coral-escuro">
                {feitas} de {alvo}
              </b>
              <span className="text-cinza">
                {batida ? 'meta batida' : 'palavras novas'} na semana de {semana}
              </span>
            </>
          ) : (
            <>
              <b className="mr-1.5 font-titulo text-numero font-extrabold text-coral-escuro">{feitas}</b>
              <span className="text-cinza">
                {feitas === 1 ? 'palavra nova' : 'palavras novas'} na semana de {semana} · sem meta definida
              </span>
            </>
          )}
        </p>
        <form onSubmit={enviar} className="flex items-center gap-2.5">
          <label htmlFor="meta-semanal" className="font-semibold whitespace-nowrap">
            Meta semanal
          </label>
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
