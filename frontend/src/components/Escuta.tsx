import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, type Fala, type Idioma, type LinguaCurso } from '../api'
import { ESCUTA_EXTRA, type DialogoEscuta } from '../dados/escuta'
import { classePilula } from '../estilos'
import { avisoTreino, embaralhar, useMarcarTreino } from '../revisao'
import { falar, falarEmSequencia, paraFalar, useVoz } from '../voz'
import { Botao, Carregando, Erro } from './ui'

// Modo Escuta da página Treinar: a voz lê um diálogo SEM mostrar o texto. Depois vêm perguntas
// (ouça uma fala e escolha a tradução certa) e só no fim aparece o texto com a tradução.
// Os diálogos: os 4 do Curso A1 + os de dados/escuta.ts. Terminar marca "Ouvir áudio ou podcast".

const PERGUNTAS = 3 // falas perguntadas por diálogo
const DEVAGAR = 0.6

type Pergunta = { fala: Fala; opcoes: string[] } // opcoes: traduções; a certa é fala.traducao

// Escolhe as falas perguntadas e monta as opções (a tradução certa + 2 de outras falas do mesmo diálogo).
// "semente" fixa o sorteio: o mesmo diálogo traz sempre as mesmas perguntas (e o desenho não muda a cada render).
function montarPerguntas(falas: Fala[], semente: number): Pergunta[] {
  return embaralhar(falas, semente)
    .slice(0, PERGUNTAS)
    .map((fala, i) => {
      const outras = embaralhar(
        falas.filter((f) => f.traducao !== fala.traducao),
        semente + i + 1,
      ).slice(0, 2)
      return { fala, opcoes: embaralhar([fala.traducao, ...outras.map((f) => f.traducao)], semente + i + 7) }
    })
}

export default function Escuta({ idioma, lingua, codigo }: { idioma: Idioma; lingua: LinguaCurso; codigo: string }) {
  const curso = useQuery({ queryKey: ['curso', lingua], queryFn: () => api.curso(lingua), staleTime: Infinity })
  const voz = useVoz(codigo)
  const [indice, setIndice] = useState(0)

  if (curso.error) return <Erro erro={curso.error} />
  if (!curso.data) return <Carregando />
  if (!voz) {
    return (
      <p className="mx-auto max-w-xl rounded-2xl border border-borda bg-white p-6 text-cinza">
        Este navegador não tem voz de {idioma.nome}: a escuta precisa dela. No Windows, instale em Configurações → Hora e idioma → Fala.
      </p>
    )
  }

  const dialogos: DialogoEscuta[] = [...curso.data.dialogos.map((d) => ({ titulo: d.titulo, falas: d.falas })), ...ESCUTA_EXTRA[lingua]]

  return (
    <section aria-label="Escuta" className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div role="group" aria-label="Diálogos" className="flex flex-wrap gap-2">
        {dialogos.map((d, i) => (
          <button key={i} type="button" aria-pressed={i === indice} onClick={() => setIndice(i)} className={classePilula(i === indice)}>
            {d.titulo}
          </button>
        ))}
      </div>
      {/* key: trocar de diálogo recomeça a escuta */}
      <Rodada key={indice} idioma={idioma} voz={voz} dialogo={dialogos[indice]} semente={indice + 1} />
    </section>
  )
}

type PropsRodada = { idioma: Idioma; voz: SpeechSynthesisVoice; dialogo: DialogoEscuta; semente: number }

function Rodada({ idioma, voz, dialogo, semente }: PropsRodada) {
  const [tocando, setTocando] = useState<number | null>(null) // fala que está tocando agora
  const [ouviu, setOuviu] = useState(false) // as perguntas só aparecem depois de ouvir uma vez
  const [respostas, setRespostas] = useState<(string | null)[]>(() => Array(PERGUNTAS).fill(null))
  const perguntas = montarPerguntas(dialogo.falas, semente)
  const terminou = respostas.slice(0, perguntas.length).every((r) => r !== null)
  const marcar = useMarcarTreino(idioma, 'escuta', terminou)
  const aviso = avisoTreino(marcar.data)
  const acertos = perguntas.filter((p, i) => respostas[i] === p.fala.traducao).length

  // As duas pessoas com tons diferentes (você mais grave), para dar para distinguir as vozes.
  const ouvirTudo = (velocidade: number) => {
    setOuviu(true)
    falarEmSequencia(
      voz,
      dialogo.falas.map((f) => paraFalar(f.texto)),
      setTocando,
      dialogo.falas.map((f) => (f.voce ? 0.85 : 1.15)),
      velocidade,
    )
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-borda bg-white p-6">
      <div className="flex flex-col gap-3">
        <p className="m-0 text-cinza">Ouça o diálogo sem ler. Pode ouvir quantas vezes quiser.</p>
        <div className="flex flex-wrap gap-2">
          <Botao variante="destaque" onClick={() => ouvirTudo(0.8)}>
            ▶ Ouvir diálogo
          </Botao>
          <Botao variante="secundario" onClick={() => ouvirTudo(DEVAGAR)}>
            🐢 Devagar
          </Botao>
        </div>
        {/* Uma bolinha por fala: mostra o andamento sem mostrar o texto */}
        <div aria-hidden className="flex gap-1.5">
          {dialogo.falas.map((f, i) => (
            <span key={i} className={`h-2.5 flex-1 rounded-full ${i === tocando ? 'bg-coral' : f.voce ? 'bg-marinho/25' : 'bg-borda'}`} />
          ))}
        </div>
      </div>

      {ouviu && (
        <div className="flex flex-col gap-4 border-t border-borda pt-4">
          <h3 className="m-0 font-titulo text-secao">Entendeu?</h3>
          {perguntas.map((p, i) => {
            const resposta = respostas[i]
            return (
              <div key={i} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Botao variante="secundario" className="min-h-9 px-3" onClick={() => falar(voz, paraFalar(p.fala.texto))}>
                    🔊 Fala {i + 1}
                  </Botao>
                  <span className="text-sm text-cinza">O que essa pessoa disse?</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {p.opcoes.map((opcao) => {
                    const certa = opcao === p.fala.traducao
                    const cor =
                      resposta === null
                        ? 'border-borda bg-white text-tinta hover:border-cinza'
                        : certa
                          ? 'border-marinho bg-marinho text-white'
                          : opcao === resposta
                            ? 'border-coral bg-white line-through'
                            : 'border-borda bg-white text-tinta opacity-60'
                    return (
                      <button
                        key={opcao}
                        type="button"
                        disabled={resposta !== null}
                        onClick={() => setRespostas(respostas.map((r, j) => (j === i ? opcao : r)))}
                        className={`min-h-11 cursor-pointer rounded-xl border px-3 py-2 text-left text-sm font-semibold disabled:cursor-default ${cor}`}
                      >
                        {opcao}
                      </button>
                    )
                  })}
                </div>
                {resposta !== null && (
                  <p className={`m-0 text-sm ${resposta === p.fala.traducao ? 'text-marinho' : 'text-coral-escuro'}`}>
                    {resposta === p.fala.traducao ? '✓ Isso. ' : '✗ Era a outra. '}A fala era: <b className="text-tinta">{p.fala.texto}</b>
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {terminou && (
        <div className="flex flex-col gap-3 border-t border-borda pt-4">
          <p className="m-0 font-bold">
            {acertos} acerto{acertos === 1 ? '' : 's'} em {perguntas.length}.
            {aviso && <span className="font-normal text-cinza"> {aviso}</span>}
          </p>
          <h3 className="m-0 font-titulo text-secao">O diálogo</h3>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {dialogo.falas.map((f, i) => (
              <li
                key={i}
                className={`rounded-xl p-3 ${i === tocando ? 'bg-coral/10' : f.voce ? 'bg-creme' : 'bg-white ring-1 ring-borda'}`}
              >
                <span className="text-xs font-bold text-cinza uppercase">{f.voce ? 'Você' : f.quem}</span>
                <p className="m-0 font-semibold">{f.texto}</p>
                <p className="m-0 text-sm text-cinza">{f.traducao}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
