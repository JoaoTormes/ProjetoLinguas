import { useState, type ReactNode } from 'react'
import { FINAIS, INICIAIS, RADICAIS, TONS, type Grupo } from '../dados/chines'
import { falar, useVoz } from '../voz'

// Abas "Pinyin" e "Radicais" do Vocabulário (só para o chinês). Clicou, ouviu.

// ---------- Peças comuns ----------

// Guarda qual quadradinho está tocando (para o anel coral) e oferece a função de tocar.
function useTocador() {
  const voz = useVoz('zh-CN')
  const [tocando, setTocando] = useState<string | null>(null)
  const tocar = (chave: string, texto: string) => {
    if (!voz) return
    falar(voz, texto, (falando) => setTocando(falando ? chave : null))
  }
  return { voz, tocando, tocar }
}

function AvisoSemVoz() {
  return (
    <p role="status" className="m-0 rounded-xl border border-coral bg-[#fff4f2] p-3.5 text-sm">
      <b>Este navegador não tem voz de chinês</b>, então os sons não tocam. No Chrome ou no Edge costuma funcionar;
      no Windows dá para instalar em <b>Configurações → Hora e idioma → Fala → Adicionar vozes → Chinês (simplificado)</b>.
    </p>
  )
}

function Secao({ titulo, descricao, children }: { titulo: string; descricao: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-3">
      <div>
        <h3 className="m-0 font-titulo text-lg font-bold">{titulo}</h3>
        <p className="m-0 text-sm text-cinza">{descricao}</p>
      </div>
      {children}
    </section>
  )
}

const classeQuadro = (ativo: boolean) =>
  `flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border bg-white p-3 text-left transition-colors hover:border-coral disabled:cursor-default disabled:hover:border-borda ${
    ativo ? 'border-coral ring-2 ring-coral' : 'border-borda'
  }`

// Desenho da curva do tom: níveis de 1 (grave) a 5 (agudo), como nos livros de chinês.
function CurvaDoTom({ curva }: { curva: string }) {
  const niveis = curva.split(' ').filter(Boolean).map(Number)
  const y = (n: number) => 36 - (n - 1) * 7 // nível 1 embaixo, 5 em cima
  const pontos = niveis.map((n, i) => `${niveis.length === 1 ? 20 : 6 + (i * 28) / (niveis.length - 1)},${y(n)}`).join(' ')
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" className="text-coral">
      {[1, 2, 3, 4, 5].map((n) => <line key={n} x1="2" x2="38" y1={y(n)} y2={y(n)} stroke="#efe8db" strokeWidth="1" />)}
      {niveis.length ? (
        <polyline points={pontos} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <circle cx="20" cy={y(3)} r="3.5" fill="currentColor" />
      )}
    </svg>
  )
}

// ---------- Pinyin ----------

export function Pinyin() {
  const { voz, tocando, tocar } = useTocador()

  const grade = (grupos: Grupo[], prefixo: string) =>
    grupos.map((g) => (
      <div key={g.nome} className="flex flex-col gap-2">
        <h4 className="m-0 text-sm font-semibold text-cinza">{g.nome}</h4>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
          {g.sons.map((s) => {
            const chave = `${prefixo}-${s.pinyin}`
            return (
              <button
                key={s.pinyin}
                type="button"
                disabled={!voz}
                onClick={() => tocar(chave, s.som)}
                aria-label={`${s.pinyin}: ouvir ${s.som} (${s.exemplo})`}
                className={classeQuadro(tocando === chave)}
              >
                <span className="font-titulo text-secao font-extrabold text-tinta">{s.pinyin}</span>
                <span className="text-sm text-marinho">
                  <span lang="zh-CN">{s.som}</span> {s.exemplo}
                </span>
                {s.dica && <span className="text-xs text-cinza">{s.dica}</span>}
              </button>
            )
          })}
        </div>
      </div>
    ))

  return (
    <div className="flex flex-col gap-7">
      {!voz && <AvisoSemVoz />}

      <Secao titulo="Os tons" descricao="A mesma sílaba muda de sentido conforme o tom. Ouça os cinco com a sílaba ma.">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
          {TONS.map((t) => {
            const chave = `tom-${t.numero}`
            return (
              <button
                key={t.numero}
                type="button"
                disabled={!voz}
                onClick={() => tocar(chave, t.som)}
                aria-label={`${t.nome}: ouvir ${t.pinyin}, ${t.sentido}`}
                className={classeQuadro(tocando === chave)}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="font-titulo text-numero font-extrabold text-tinta">{t.pinyin}</span>
                  <CurvaDoTom curva={t.curva} />
                </span>
                <span className="text-sm text-marinho">
                  <span lang="zh-CN">{t.som}</span> {t.sentido}
                </span>
                <span className="text-xs font-semibold text-tinta">{t.nome}</span>
                <span className="text-xs text-cinza">{t.dica}</span>
              </button>
            )
          })}
        </div>
      </Secao>

      <Secao titulo="Iniciais" descricao="O começo da sílaba. Em pares como b/p e d/t, a diferença é o sopro, não a voz.">
        {grade(INICIAIS, 'ini')}
      </Secao>

      <Secao titulo="Finais" descricao="O resto da sílaba. Sozinhas, algumas ganham y- ou w- na escrita (ie vira yě).">
        {grade(FINAIS, 'fin')}
      </Secao>

      <p className="m-0 text-xs text-cinza">
        As dicas comparam com o português do Brasil e são aproximações. Cada quadradinho toca um caractere de exemplo, lido pela
        voz do navegador.
      </p>
    </div>
  )
}

// ---------- Radicais ----------

export function Radicais() {
  const { voz, tocando, tocar } = useTocador()

  return (
    <div className="flex flex-col gap-4">
      {!voz && <AvisoSemVoz />}
      <p className="m-0 text-cinza">
        Radicais são <b className="text-tinta">peças que se repetem</b> dentro dos hanzi e costumam dar uma pista do sentido:
        quase tudo com 氵 tem a ver com água. Clique na peça ou nos exemplos para ouvir.
      </p>

      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        {RADICAIS.map((r) => {
          const chave = `rad-${r.forma}`
          return (
            <li key={r.forma} className="flex items-center gap-3.5 rounded-xl border border-borda bg-white p-3">
              <button
                type="button"
                disabled={!voz}
                onClick={() => tocar(chave, r.forma)}
                aria-label={`Ouvir o radical ${r.forma}, ${r.sentido}`}
                className={`grid size-16 shrink-0 cursor-pointer place-items-center rounded-xl border bg-creme disabled:cursor-default ${
                  tocando === chave ? 'border-coral ring-2 ring-coral' : 'border-areia hover:border-coral'
                }`}
              >
                <span lang="zh-CN" className="font-titulo text-titulo leading-none font-bold text-tinta">
                  {r.forma}
                </span>
              </button>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <b className="text-base">{r.sentido}</b>
                  <span className="text-sm text-marinho">{r.pinyin}</span>
                  {r.variante && (
                    <span className="flex items-center gap-1 text-sm text-cinza">
                      à esquerda vira
                      <span lang="zh-CN" className="rounded-md bg-creme px-1.5 text-xl leading-snug font-bold text-tinta">
                        {r.variante}
                      </span>
                    </span>
                  )}
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-cinza">aparece em</span>
                  {r.exemplos.map((ex) => {
                    const chaveEx = `${chave}-${ex}`
                    return (
                      <button
                        key={ex}
                        type="button"
                        disabled={!voz}
                        onClick={() => tocar(chaveEx, ex)}
                        aria-label={`Ouvir ${ex}`}
                        lang="zh-CN"
                        className={`min-h-9 min-w-9 cursor-pointer rounded-lg border bg-white px-1.5 text-lg font-semibold text-tinta disabled:cursor-default ${
                          tocando === chaveEx ? 'border-coral ring-2 ring-coral' : 'border-borda hover:border-coral'
                        }`}
                      >
                        {ex}
                      </button>
                    )
                  })}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="m-0 text-xs text-cinza">
        Os exemplos são caracteres em que a peça aparece; o radical "oficial" de cada um pode variar conforme o dicionário.
      </p>
    </div>
  )
}
