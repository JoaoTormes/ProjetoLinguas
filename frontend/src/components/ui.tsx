import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Idioma } from '../api'
import { classeBotao, type TamanhoBotao, type VarianteBotao } from '../estilos'

// Peças reaproveitadas em todas as telas. Mudar o visual de um botão aqui muda o site inteiro.

// ---------- Botões ----------

type PropsBotao = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: VarianteBotao
  tamanho?: TamanhoBotao
}

export function Botao({ variante = 'secundario', tamanho = 'm', className = '', type = 'button', ...resto }: PropsBotao) {
  return <button type={type} className={`${classeBotao(variante, tamanho)} ${className}`} {...resto} />
}

// ---------- Estrutura da página ----------

export function TituloPagina({ children, lateral }: { children: ReactNode; lateral?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <h1 className="m-0 font-titulo text-titulo font-extrabold">{children}</h1>
      {lateral}
    </div>
  )
}

export function Cartao({ titulo, children, className = '' }: { titulo?: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={titulo} className={`flex flex-col gap-4 rounded-2xl border border-borda bg-white p-5 md:p-6 ${className}`}>
      {titulo && <h2 className="m-0 font-titulo text-secao font-bold">{titulo}</h2>}
      {children}
    </section>
  )
}

// ---------- Abas de idioma ----------

const Visto = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M2.5 7.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

type PropsSeletor = {
  idiomas: Idioma[]
  atual: number | undefined
  onTrocar: (id: number) => void
  rotulo?: string
  detalhe?: (idioma: Idioma) => string | undefined // texto depois do nome (ex.: "3 palavras")
  marcados?: Set<number> // idiomas que ganham o sinal de "visto"
}

export function SeletorIdioma({ idiomas, atual, onTrocar, rotulo = 'Idioma', detalhe, marcados }: PropsSeletor) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap gap-2">
      {idiomas.map((i) => {
        const ativo = i.id === atual
        const extra = detalhe?.(i)
        return (
          <button
            key={i.id}
            type="button"
            aria-pressed={ativo}
            onClick={() => onTrocar(i.id)}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
              ativo ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
            }`}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: i.cor, boxShadow: ativo ? '0 0 0 2px #fff' : undefined }} />
            {i.nome}
            {extra && <span className={ativo ? 'text-nevoa' : 'text-cinza'}>{extra}</span>}
            {marcados?.has(i.id) && (
              <>
                <Visto />
                <span className="sr-only">(tem atividade marcada)</span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}

// ---------- Estados ----------

export function Carregando() {
  return (
    <div role="status" className="flex flex-col gap-6" aria-label="Carregando">
      <div className="h-11 w-2/3 max-w-md animate-pulse rounded-xl bg-areia" />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="h-64 animate-pulse rounded-2xl bg-areia" />
        <div className="h-64 animate-pulse rounded-2xl bg-areia" />
      </div>
    </div>
  )
}

export function Erro({ erro }: { erro: Error }) {
  return (
    <div role="alert" className="rounded-2xl border border-coral bg-[#fff4f2] p-5">
      <b>Não consegui falar com a API.</b> {erro.message}
      <p className="m-0 mt-1 text-sm text-cinza">Confira se os containers estão de pé: docker compose up -d</p>
    </div>
  )
}

export function MensagemErro({ children }: { children: ReactNode }) {
  return <p role="alert" className="m-0 text-sm font-semibold text-coral-escuro">{children}</p>
}

export function BarraProgresso({ pct, rotulo, batida = false }: { pct: number; rotulo: string; batida?: boolean }) {
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-2.5 overflow-hidden rounded-full bg-areia"
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${batida ? 'bg-marinho' : 'bg-coral'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function EmConstrucao({ titulo }: { titulo: string }) {
  return (
    <>
      <TituloPagina>{titulo}</TituloPagina>
      <Cartao>
        <p className="m-0 text-cinza">Esta página não existe.</p>
      </Cartao>
    </>
  )
}
