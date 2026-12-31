import { useState, type FormEvent } from 'react'
import { type Idioma, type LinguaCurso } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { comPronome, formasDe, grupoDe, pessoasDe, pessoasPtDe, variantes, VERBOS, type Tempo, type Verbo } from '../dados/verbos'
import { classeCampo, classePilula } from '../estilos'
import { avisoTreino, conferir, contar, embaralhar, useMarcarTreino } from '../revisao'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'
import { Botao } from './ui'

// Modo "Verbos" da página Treinar: aparece "nous ___ (parler)" e você escreve a forma no presente
// ou no passado (passé composé no francês; no russo, o passado muda pelo gênero: он знал, она́ зна́ла).
// A correção é a mesma do Digitar (conferir): acento errado conta como "quase".
// Também dá para só consultar a tabela de cada verbo. Terminar a rodada marca "Escrever frases".

const POR_RODADA = 10
type Pergunta = { verbo: Verbo; pessoa: number }

export default function VerbosTreino({ idioma, lingua }: { idioma: Idioma; lingua: LinguaCurso }) {
  const [numero, setNumero] = useState(0)
  // Sorteada ao abrir: senão a primeira rodada seria sempre a mesma.
  const [semente] = useState(() => Math.floor(Math.random() * 1_000_000))
  const [tabela, setTabela] = useState(false)
  const [tempo, setTempo] = useState<Tempo>('presente')
  const verbos = VERBOS[lingua]
  // Todas as combinações verbo × pessoa, embaralhadas; cada rodada pega 10 diferentes.
  const todas = verbos.flatMap((verbo) => pessoasDe(lingua, tempo).map((_, pessoa) => ({ verbo, pessoa })))
  const perguntas = embaralhar(todas, semente + numero * 104729).slice(0, POR_RODADA)
  const trocarTempo = (t: Tempo) => {
    setTempo(t)
    setNumero((n) => n + 1) // trocar de tempo começa uma rodada nova
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Tempo verbal" className="flex gap-2">
          {(['presente', 'passado'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={tempo === t} onClick={() => trocarTempo(t)} className={classePilula(tempo === t)}>
              {t === 'presente' ? 'Presente' : 'Passado'}
            </button>
          ))}
        </div>
        <Botao tamanho="p" onClick={() => setTabela((t) => !t)}>
          {tabela ? 'Voltar ao exercício' : 'Ver as tabelas'}
        </Botao>
      </div>
      {/* As tabelas só escondem a rodada (hidden): ao voltar, você continua de onde parou. */}
      {tabela && <Tabelas lingua={lingua} tempo={tempo} codigo={linguaDoIdioma(idioma) ?? ''} />}
      <div hidden={tabela}>
        <Rodada key={numero} idioma={idioma} lingua={lingua} tempo={tempo} perguntas={perguntas} onNova={() => setNumero((n) => n + 1)} />
      </div>
    </div>
  )
}

type PropsRodada = { idioma: Idioma; lingua: LinguaCurso; tempo: Tempo; perguntas: Pergunta[]; onNova: () => void }

function Rodada({ idioma, lingua, tempo, perguntas, onNova }: PropsRodada) {
  const [indice, setIndice] = useState(0)
  const [certas, setCertas] = useState(0)
  const [texto, setTexto] = useState('')
  const [resultado, setResultado] = useState<ReturnType<typeof conferir> | null>(null)
  const terminou = indice >= perguntas.length
  const marcar = useMarcarTreino(idioma, 'verbos', terminou)
  const aviso = avisoTreino(marcar.data)
  const codigo = linguaDoIdioma(idioma) ?? ''

  if (terminou) {
    return (
      <section aria-label="Verbos" className="flex flex-col items-center gap-2 rounded-2xl border border-borda bg-white p-6 text-center">
        <p className="m-0 font-titulo text-secao font-bold">Rodada concluída 🎉</p>
        <p className="m-0 text-cinza">
          {contar(certas, 'acerto', 'acertos')} em {perguntas.length}.
        </p>
        {aviso && <p className="m-0 text-sm font-semibold text-marinho">{aviso}</p>}
        <Botao variante="destaque" className="mt-2 min-h-12 self-stretch" onClick={onNova}>
          Nova rodada
        </Botao>
      </section>
    )
  }

  const { verbo, pessoa } = perguntas[indice]
  const pessoas = pessoasDe(lingua, tempo)
  const certa = formasDe(verbo, tempo)[pessoa]
  const completa = comPronome(lingua, pessoa, certa, pessoas[pessoa])
  // Pronome que aparece antes da lacuna. No francês, "je" vira "j'" antes de vogal: mostramos "je / j'".
  const pronome = lingua === 'frances' && pessoa === 0 ? "je / j'" : pessoas[pessoa]

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (resultado) {
      setResultado(null)
      setTexto('')
      setIndice((i) => i + 1)
      return
    }
    if (!texto.trim()) return
    // Aceita a forma sozinha ("parlons") ou com qualquer um dos pronomes ("elle parle", "j'aime").
    // conferir separa as respostas aceitas por ";" e dá 2 (certo), 1 (só o acento errado) ou 0.
    // variantes: com être, "allé(e)" aceita "allé" e "allée".
    const aceitas = variantes(certa).flatMap((f) => [f, ...pessoas[pessoa].split(' / ').map((p) => comPronome(lingua, pessoa, f, p))])
    const r = conferir(texto, { termo: aceitas.join(';'), nota: '' }, false)
    setResultado(r)
    if (r.nota === 2) setCertas((c) => c + 1)
  }

  return (
    <form onSubmit={enviar} aria-label="Verbos" className="flex flex-col gap-4 rounded-2xl border border-borda bg-white p-6">
      <div className="flex justify-between text-sm text-cinza">
        <span>
          <b className="text-tinta">{perguntas.length - indice}</b> restantes
        </span>
        {indice > 0 && <span>{contar(certas, 'acerto', 'acertos')}</span>}
      </div>
      <div className="flex flex-col items-center gap-1 rounded-2xl bg-creme p-6 text-center">
        <span className="text-xs font-semibold text-cinza uppercase">
          {tempo === 'presente' ? 'Presente' : 'Passado'} · {pessoasPtDe(lingua, tempo)[pessoa]}
        </span>
        <span lang={codigo} className="font-titulo text-titulo font-bold">
          {pronome} ___
        </span>
        <span className="text-cinza">
          <span lang={codigo}>{verbo.infinitivo}</span> · {verbo.traducao}
        </span>
      </div>
      <input
        lang={codigo}
        aria-label="Sua resposta"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={texto}
        readOnly={resultado !== null}
        onChange={(e) => setTexto(e.target.value)}
        className={classeCampo}
        placeholder="Escreva a forma do verbo"
        autoFocus
      />
      {resultado && (
        <div className="flex flex-col items-center gap-1 text-center">
          <p className={`m-0 font-bold ${resultado.nota === 2 ? 'text-marinho' : 'text-coral-escuro'}`}>{resultado.mensagem}</p>
          <p className="m-0 flex items-center gap-2">
            <b lang={codigo} className="font-titulo text-lg">
              {completa}
            </b>
            <BotaoAudio texto={paraFalar(completa)} lingua={codigo} />
          </p>
          <p className="m-0 text-sm text-cinza">{grupoDe(verbo, tempo)}</p>
        </div>
      )}
      <Botao variante="destaque" type="submit" className="min-h-12">
        {resultado ? 'Continuar' : 'Conferir'}
      </Botao>
    </form>
  )
}

function Tabelas({ lingua, tempo, codigo }: { lingua: LinguaCurso; tempo: Tempo; codigo: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {VERBOS[lingua].map((v) => (
        <section key={v.infinitivo} className="rounded-xl border border-borda bg-white p-4">
          <h3 className="m-0 font-titulo text-lg">
            <span lang={codigo}>{v.infinitivo}</span> <span className="text-sm font-normal text-cinza">· {v.traducao}</span>
          </h3>
          <p className="m-0 mb-2 text-xs text-cinza">{grupoDe(v, tempo)}</p>
          <ul lang={codigo} className="m-0 list-none p-0 leading-relaxed">
            {formasDe(v, tempo).map((f, i) => (
              <li key={i}>{comPronome(lingua, i, f, pessoasDe(lingua, tempo)[i])}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
