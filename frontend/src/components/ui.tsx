import type { ReactNode } from 'react'

// Peças pequenas reaproveitadas em todas as telas.

export function Cartao({ titulo, children, className = '' }: { titulo?: string; children: ReactNode; className?: string }) {
  return (
    <section
      aria-label={titulo}
      className={`flex flex-col gap-4 rounded-[18px] border border-borda bg-white p-6 ${className}`}
    >
      {titulo && <h2 className="m-0 font-titulo text-[22px] font-bold">{titulo}</h2>}
      {children}
    </section>
  )
}

export function Carregando() {
  return <p className="text-cinza" role="status">Carregando...</p>
}

export function Erro({ erro }: { erro: Error }) {
  return (
    <div role="alert" className="rounded-xl border border-coral bg-[#fff4f2] p-4">
      <b>Não consegui falar com a API.</b> {erro.message}
      <p className="m-0 mt-1 text-sm text-cinza">Confira se os containers estão de pé: docker compose up -d</p>
    </div>
  )
}

export function BarraProgresso({ pct, rotulo, batida = false }: { pct: number; rotulo: string; batida?: boolean }) {
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-3 overflow-hidden rounded-full bg-areia"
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
      <h1 className="m-0 font-titulo text-[40px] leading-tight font-extrabold tracking-tight">{titulo}</h1>
      <Cartao>
        <p className="m-0 text-cinza">Esta tela ainda vai ser montada, seguindo o protótipo.</p>
      </Cartao>
    </>
  )
}
