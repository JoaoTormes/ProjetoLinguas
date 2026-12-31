import { useState, type FormEvent } from 'react'
import { type Idioma } from '../api'
import { NOME_CASO, perguntaDe, REGRA, SUBSTANTIVOS, type Caso, type Pergunta } from '../dados/casos'
import { classeCampo, classePilula } from '../estilos'
import { avisoTreino, conferir, contar, embaralhar, useMarcarTreino } from '../revisao'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'
import { Botao } from './ui'

// Modo "Casos" da página Treinar (só no russo): aparece uma frase com lacuna e a palavra no nominativo,
// por exemplo "У меня́ нет ___ (сестра́)", e você escreve a forma certa (сестры́).
// A correção é a mesma do Digitar: o acento tônico não precisa ser digitado. Terminar a rodada marca "Escrever frases".

const POR_RODADA = 10
const CASOS: Caso[] = ['genitivo', 'acusativo', 'prepositivo']
type Filtro = Caso | 'todos'

export default function CasosTreino({ idioma }: { idioma: Idioma }) {
  const [numero, setNumero] = useState(0)
  const [semente] = useState(() => Math.floor(Math.random() * 1_000_000)) // sorteada ao abrir
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [tabela, setTabela] = useState(false)
  // Todas as combinações substantivo × caso, embaralhadas; cada rodada pega 10 diferentes.
  const casos = filtro === 'todos' ? CASOS : [filtro]
  const todas = SUBSTANTIVOS.flatMap((s) => casos.map((c) => perguntaDe(s, c)))
  const perguntas = embaralhar(todas, semente + numero * 7919).slice(0, POR_RODADA)
  const trocar = (f: Filtro) => {
    setFiltro(f)
    setNumero((n) => n + 1) // trocar de caso começa uma rodada nova
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Caso" className="flex flex-wrap gap-2">
          {(['todos', ...CASOS] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filtro === f} onClick={() => trocar(f)} className={classePilula(filtro === f)}>
              {f === 'todos' ? 'Todos' : NOME_CASO[f]}
            </button>
          ))}
        </div>
        <Botao tamanho="p" onClick={() => setTabela((t) => !t)}>
          {tabela ? 'Voltar ao exercício' : 'Ver a tabela'}
        </Botao>
      </div>
      {tabela && <Tabela />}
      {/* A tabela só esconde a rodada (hidden): ao voltar, você continua de onde parou. */}
      <div hidden={tabela}>
        <Rodada key={numero} idioma={idioma} perguntas={perguntas} onNova={() => setNumero((n) => n + 1)} />
      </div>
    </div>
  )
}

function Rodada({ idioma, perguntas, onNova }: { idioma: Idioma; perguntas: Pergunta[]; onNova: () => void }) {
  const [indice, setIndice] = useState(0)
  const [certas, setCertas] = useState(0)
  const [texto, setTexto] = useState('')
  const [resultado, setResultado] = useState<ReturnType<typeof conferir> | null>(null)
  const terminou = indice >= perguntas.length
  const marcar = useMarcarTreino(idioma, 'casos', terminou)
  const aviso = avisoTreino(marcar.data)

  if (terminou) {
    return (
      <section aria-label="Casos" className="flex flex-col items-center gap-2 rounded-2xl border border-borda bg-white p-6 text-center">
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

  const p = perguntas[indice]
  const completa = `${p.antes} ${p.resposta}${p.depois}`
  // A preposição que já está na frase (в, на, о, из, с), para aceitar também "в шко́ле" digitado inteiro.
  const preposicao = p.antes.split(' ').at(-1) ?? ''

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (resultado) {
      setResultado(null)
      setTexto('')
      setIndice((i) => i + 1)
      return
    }
    if (!texto.trim()) return
    const r = conferir(texto, { termo: `${p.resposta};${preposicao} ${p.resposta}`, nota: '' }, false)
    setResultado(r)
    if (r.nota === 2) setCertas((c) => c + 1)
  }

  return (
    <form onSubmit={enviar} aria-label="Casos" className="flex flex-col gap-4 rounded-2xl border border-borda bg-white p-6">
      <div className="flex justify-between text-sm text-cinza">
        <span>
          <b className="text-tinta">{perguntas.length - indice}</b> restantes
        </span>
        {indice > 0 && <span>{contar(certas, 'acerto', 'acertos')}</span>}
      </div>
      <div className="flex flex-col items-center gap-1 rounded-2xl bg-creme p-6 text-center">
        <span className="text-xs font-semibold text-cinza uppercase">{NOME_CASO[p.caso]}</span>
        <span lang="ru" className="font-titulo text-titulo font-bold">
          {p.antes} ___{p.depois}
        </span>
        <span className="text-cinza">
          <span lang="ru" className="font-semibold text-tinta">
            {p.substantivo.nominativo}
          </span>{' '}
          · {p.traducao}
        </span>
      </div>
      <input
        lang="ru"
        aria-label="Sua resposta"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={texto}
        readOnly={resultado !== null}
        onChange={(e) => setTexto(e.target.value)}
        className={classeCampo}
        placeholder="Escreva a palavra no caso certo"
        autoFocus
      />
      {resultado && (
        <div className="flex flex-col items-center gap-1 text-center">
          <p className={`m-0 font-bold ${resultado.nota === 2 ? 'text-marinho' : 'text-coral-escuro'}`}>{resultado.mensagem}</p>
          <p className="m-0 flex items-center gap-2">
            <b lang="ru" className="font-titulo text-lg">
              {completa}
            </b>
            <BotaoAudio texto={paraFalar(completa)} lingua="ru-RU" />
          </p>
          {p.substantivo.nota && <p className="m-0 text-sm font-semibold text-tinta">{p.substantivo.nota}</p>}
          <p className="m-0 text-sm text-cinza">{REGRA[p.caso]}</p>
        </div>
      )}
      <Botao variante="destaque" type="submit" className="min-h-12">
        {resultado ? 'Continuar' : 'Conferir'}
      </Botao>
    </form>
  )
}

function Tabela() {
  return (
    <div className="overflow-x-auto rounded-xl border border-borda bg-white">
      <table lang="ru" className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-creme text-left">
            <th className="px-3 py-2">Nominativo</th>
            <th className="px-3 py-2">Genitivo</th>
            <th className="px-3 py-2">Acusativo</th>
            <th className="px-3 py-2">Prepositivo</th>
          </tr>
        </thead>
        <tbody>
          {SUBSTANTIVOS.map((s) => (
            <tr key={s.nominativo} className="border-t border-areia">
              <td className="px-3 py-1.5">
                <b>{s.nominativo}</b>{' '}
                <span lang="pt-BR" className="text-cinza">
                  · {s.traducao}
                </span>
              </td>
              <td className="px-3 py-1.5">{s.genitivo}</td>
              <td className="px-3 py-1.5">{s.acusativo}</td>
              <td className="px-3 py-1.5">
                {s.lugar ? `${s.lugar} ` : ''}
                {s.prepositivo}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
