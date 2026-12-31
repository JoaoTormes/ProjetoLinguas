import { Fragment, type ReactNode } from 'react'
import { useFala } from '../../tocador'
import { paraFalar } from '../../voz'
import type { Bloco } from '../../api'

// Desenha a marcação simples que veio do Markdown dos planos, SEM usar innerHTML (o React escapa tudo):
//   *itálico*, **negrito**, ***os dois*** e [texto](https://link).
// No francês, o itálico marca palavra em francês; no russo, o negrito com cirílico marca palavra em russo.
// Essas palavras viram botões: clicou, ouviu (se houver voz e estiver dentro de um ContextoFala).

const MARCAS = /\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
const CIRILICO = /[\u0400-\u04ff]/

function Falavel({ texto, children, className }: { texto: string; children: ReactNode; className: string }) {
  const fala = useFala()
  const lang = fala?.lang
  if (!fala?.voz) {
    return (
      <span lang={lang} className={className}>
        {children}
      </span>
    )
  }
  const limpo = paraFalar(texto)
  const chave = `rico-${limpo}`
  return (
    <button
      type="button"
      lang={lang}
      onClick={() => fala.tocar(chave, limpo)}
      title={`Ouvir "${limpo}"`}
      className={`${className} cursor-pointer rounded border-0 bg-transparent p-0 text-left text-inherit underline decoration-coral/50 decoration-dotted underline-offset-3 hover:text-coral-escuro ${
        fala.tocando === chave ? 'text-coral-escuro' : ''
      }`}
    >
      {children}
    </button>
  )
}

export default function TextoRico({ texto }: { texto: string }) {
  const fala = useFala()
  const lingua = fala?.lang
  const partes: ReactNode[] = []
  let fim = 0
  for (const m of texto.matchAll(MARCAS)) {
    if (m.index > fim) partes.push(texto.slice(fim, m.index))
    const [, ambos, negrito, italico, rotulo, link] = m
    const chave = m.index
    if (ambos !== undefined) {
      partes.push(
        <Falavel key={chave} texto={ambos} className="font-bold italic">
          {ambos}
        </Falavel>,
      )
    } else if (negrito !== undefined) {
      partes.push(
        lingua === 'ru' && CIRILICO.test(negrito) ? (
          <Falavel key={chave} texto={negrito} className="font-bold">
            {negrito}
          </Falavel>
        ) : (
          <b key={chave}>{negrito}</b>
        ),
      )
    } else if (italico !== undefined) {
      partes.push(
        lingua === 'fr' || CIRILICO.test(italico) ? (
          <Falavel key={chave} texto={italico} className="italic">
            {italico}
          </Falavel>
        ) : (
          <i key={chave}>{italico}</i>
        ),
      )
    } else {
      partes.push(
        <a key={chave} href={link} target="_blank" rel="noreferrer" className="font-semibold text-marinho underline">
          {rotulo}
        </a>,
      )
    }
    fim = m.index + m[0].length
  }
  if (fim < texto.length) partes.push(texto.slice(fim))
  return <>{partes.map((p, i) => (typeof p === 'string' ? <Fragment key={`t${i}`}>{p}</Fragment> : p))}</>
}

// Os blocos genéricos (parágrafo, lista, tabela) do guia de pronúncia.
// falarColuna: nas colunas "Escrita" e "Palavra", o texto sem marcação também vira botão de áudio.
const COLUNAS_FALAVEIS = ['Escrita', 'Palavra']

export function Blocos({ blocos }: { blocos: Bloco[] }) {
  return (
    <>
      {blocos.map((b, i) =>
        b.tipo === 'texto' ? (
          <p key={i} className="m-0 text-sm leading-relaxed">
            <TextoRico texto={b.texto} />
          </p>
        ) : b.tipo === 'lista' ? (
          <ul key={i} className="m-0 flex flex-col gap-1 pl-5 text-sm leading-relaxed">
            {b.itens.map((item, j) => (
              <li key={j}>
                <TextoRico texto={item} />
              </li>
            ))}
          </ul>
        ) : (
          <div key={i} className="overflow-x-auto rounded-xl border border-borda">
            <table className="w-full border-collapse text-left text-sm">
              {b.colunas.some(Boolean) && (
                <thead className="bg-areia">
                  <tr>
                    {b.colunas.map((c, j) => (
                      <th key={j} scope="col" className="px-3 py-2 font-semibold whitespace-nowrap">
                        <TextoRico texto={c} />
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {b.linhas.map((linha, j) => (
                  <tr key={j} className="border-t border-areia align-top">
                    {linha.map((celula, k) => {
                      const falavel = COLUNAS_FALAVEIS.includes(b.colunas[k]) && celula && !celula.includes('*')
                      return (
                        <td key={k} className="px-3 py-2">
                          <TextoRico texto={falavel ? `*${celula}*` : celula} />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      )}
    </>
  )
}
