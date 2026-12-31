import { useState } from 'react'
import type { Idioma } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { frances, mandarim, NUMEROS, russo } from '../dados/numeros'
import { classePilula } from '../estilos'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'

// Aba "Números" do Vocabulário: de 1 a 100 nas três línguas, lado a lado, com áudio.
// A coluna do idioma escolhido vem primeiro. As regras de formação ficam no topo (dados/numeros.ts).

type Coluna = { codigo: string; titulo: string; celula: (n: number) => { texto: string; abaixo?: string } }

const COLUNAS: Coluna[] = [
  { codigo: 'fr-FR', titulo: 'Francês', celula: (n) => ({ texto: frances(n) }) },
  { codigo: 'ru-RU', titulo: 'Russo', celula: (n) => ({ texto: russo(n) }) },
  {
    codigo: 'zh-CN',
    titulo: 'Mandarim',
    celula: (n) => {
      const { hanzi, pinyin } = mandarim(n)
      return { texto: hanzi, abaixo: pinyin }
    },
  },
]

const REGRAS: Record<string, string> = {
  'fr-FR':
    '1 a 16 têm nome próprio; 17 = dix-sept. O 1 leva "et" (vingt et un). 70 = 60 + 10 (soixante-dix), 80 = 4 × 20 (quatre-vingts), 90 = 4 × 20 + 10.',
  'ru-RU':
    '11 a 19 terminam em -надцать. Dezenas irregulares: со́рок (40) e девяно́сто (90). Composto = dezena + unidade, separados por espaço.',
  'zh-CN': 'Só combinação: 十一 = dez-um (11), 二十 = dois-dez (20), 二十一 = dois-dez-um (21). Decorou 1 a 10, sabe até 99.',
}

const FAIXAS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] // 0 = 1 a 10, 1 = 11 a 20...

export default function Numeros({ idioma }: { idioma: Idioma }) {
  const [faixa, setFaixa] = useState<number | null>(0) // null = todos
  const atual = linguaDoIdioma(idioma)
  // A coluna do idioma escolhido primeiro; as outras na ordem de sempre.
  const colunas = [...COLUNAS.filter((c) => c.codigo === atual), ...COLUNAS.filter((c) => c.codigo !== atual)]
  const numeros = faixa === null ? NUMEROS : NUMEROS.slice(faixa * 10, faixa * 10 + 10)

  return (
    <section aria-label="Números de 1 a 100" className="flex flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-3">
        {colunas.map((c) => (
          <p
            key={c.codigo}
            className={`m-0 rounded-xl p-3 text-sm ${c.codigo === atual ? 'bg-marinho text-white' : 'bg-creme text-cinza'}`}
          >
            <b className={c.codigo === atual ? 'text-white' : 'text-tinta'}>{c.titulo}: </b>
            {REGRAS[c.codigo]}
          </p>
        ))}
      </div>

      <div role="group" aria-label="Faixa" className="flex flex-wrap gap-2">
        {FAIXAS.map((f) => (
          <button key={f} type="button" aria-pressed={faixa === f} onClick={() => setFaixa(f)} className={classePilula(faixa === f)}>
            {f * 10 + 1}–{f * 10 + 10}
          </button>
        ))}
        <button type="button" aria-pressed={faixa === null} onClick={() => setFaixa(null)} className={classePilula(faixa === null)}>
          Todos
        </button>
      </div>

      {/* overflow-x-auto: no celular a tabela rola para o lado em vez de estourar a página */}
      <div className="overflow-x-auto rounded-2xl border border-borda bg-white">
        <table className="w-full min-w-[34rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-borda text-xs font-bold text-cinza uppercase">
              <th className="w-12 p-3">Nº</th>
              {colunas.map((c) => (
                <th key={c.codigo} className={`p-3 ${c.codigo === atual ? 'text-coral-escuro' : ''}`}>
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {numeros.map((n) => (
              <tr key={n} className="border-b border-borda/60 last:border-0">
                <td className="p-3 font-titulo text-lg font-bold text-marinho">{n}</td>
                {colunas.map((c) => {
                  const { texto, abaixo } = c.celula(n)
                  return (
                    <td key={c.codigo} className={`p-2 ${c.codigo === atual ? 'bg-creme/70' : ''}`}>
                      <div className="flex items-center gap-2">
                        <BotaoAudio texto={paraFalar(texto)} lingua={c.codigo} />
                        <span lang={c.codigo} className="flex flex-col leading-tight">
                          <span className={c.codigo === 'zh-CN' ? 'text-lg' : ''}>{texto}</span>
                          {abaixo && <span className="text-sm text-cinza">{abaixo}</span>}
                        </span>
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
