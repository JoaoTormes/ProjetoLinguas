import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type LinguaCurso, type NotaRevisao, type Palavra } from '../api'
import { chave, ehChines, ehFrances, ehRusso, linguaDoIdioma } from '../catalogos'
import {
  alternativas,
  BOTOES,
  conferir,
  conferirFala,
  avisoTreino,
  contar,
  doCatalogo,
  montarRodada,
  quando,
  useConsultaFila,
  useMarcarTreino,
  useRodada,
  type Correcao,
  type ItemTreino,
  type ModoRodada,
  type PalavraCatalogo,
} from '../revisao'
import { classeCampo } from '../estilos'
import { useHsk } from '../hsk'
import { falar, paraFalar, useVoz } from '../voz'
import BotaoAudio from '../components/BotaoAudio'
import Ditado from '../components/Ditado'
import Escuta from '../components/Escuta'
import Exemplo from '../components/Exemplo'
import GeneroTreino from '../components/Genero'
import VerbosTreino from '../components/Verbos'
import CasosTreino from '../components/Casos'
import Professor from '../components/Professor'
import { temReconhecimento, useReconhecimento } from '../reconhecimento'
import { Botao, Carregando, Erro, MensagemErro, SeletorIdioma, TituloPagina } from '../components/ui'

// Treinar: cada modo é uma RODADA própria, com placar próprio.
// A rodada começa pelas palavras que a revisão de hoje pede (essas vão para o SM-2) e completa
// com outras palavras suas como TREINO EXTRA (não mudam a data de revisão). Assim, terminar um modo
// não "esvazia" os outros, e dá para treinar mesmo sem nada agendado para hoje.
// - Cartão: você lembra e se avalia (4 botões).
// - Múltipla escolha: a palavra e 4 traduções (as erradas vêm das suas outras palavras). Nota automática.
// - Digitar: a tradução, e você escreve a palavra. Nota automática (acento errado = "difícil").
// - Ouvir: a voz fala a palavra e você escolhe qual foi. Só com voz do idioma no navegador.
// - Falar: você fala a palavra no microfone e o reconhecimento de voz do navegador confere (não vai para o SM-2).
// - Ditado (francês e russo): frases do Curso A1, em components/Ditado.tsx.
// - Gênero (francês e russo): masculino, feminino ou neutro, em components/Genero.tsx.
// - Verbos (francês e russo): conjugação no presente, em components/Verbos.tsx.
// - Escuta (francês e russo): ouvir um diálogo sem texto e responder, em components/Escuta.tsx.
// - Casos (só russo): a palavra no genitivo, acusativo ou prepositivo, em components/Casos.tsx.
// - Professor (IA): uma IA local (Ollama) corrige a frase que você escreve, em components/Professor.tsx.
// Terminar uma rodada marca a atividade do dia no checklist (Vocabulário, Falar em voz alta ou Escrever frases).

type ModoPagina = ModoRodada | 'ditado' | 'escuta' | 'genero' | 'verbos' | 'casos' | 'professor'

const MODOS: { id: ModoPagina; rotulo: string }[] = [
  { id: 'cartao', rotulo: 'Cartão' },
  { id: 'escolha', rotulo: 'Múltipla escolha' },
  { id: 'digitar', rotulo: 'Digitar' },
  { id: 'ouvir', rotulo: 'Ouvir' },
  { id: 'falar', rotulo: 'Falar' },
  { id: 'ditado', rotulo: 'Ditado' },
  { id: 'escuta', rotulo: 'Escuta' },
  { id: 'genero', rotulo: 'Gênero' },
  { id: 'verbos', rotulo: 'Verbos' },
  { id: 'casos', rotulo: 'Casos' },
  { id: 'professor', rotulo: 'Professor (IA)' },
]

// Ditado, Escuta, Gênero e Verbos usam dados do Curso A1: só existem no francês e no russo.
const SO_NO_CURSO: ModoPagina[] = ['ditado', 'escuta', 'genero', 'verbos']
const linguaDoCurso = (idioma: Idioma): LinguaCurso | null => (ehFrances(idioma) ? 'frances' : ehRusso(idioma) ? 'russo' : null)
// Casos (declinação) só existe no russo.
const modosDo = (idioma: Idioma) =>
  MODOS.filter((m) => (m.id === 'casos' ? ehRusso(idioma) : !SO_NO_CURSO.includes(m.id) || linguaDoCurso(idioma)))

export default function Treinar() {
  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  const [parametros, setParametros] = useSearchParams()
  const [escolhido, setModo] = useState<ModoPagina>('cartao')

  if (idiomas.error) return <Erro erro={idiomas.error} />
  if (!idiomas.data) return <Carregando />
  const ativos = idiomas.data.filter((i) => i.ativo)
  const idioma = ativos.find((i) => i.id === Number(parametros.get('idioma'))) ?? ativos[0]
  if (!idioma) return <p className="text-cinza">Nenhum idioma ativo.</p>
  const modos = modosDo(idioma)
  const modo = modos.some((m) => m.id === escolhido) ? escolhido : 'cartao' // ex.: estava no Ditado e trocou para o chinês

  const pilula = (ativo: boolean) =>
    `inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap ${
      ativo ? 'border-coral bg-coral text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
    }`

  return (
    <>
      <TituloPagina lateral={<SeletorIdioma idiomas={ativos} atual={idioma.id} onTrocar={(id) => setParametros({ idioma: String(id) })} />}>
        Treinar
      </TituloPagina>
      <div role="group" aria-label="Modo de treino" className="flex flex-wrap gap-2">
        {modos.map((m) => (
          <button key={m.id} type="button" aria-pressed={modo === m.id} onClick={() => setModo(m.id)} className={pilula(modo === m.id)}>
            {m.rotulo}
          </button>
        ))}
      </div>
      {/* key: trocar de idioma recomeça tudo */}
      <Modos key={idioma.id} idioma={idioma} modo={modo} />
    </>
  )
}

// Guarda a rodada de cada modo: trocar de modo só ESCONDE a rodada (atributo hidden), não a apaga.
// Assim, ao voltar, você continua na mesma palavra e com o mesmo placar.
// Cada modo só é montado na primeira vez que você o abre ("abertos").
function Modos({ idioma, modo }: { idioma: Idioma; modo: ModoPagina }) {
  const [abertos, setAbertos] = useState<ModoPagina[]>([modo])
  const lingua = linguaDoCurso(idioma)
  if (!abertos.includes(modo)) setAbertos([...abertos, modo]) // mudança condicional durante o desenho: permitida

  return (
    <>
      {MODOS.filter((m) => abertos.includes(m.id)).map((m) => (
        <div key={m.id} hidden={m.id !== modo}>
          {m.id === 'ditado' ? (
            lingua && <Ditado idioma={idioma} lingua={lingua} codigo={linguaDoIdioma(idioma) ?? ''} />
          ) : m.id === 'escuta' ? (
            lingua && <Escuta idioma={idioma} lingua={lingua} codigo={linguaDoIdioma(idioma) ?? ''} />
          ) : m.id === 'genero' ? (
            lingua && <GeneroTreino idioma={idioma} lingua={lingua} />
          ) : m.id === 'verbos' ? (
            lingua && <VerbosTreino idioma={idioma} lingua={lingua} />
          ) : m.id === 'casos' ? (
            <CasosTreino idioma={idioma} />
          ) : m.id === 'professor' ? (
            <Professor idioma={idioma} />
          ) : (
            <Sessao idioma={idioma} modo={m.id} />
          )}
        </div>
      ))}
    </>
  )
}

// O catálogo de onde vêm palavras novas para completar a rodada: o vocabulário do Curso A1
// (francês e russo, com tradução em português) ou o HSK 1 e 2 (chinês). Os mesmos dados das abas do Vocabulário
// (a mesma chave do cache: não pede de novo). Se falhar, o treino segue só com as suas palavras.
function useCatalogo(idioma: Idioma): { fonte: string; palavras: PalavraCatalogo[] | undefined } {
  const lingua = linguaDoCurso(idioma)
  const chines = ehChines(idioma)
  const curso = useQuery({ queryKey: ['curso', lingua], queryFn: () => api.curso(lingua!), enabled: lingua !== null, staleTime: Infinity })
  const hsk = useHsk(chines)
  if (lingua) {
    const palavras = curso.error
      ? []
      : curso.data?.vocabulario.flatMap((t) => t.palavras.map(({ termo, traducao, nota }) => ({ termo, traducao, nota })))
    return { fonte: 'Curso A1', palavras }
  }
  if (chines)
    return { fonte: 'HSK', palavras: hsk.error ? [] : hsk.data?.map((p) => ({ termo: p.hanzi, traducao: p.traducao, nota: p.pinyin })) }
  return { fonte: '', palavras: [] }
}

// Carrega os dados e monta a rodada UMA vez. Espera respostas pendentes e recargas da fila terminarem:
// senão uma palavra que você acabou de responder (em outro modo) poderia voltar como "de hoje".
function Sessao({ idioma, modo }: { idioma: Idioma; modo: ModoRodada }) {
  const fila = useConsultaFila(idioma)
  // Todas as palavras do idioma: de onde saem os extras e as alternativas erradas.
  const todas = useQuery({ queryKey: ['palavras', idioma.id], queryFn: () => api.palavras(idioma.id) })
  const catalogo = useCatalogo(idioma)
  const respostasPendentes = useIsMutating()
  const [numero, setNumero] = useState(0)
  const [rodada, setRodada] = useState<{ numero: number; itens: ItemTreino[] } | null>(null)

  if (rodada === null && fila.data && todas.data && catalogo.palavras && !fila.isFetching && respostasPendentes === 0) {
    // Mudar o estado durante o desenho é permitido quando é condicional (o React desenha de novo na hora).
    const itens = montarRodada(fila.data.itens, todas.data, catalogo.palavras, catalogo.fonte, numero, numero * 7919 + idioma.id)
    setRodada({ numero, itens })
  }

  const erro = fila.error ?? todas.error
  if (erro) return <Erro erro={erro} />
  if (!rodada || !todas.data) return <Carregando />

  const novaRodada = () => {
    setNumero((n) => n + 1)
    setRodada(null)
  }
  return (
    <Rodada
      key={rodada.numero}
      idioma={idioma}
      modo={modo}
      itens={rodada.itens}
      todas={todas.data}
      catalogo={catalogo.palavras ?? []}
      onNova={novaRodada}
    />
  )
}

// conta: a resposta ainda vai para o SM-2 (a palavra está na fila de hoje).
const rotuloItem = (item: ItemTreino, jaTenho: boolean, conta: boolean, modo: ModoRodada) =>
  item.deCatalogo
    ? `Do ${item.deCatalogo}${jaTenho ? '' : ' · ainda não está no seu vocabulário'}`
    : !conta
      ? modo === 'falar'
        ? 'Pronúncia · não muda a agenda'
        : item.extra
          ? 'Treino extra · não muda a agenda'
          : 'Já revisada hoje · agora é treino extra'
      : item.proxima_revisao
        ? 'Revisão de hoje'
        : 'Palavra nova'

type PropsRodada = {
  idioma: Idioma
  modo: ModoRodada
  itens: ItemTreino[]
  todas: Palavra[]
  catalogo: PalavraCatalogo[]
  onNova: () => void
}

function Rodada({ idioma, modo, itens, todas, catalogo, onNova }: PropsRodada) {
  const { atual, restantes, placar, responder, contaParaRevisao, erroEnvio } = useRodada(idioma, itens, modo)
  // De onde saem as alternativas erradas: as suas palavras + as do catálogo (assim há opções mesmo com poucas palavras).
  const opcoes = useMemo(() => [...todas, ...catalogo.map((p, i) => doCatalogo(p, i, ''))], [todas, catalogo])
  const tenho = new Set(todas.map((p) => chave(p.termo)))
  const feitas = placar.certas + placar.erros
  // Quantas palavras desta rodada contaram para a revisão (calculado no fim: aí todas já foram respondidas).
  const [contadas, setContadas] = useState<Set<number>>(new Set())
  const doDia = contadas.size
  const marcar = useMarcarTreino(idioma, modo, !atual && itens.length > 0)
  const aviso = avisoTreino(marcar.data)
  const responderEContar = (nota: NotaRevisao) => {
    if (atual && contaParaRevisao(atual)) setContadas((c) => new Set(c).add(atual.id))
    responder(nota)
  }

  return (
    <section
      aria-label="Rodada de treino"
      className="mx-auto flex w-full max-w-xl flex-col gap-4 rounded-2xl border border-borda bg-white p-6"
    >
      {atual && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-cinza">
          <span>
            <b className="text-tinta">{restantes}</b> {restantes === 1 ? 'restante' : 'restantes'} nesta rodada
          </span>
          {feitas > 0 && (
            <span>
              {contar(placar.certas, 'certa', 'certas')} · {contar(placar.erros, 'erro', 'erros')}
            </span>
          )}
          <span className={`basis-full text-xs font-semibold uppercase ${contaParaRevisao(atual) ? 'text-coral-escuro' : 'text-cinza'}`}>
            {rotuloItem(atual, tenho.has(chave(atual.termo)), contaParaRevisao(atual), modo)}
          </span>
          {/* key: o botão de cada palavra começa do zero */}
          {atual.deCatalogo && <Adicionar key={atual.termo} item={atual} idioma={idioma} jaTenho={tenho.has(chave(atual.termo))} />}
        </div>
      )}

      {atual ? (
        // key: cada palavra começa com a tela limpa
        <Pergunta key={`${atual.id}-${feitas}`} item={atual} todas={opcoes} idioma={idioma} modo={modo} onResponder={responderEContar} />
      ) : itens.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <p className="m-0 font-titulo text-secao font-bold">Nada para treinar ainda</p>
          <p className="m-0 text-cinza">
            {todas.length === 0 ? `Ainda não há palavras de ${idioma.nome}.` : 'Nenhuma palavra com tradução para treinar.'}
          </p>
          <Link to="/vocabulario" className="font-semibold text-marinho">
            Ir para o Vocabulário
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <p className="m-0 font-titulo text-secao font-bold">Rodada concluída 🎉</p>
          <p className="m-0 text-cinza">
            {contar(placar.certas, 'certa', 'certas')} e {contar(placar.erros, 'erro', 'erros')}.{' '}
            {modo === 'falar'
              ? 'Treino de pronúncia: a agenda das palavras não muda.'
              : doDia === 0
                ? 'Foi só treino extra: a agenda das palavras não mudou.'
                : doDia === itens.length
                  ? 'Todas contaram para a revisão de hoje.'
                  : `${doDia} ${doDia === 1 ? 'contou' : 'contaram'} para a revisão de hoje; as outras foram treino extra.`}
          </p>
          {aviso && <p className="m-0 text-sm font-semibold text-marinho">{aviso}</p>}
          <Botao variante="destaque" className="mt-2 min-h-12 self-stretch" onClick={onNova}>
            Nova rodada
          </Botao>
        </div>
      )}
      {erroEnvio && <MensagemErro>Não salvou a última resposta: {erroEnvio.message}</MensagemErro>}
    </section>
  )
}

// Põe a palavra do catálogo no seu vocabulário: a partir daí ela entra na revisão espaçada (como nova).
function Adicionar({ item, idioma, jaTenho }: { item: ItemTreino; idioma: Idioma; jaTenho: boolean }) {
  const cliente = useQueryClient()
  const adicionar = useMutation({
    mutationFn: () => api.criarPalavra({ idioma_id: idioma.id, termo: item.termo, traducao: item.traducao, nota: item.nota }),
    // Atualiza as suas palavras (e com elas a fila) e a meta da semana.
    onSuccess: () =>
      Promise.all([cliente.invalidateQueries({ queryKey: ['palavras'] }), cliente.invalidateQueries({ queryKey: ['metas'] })]),
  })
  if (jaTenho || adicionar.isSuccess) {
    return <span className="basis-full text-sm font-semibold text-marinho">✓ No seu vocabulário: entra na revisão espaçada</span>
  }
  return (
    <span className="flex basis-full flex-col gap-1">
      <Botao tamanho="p" className="self-start" onClick={() => adicionar.mutate()} disabled={adicionar.isPending}>
        {adicionar.isPending ? 'Adicionando...' : '+ Adicionar ao meu vocabulário'}
      </Botao>
      {adicionar.error && <MensagemErro>{adicionar.error.message}</MensagemErro>}
    </span>
  )
}

type PropsPergunta = { item: ItemTreino; todas: Palavra[]; idioma: Idioma; modo: ModoRodada; onResponder: (n: NotaRevisao) => void }

function Pergunta(props: PropsPergunta) {
  if (props.modo === 'escolha') return <Escolha {...props} campo="traducao" />
  if (props.modo === 'ouvir') return <Escolha {...props} campo="termo" />
  if (props.modo === 'digitar') return <Digitar {...props} />
  if (props.modo === 'falar') return <Falar {...props} />
  return <Cartao {...props} />
}

// A palavra em destaque (no topo de Cartão e Múltipla escolha).
function Destaque({ item, idioma }: { item: ItemTreino; idioma: Idioma }) {
  const lingua = linguaDoIdioma(idioma)
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-creme p-6 text-center">
      <span className="font-titulo text-titulo font-bold" lang={lingua ?? undefined}>
        {item.termo}
      </span>
      {lingua && <BotaoAudio texto={paraFalar(item.termo)} lingua={lingua} tamanho="g" />}
      <Exemplo frase={item.exemplo} lingua={lingua ?? undefined} />
    </div>
  )
}

function Cartao({ item, idioma, onResponder }: PropsPergunta) {
  const [revelado, setRevelado] = useState(false)
  return (
    <>
      <Destaque item={item} idioma={idioma} />
      {revelado ? (
        <>
          <p className="m-0 text-center font-titulo text-secao font-bold text-coral-escuro">{item.traducao || '(sem tradução)'}</p>
          {item.nota && <p className="m-0 text-center text-cinza">{item.nota}</p>}
          <BotoesNota item={item} onResponder={onResponder} />
        </>
      ) : (
        <Botao variante="destaque" className="min-h-12" onClick={() => setRevelado(true)}>
          Mostrar tradução
        </Botao>
      )}
    </>
  )
}

function BotoesNota({ item, onResponder }: { item: ItemTreino; onResponder: (n: NotaRevisao) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {BOTOES.map((b) => (
        <Botao
          key={b.nota}
          variante={b.nota === 0 ? 'secundario' : 'primario'}
          className="min-h-13 flex-col gap-0!"
          onClick={() => onResponder(b.nota)}
        >
          {b.rotulo}
          {/* Embaixo: quando a palavra volta. No treino extra a agenda não muda, então não há data. */}
          <span className="text-xs font-normal opacity-80">
            {b.nota === 0 ? 'repete na rodada' : item.extra ? 'treino extra' : quando(item.previsto[b.nota])}
          </span>
        </Botao>
      ))}
    </div>
  )
}

// Múltipla escolha (campo = tradução) e Ouvir (campo = termo: você ouve e escolhe a palavra).
function Escolha({ item, todas, idioma, onResponder, campo }: PropsPergunta & { campo: 'traducao' | 'termo' }) {
  const lingua = linguaDoIdioma(idioma)
  const voz = useVoz(lingua ?? '')
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const ouvir = campo === 'termo'
  const opcoes = alternativas(item, todas, campo)

  // No modo Ouvir, a palavra toca sozinha quando aparece.
  useEffect(() => {
    if (ouvir && voz) falar(voz, paraFalar(item.termo))
  }, [ouvir, voz, item.termo])

  if (ouvir && (!lingua || !voz)) {
    return <p className="m-0 text-cinza">Este navegador não tem voz de {idioma.nome}: o modo Ouvir precisa dela. Use outro modo.</p>
  }
  if (opcoes.length < 2) {
    return <p className="m-0 text-cinza">Poucas palavras com tradução para montar alternativas. Use o modo Cartão ou Digitar.</p>
  }
  const certa = item[campo]
  const acertou = escolhida === certa

  return (
    <>
      {ouvir ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-creme p-6 text-center">
          <span className="text-sm text-cinza">Qual palavra você ouviu?</span>
          <Botao onClick={() => voz && falar(voz, paraFalar(item.termo))}>Ouvir de novo</Botao>
          {escolhida && <span className="text-cinza">{item.traducao}</span>}
        </div>
      ) : (
        <Destaque item={item} idioma={idioma} />
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        {opcoes.map((o) => {
          const estado = !escolhida
            ? ''
            : o === certa
              ? 'border-marinho! bg-marinho! text-white!'
              : o === escolhida
                ? 'border-coral! bg-[#fff4f2]! line-through'
                : 'opacity-60'
          return (
            <Botao
              key={o}
              className={`min-h-12 whitespace-normal! text-left ${estado}`}
              // aria-disabled em vez de disabled: o "disabled" deixa o botão transparente e apagaria as cores do resultado
              aria-disabled={escolhida !== null}
              lang={ouvir ? (lingua ?? undefined) : undefined}
              onClick={() => escolhida === null && setEscolhida(o)}
            >
              {o}
            </Botao>
          )
        })}
      </div>
      {escolhida && (
        <div className="flex flex-col items-center gap-2">
          <p className={`m-0 font-bold ${acertou ? 'text-marinho' : 'text-coral-escuro'}`}>{acertou ? 'Certo!' : `Era: ${certa}`}</p>
          <Botao variante="destaque" className="min-h-12 self-stretch" onClick={() => onResponder(acertou ? 2 : 0)}>
            Continuar
          </Botao>
        </div>
      )}
    </>
  )
}

function Digitar({ item, idioma, onResponder }: PropsPergunta) {
  const lingua = linguaDoIdioma(idioma)
  const [texto, setTexto] = useState('')
  const [correcao, setCorrecao] = useState<Correcao | null>(null)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!correcao) setCorrecao(conferir(texto, item, ehChines(idioma)))
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <div className="flex flex-col items-center gap-1 rounded-2xl bg-creme p-6 text-center">
        <span className="text-xs font-semibold text-cinza uppercase">Escreva em {idioma.nome}</span>
        <span className="font-titulo text-secao font-bold">{item.traducao || '(sem tradução)'}</span>
      </div>
      <input
        aria-label={`Palavra em ${idioma.nome}`}
        lang={lingua ?? undefined}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        disabled={correcao !== null}
        autoFocus
        autoComplete="off"
        spellCheck={false}
        placeholder={ehChines(idioma) ? 'Hanzi ou pinyin (sem tons)' : 'Sua resposta'}
        className={`${classeCampo} text-center text-lg`}
      />
      {!correcao ? (
        <Botao type="submit" variante="destaque" className="min-h-12">
          Conferir
        </Botao>
      ) : (
        <div className="flex flex-col items-center gap-2 text-center">
          <p className={`m-0 font-bold ${correcao.nota === 0 ? 'text-coral-escuro' : 'text-marinho'}`}>{correcao.mensagem}</p>
          <p className="m-0">
            <span className="font-titulo text-lg font-bold" lang={lingua ?? undefined}>
              {item.termo}
            </span>
            {item.nota && <span className="ml-2 text-cinza">{item.nota}</span>}
          </p>
          {lingua && <BotaoAudio texto={paraFalar(item.termo)} lingua={lingua} />}
          <Botao variante="destaque" className="min-h-12 self-stretch" onClick={() => onResponder(correcao.nota)}>
            Continuar
          </Botao>
          {correcao.nota === 0 && (
            // A correção automática não entende sinônimos: se você sabe que acertou, conta como "bom".
            <Botao variante="fantasma" tamanho="p" onClick={() => onResponder(2)}>
              Eu acertei (contar como certo)
            </Botao>
          )}
        </div>
      )}
    </form>
  )
}

// Falar: você fala a palavra no microfone; o reconhecimento de voz do navegador devolve o que entendeu.
// Acertou na hora = Bom; precisou tentar de novo = Difícil; desistiu = Errei (só para o placar: não vai para o SM-2).
function Falar({ item, idioma, onResponder }: PropsPergunta) {
  const lingua = linguaDoIdioma(idioma)
  const { ouvindo, erro, ouvir } = useReconhecimento(lingua ?? '')
  const [tentativas, setTentativas] = useState(0)
  const [ouvido, setOuvido] = useState<{ texto: string; acertou: boolean } | null>(null)

  if (!temReconhecimento || !lingua) {
    return (
      <p className="m-0 text-cinza">
        Este navegador não tem reconhecimento de voz{lingua ? '' : ` para ${idioma.nome}`}. Use o Chrome ou o Edge para o modo Falar.
      </p>
    )
  }

  const falarAgora = () =>
    ouvir((alternativas) => {
      setTentativas((t) => t + 1)
      setOuvido({ texto: alternativas[0] ?? '', acertou: conferirFala(alternativas, item) })
    })

  return (
    <>
      <Destaque item={item} idioma={idioma} />
      <p className="m-0 text-center text-cinza">
        {item.traducao}
        {item.nota && ` · ${item.nota}`}
      </p>
      {ouvido?.acertou ? (
        <div className="flex flex-col items-center gap-2">
          <p className="m-0 font-bold text-marinho">Certo! Entendi "{ouvido.texto}"</p>
          <Botao variante="destaque" className="min-h-12 self-stretch" onClick={() => onResponder(tentativas > 1 ? 1 : 2)}>
            Continuar
          </Botao>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Botao variante="destaque" className="min-h-14 self-stretch text-lg" onClick={falarAgora} disabled={ouvindo}>
            {ouvindo ? '🎙 Ouvindo... fale agora' : ouvido ? '🎙 Tentar de novo' : '🎙 Falar'}
          </Botao>
          {ouvido && (
            <p className="m-0 text-center text-coral-escuro">
              {ouvido.texto ? `Entendi "${ouvido.texto}".` : 'Não entendi.'} Ouça o exemplo e tente de novo.
            </p>
          )}
          {erro && <MensagemErro>{erro}</MensagemErro>}
          {ouvido && (
            <Botao variante="fantasma" tamanho="p" onClick={() => onResponder(0)}>
              Pular esta palavra
            </Botao>
          )}
          <p className="m-0 text-center text-xs text-cinza">
            O navegador envia o áudio para o serviço de reconhecimento dele (Google no Chrome, Microsoft no Edge). O microfone só liga
            quando você aperta o botão.
          </p>
        </div>
      )}
    </>
  )
}
