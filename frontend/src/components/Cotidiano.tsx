import { useState, type ReactNode } from 'react'
import { type Idioma, type Palavra } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { classePilula } from '../estilos'
import { COTIDIANO, type Documento as Doc, type Parte, type Pergunta, type TipoDocumento } from '../dados/cotidiano'
import { avisoTreino, contar, useMarcarTreino } from '../revisao'
import { Clicavel, PalavraEscolhida, ProvedorClicavel } from './Clicavel'
import { Botao } from './ui'

// Aba Leitura → "Dia a dia": documentos curtos (cardápio, mensagens, horário de trem...) desenhados como são
// de verdade, com as palavras clicáveis e perguntas práticas no fim. Responder todas marca "Ler um texto curto".
// Os textos estão em dados/cotidiano-*.ts; aqui fica só o desenho.

type Props = { idioma: Idioma; lingua: 'frances' | 'russo'; minhas: Palavra[] }

export default function Cotidiano({ idioma, lingua, minhas }: Props) {
  const { documentos, glossario, nomes } = COTIDIANO[lingua]
  const [indice, setIndice] = useState(0)
  const codigo = linguaDoIdioma(idioma) ?? ''

  return (
    <>
      <div role="group" aria-label="Documentos" className="flex flex-wrap gap-2">
        {documentos.map((d, i) => (
          <button
            key={d.rotulo}
            type="button"
            aria-pressed={i === indice}
            onClick={() => setIndice(i)}
            className={classePilula(i === indice)}
          >
            {d.rotulo}
          </button>
        ))}
      </div>
      {/* key: trocar de documento limpa a palavra escolhida e as respostas */}
      <ProvedorClicavel key={indice} glossario={glossario} nomes={new Set(nomes)}>
        <article className="flex flex-col gap-4">
          <div lang={codigo}>
            <Documento doc={documentos[indice]} />
          </div>
          <PalavraEscolhida idioma={idioma} codigo={codigo} minhas={minhas} />
          <Perguntas perguntas={documentos[indice].perguntas} idioma={idioma} codigo={codigo} />
        </article>
      </ProvedorClicavel>
    </>
  )
}

// ---------- O documento: uma "moldura" por tipo e as partes dentro dela ----------

// Estilo de cada tipo: a moldura (fundo, borda, cor e letra) e o título.
// A cor do texto fica em cada moldura: duas cores no mesmo elemento brigam (vence a que vem depois no CSS).
const MOLDURA: Record<TipoDocumento, { caixa: string; titulo: string }> = {
  cardapio: {
    caixa: 'text-tinta mx-auto max-w-md rounded-lg border-2 border-tinta/80 bg-white p-6',
    titulo: 'text-center text-2xl italic',
  },
  mensagens: {
    caixa: 'text-tinta mx-auto max-w-sm overflow-hidden rounded-[2rem] border-8 border-tinta bg-[#ece5dd]',
    titulo: 'bg-marinho px-4 py-3 text-lg text-white',
  },
  horario: { caixa: 'rounded-lg bg-[#1d2733] p-5 font-mono text-[#ffd166]', titulo: 'text-lg text-white' },
  anuncio: {
    caixa: 'text-tinta mx-auto max-w-md overflow-hidden rounded-lg border border-borda bg-white',
    titulo: 'bg-coral px-5 py-2 text-xl tracking-wide text-white uppercase',
  },
  postal: {
    caixa: 'text-tinta rounded-sm border border-borda bg-[#fffdf7] p-5 shadow-md',
    titulo: 'text-sm tracking-widest text-cinza uppercase',
  },
  ficha: { caixa: 'text-tinta mx-auto max-w-md rounded border border-borda bg-white p-6', titulo: 'border-b-2 border-tinta pb-2 text-lg' },
  folheto: {
    caixa: 'text-tinta mx-auto max-w-md rounded-lg border-4 border-dashed border-coral bg-[#fff4d6] p-5',
    titulo: 'text-center text-xl text-coral-escuro uppercase',
  },
  tempo: { caixa: 'text-tinta rounded-xl bg-gradient-to-b from-[#d6ecff] to-white p-5', titulo: 'text-xl' },
  funcionamento: {
    caixa: 'text-tinta mx-auto max-w-sm rounded-lg border-4 border-[#1f8a4c] bg-white p-5',
    titulo: 'text-center text-xl text-[#1f8a4c]',
  },
  placa: { caixa: 'text-tinta mx-auto flex max-w-md flex-col gap-2', titulo: 'rounded-md bg-tinta px-4 py-2 text-white' },
}

function Documento({ doc }: { doc: Doc }) {
  const estilo = MOLDURA[doc.tipo]
  return (
    <div className={estilo.caixa}>
      <h3 className={`m-0 font-bold ${estilo.titulo}`}>
        {doc.tipo === 'postal' && '✉ '}
        {doc.tipo === 'funcionamento' && '✚ '}
        <Clicavel texto={doc.titulo} />
      </h3>
      {doc.tipo === 'mensagens' ? (
        <div className="flex flex-col gap-2 p-3">
          {doc.partes.map((p, i) => (
            <Balao key={i} parte={p} />
          ))}
        </div>
      ) : doc.tipo === 'postal' ? (
        <Postal partes={doc.partes} />
      ) : (
        <div className={`flex flex-col ${doc.tipo === 'placa' ? 'gap-2' : 'mt-3 gap-3'} ${doc.tipo === 'anuncio' ? 'p-5' : ''}`}>
          {doc.partes.map((p, i) => (
            <ParteNormal key={i} parte={p} tipo={doc.tipo} />
          ))}
        </div>
      )}
    </div>
  )
}

function ParteNormal({ parte, tipo }: { parte: Parte; tipo: TipoDocumento }) {
  if (parte.k === 'secao')
    return (
      <h4 className="m-0 mt-1 text-xs font-bold tracking-widest text-cinza uppercase">
        <Clicavel texto={parte.texto} />
      </h4>
    )
  if (parte.k === 'texto') {
    if (tipo === 'placa') return <Placa texto={parte.texto} />
    return (
      <p className={`m-0 ${tipo === 'cardapio' || tipo === 'funcionamento' ? 'text-center text-sm italic' : ''}`}>
        <Clicavel texto={parte.texto} />
      </p>
    )
  }
  if (parte.k === 'itens') return <Itens itens={parte.itens} tipo={tipo} />
  if (parte.k === 'tabela') return <Tabela colunas={parte.colunas} linhas={parte.linhas} escura={tipo === 'horario'} />
  return null
}

// Lista "rótulo ...... valor". No cardápio e no folheto, pontilhado até o preço; na ficha, o valor parece escrito à mão.
function Itens({ itens, tipo }: { itens: [string, string][]; tipo: TipoDocumento }) {
  const ficha = tipo === 'ficha' || tipo === 'anuncio'
  return (
    <dl className="m-0 flex flex-col gap-1.5">
      {itens.map(([rotulo, valor], i) => (
        <div key={i} className={`flex items-baseline gap-2 ${ficha ? 'border-b border-borda pb-1' : ''}`}>
          <dt className={ficha ? 'w-2/5 shrink-0 text-sm text-cinza' : ''}>
            <Clicavel texto={rotulo} />
          </dt>
          {!ficha && <span aria-hidden className="min-w-4 flex-1 border-b-2 border-dotted border-current/30" />}
          <dd className={`m-0 ${ficha ? 'font-semibold text-marinho italic' : 'font-semibold whitespace-nowrap'}`}>
            <Clicavel texto={valor} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Tabela({ colunas, linhas, escura }: { colunas: string[]; linhas: string[][]; escura: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className={escura ? 'text-white/70' : 'text-cinza'}>
            {colunas.map((c) => (
              <th key={c} scope="col" className="px-2 py-1.5 text-xs font-semibold tracking-wide uppercase">
                <Clicavel texto={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={i} className={escura ? 'border-t border-white/10' : 'border-t border-borda'}>
              {linha.map((celula, j) => (
                <td key={j} className="px-2 py-1.5 whitespace-nowrap">
                  <Clicavel texto={celula} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Balao({ parte }: { parte: Parte }) {
  if (parte.k !== 'msg') return null
  const eu = parte.de === 'eu'
  return (
    <div
      className={`flex max-w-[85%] flex-col rounded-2xl px-3 py-2 shadow-sm ${eu ? 'self-end rounded-br-sm bg-[#d9fdd3]' : 'self-start rounded-bl-sm bg-white'}`}
    >
      <span>
        <Clicavel texto={parte.texto} />
      </span>
      <span className="self-end text-[0.7rem] text-cinza">{parte.hora}</span>
    </div>
  )
}

function Placa({ texto }: { texto: string }) {
  return (
    <p className="m-0 rounded-md bg-[#0b4ea2] px-4 py-3 text-lg font-bold text-white shadow-sm">
      <Clicavel texto={texto} />
    </p>
  )
}

// Cartão-postal: a mensagem à esquerda; o endereço (as partes "itens") e o selo à direita.
function Postal({ partes }: { partes: Parte[] }) {
  const mensagem = partes.filter((p) => p.k === 'texto')
  const endereco = partes.flatMap((p) => (p.k === 'itens' ? p.itens : []))
  return (
    <div className="mt-3 grid gap-5 sm:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-2 italic">
        {mensagem.map((p, i) => (
          <p key={i} className="m-0 leading-relaxed">
            {p.k === 'texto' && <Clicavel texto={p.texto} />}
          </p>
        ))}
      </div>
      <div className="flex flex-col gap-3 border-borda sm:border-l sm:pl-5">
        <span aria-hidden className="grid size-14 place-items-center self-end rounded-sm border-2 border-dashed border-coral text-2xl">
          🏖️
        </span>
        {endereco.map(([a, b], i) => (
          <Linha key={i}>
            <span className="text-sm text-cinza">
              <Clicavel texto={a} />
            </span>
            <span className="border-b border-borda pb-1">
              <Clicavel texto={b} />
            </span>
          </Linha>
        ))}
      </div>
    </div>
  )
}

const Linha = ({ children }: { children: ReactNode }) => <div className="flex flex-col">{children}</div>

// ---------- As perguntas ----------

function Perguntas({ perguntas, idioma, codigo }: { perguntas: Pergunta[]; idioma: Idioma; codigo: string }) {
  const [respostas, setRespostas] = useState<(number | null)[]>(() => perguntas.map(() => null))
  const terminou = respostas.every((r) => r !== null)
  const certas = respostas.filter((r, i) => r === perguntas[i].certa).length
  const marcar = useMarcarTreino(idioma, 'leitura', terminou)
  const aviso = avisoTreino(marcar.data)

  return (
    <section aria-label="Perguntas" className="flex flex-col gap-4 border-t border-areia pt-4">
      <h3 className="m-0 font-titulo text-lg font-bold">Entendeu?</h3>
      {perguntas.map((q, i) => {
        const escolha = respostas[i]
        return (
          <div key={i} className="flex flex-col gap-2">
            <p className="m-0 font-semibold">{q.pergunta}</p>
            <div className="flex flex-wrap gap-2">
              {q.opcoes.map((o, j) => {
                const estado =
                  escolha === null
                    ? ''
                    : j === q.certa
                      ? 'border-marinho! bg-marinho! text-white!'
                      : j === escolha
                        ? 'border-coral! line-through'
                        : 'opacity-60'
                return (
                  <Botao
                    key={j}
                    tamanho="p"
                    className={estado}
                    aria-disabled={escolha !== null}
                    onClick={() => escolha === null && setRespostas((rs) => rs.map((r, k) => (k === i ? j : r)))}
                  >
                    {/* opções com letras do idioma (ex.: "вода́") ganham lang para a leitura de tela */}
                    <span lang={/[\u0400-\u04ff]/.test(o) ? codigo : undefined}>{o}</span>
                  </Botao>
                )
              })}
            </div>
            {escolha !== null && (
              <p className={`m-0 text-sm ${escolha === q.certa ? 'text-marinho' : 'text-coral-escuro'}`}>
                <b>{escolha === q.certa ? 'Certo!' : 'Não.'}</b> {q.explicacao}
              </p>
            )}
          </div>
        )
      })}
      {terminou && (
        <p className="m-0 font-semibold">
          {contar(certas, 'acerto', 'acertos')} em {perguntas.length}. {aviso && <span className="text-marinho">{aviso}</span>}
        </p>
      )}
    </section>
  )
}
