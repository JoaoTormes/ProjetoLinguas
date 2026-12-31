import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma, type LinguaCurso, type Palavra } from '../api'
import { chave, linguaDoIdioma } from '../catalogos'
import { comPronome, formasDe, grupoDe, pessoasDe, VERBOS, type Verbo } from '../dados/verbos'
import { classePilula } from '../estilos'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'
import Exemplo from './Exemplo'
import { Botao, MensagemErro } from './ui'

// Aba "Passado" do Vocabulário (francês e russo): a regra do passado no topo e um cartão por verbo,
// com o presente e o passado lado a lado, uma frase de exemplo e o botão de adicionar o verbo.
// Os verbos que já estão em "Minhas palavras" aparecem marcados (e dá para ver só eles).
// Os dados são os mesmos do treino de Verbos (dados/verbos.ts).

const REGRAS: Record<LinguaCurso, { titulo: string; itens: string[] }> = {
  frances: {
    titulo: 'Passé composé = avoir ou être no presente + particípio',
    itens: [
      'Particípio: -er vira -é (parler → parlé), -ir vira -i (finir → fini). Os irregulares é preciso decorar (fait, pris, vu, eu, été).',
      'A maioria usa avoir: j’ai mangé. Usam être os verbos de movimento (aller, venir, partir, arriver, sortir, rester) e os reflexivos (se lever, s’appeler).',
      'Com être, o particípio concorda com quem fez: elle est allée, nous sommes allés.',
      'Negação: o "ne... pas" fica em volta do auxiliar: je n’ai pas mangé.',
    ],
  },
  russo: {
    titulo: 'Passado = raiz do infinitivo + -л, -ла, -ло ou -ли',
    itens: [
      'Tira o -ть do infinitivo e põe -л: чита́ть → чита́л. Muda pelo GÊNERO e número, não pela pessoa.',
      'Masculino -л (он, я e ты se quem fala é homem), feminino -ла (она́, я e ты se é mulher), neutro -ло (оно́), plural -ли (мы, вы, они́).',
      'Exceções para decorar: идти́ → шёл, шла; мочь → мог, могла́. Às vezes o acento pula para o fim no feminino: жила́, пила́.',
      'Todos estes verbos são imperfectivos (ação em andamento ou hábito: "eu lia"). O perfectivo ("eu li até o fim") é outro verbo, que fica para depois.',
    ],
  },
}

const semAcento = (t: string) => chave(t).replace(/\u0301/g, '')

type Props = { idioma: Idioma; lingua: LinguaCurso; minhas: Palavra[] }

export default function Passado({ idioma, lingua, minhas }: Props) {
  const [soMeus, setSoMeus] = useState(false)
  const codigo = linguaDoIdioma(idioma) ?? ''
  const meus = new Set(minhas.map((p) => semAcento(p.termo)))
  const tenho = (v: Verbo) => meus.has(semAcento(v.infinitivo))
  // Os verbos que você já tem vêm primeiro; o resto na ordem do arquivo (do mais básico ao menos).
  const verbos = [...VERBOS[lingua]].sort((a, b) => Number(tenho(b)) - Number(tenho(a))).filter((v) => !soMeus || tenho(v))
  const quantosTenho = VERBOS[lingua].filter(tenho).length
  const regra = REGRAS[lingua]

  return (
    <section aria-label="Passado" className="flex flex-col gap-4">
      <div className="rounded-2xl bg-marinho p-5 text-white">
        <h3 className="m-0 mb-2 font-titulo text-lg text-white">{regra.titulo}</h3>
        <ul className="m-0 flex flex-col gap-1.5 pl-5 text-sm text-nevoa">
          {regra.itens.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div role="group" aria-label="Quais verbos" className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={!soMeus} onClick={() => setSoMeus(false)} className={classePilula(!soMeus)}>
          Todos ({VERBOS[lingua].length})
        </button>
        <button type="button" aria-pressed={soMeus} onClick={() => setSoMeus(true)} className={classePilula(soMeus)}>
          Do meu vocabulário ({quantosTenho})
        </button>
        <span className="text-sm text-cinza">Para praticar: Treinar → Verbos → Passado.</span>
      </div>

      {verbos.length === 0 && (
        <p className="m-0 rounded-xl bg-creme p-4 text-cinza">
          Nenhum destes verbos está em Minhas palavras ainda. Adicione pelo botão de cada cartão em "Todos".
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {verbos.map((v) => (
          <CartaoVerbo key={v.infinitivo} verbo={v} lingua={lingua} idioma={idioma} codigo={codigo} jaTenho={tenho(v)} />
        ))}
      </div>
    </section>
  )
}

type PropsCartao = { verbo: Verbo; lingua: LinguaCurso; idioma: Idioma; codigo: string; jaTenho: boolean }

function CartaoVerbo({ verbo, lingua, idioma, codigo, jaTenho }: PropsCartao) {
  const cliente = useQueryClient()
  // Adiciona o infinitivo ao vocabulário, com a frase de exemplo no passado.
  const adicionar = useMutation({
    mutationFn: () =>
      api.criarPalavra({ idioma_id: idioma.id, termo: verbo.infinitivo, traducao: verbo.traducao, nota: '', exemplo: verbo.exemplo.texto }),
    onSuccess: () =>
      Promise.all([cliente.invalidateQueries({ queryKey: ['palavras'] }), cliente.invalidateQueries({ queryKey: ['metas'] })]),
  })
  const coluna = (titulo: string, tempo: 'presente' | 'passado') => (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-bold text-cinza uppercase">{titulo}</span>
      <ul lang={codigo} className="m-0 list-none p-0 leading-relaxed">
        {formasDe(verbo, tempo).map((f, i) => (
          <li key={i} className={tempo === 'passado' ? 'font-semibold text-tinta' : 'text-cinza'}>
            {comPronome(lingua, i, f, pessoasDe(lingua, tempo)[i])}
          </li>
        ))}
      </ul>
    </div>
  )

  return (
    <article className={`flex flex-col gap-3 rounded-xl border bg-white p-4 ${jaTenho ? 'border-marinho/40' : 'border-borda'}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <h4 className="m-0 font-titulo text-lg">
            <span lang={codigo}>{verbo.infinitivo}</span> <span className="text-sm font-normal text-cinza">· {verbo.traducao}</span>
          </h4>
          <span className="text-xs text-cinza">{grupoDe(verbo, 'passado')}</span>
        </div>
        {jaTenho || adicionar.isSuccess ? (
          <span className="shrink-0 text-sm font-semibold text-marinho">✓ no vocabulário</span>
        ) : (
          <Botao tamanho="p" className="shrink-0" onClick={() => adicionar.mutate()} disabled={adicionar.isPending}>
            {adicionar.isPending ? '...' : '+ Adicionar'}
          </Botao>
        )}
      </header>
      {adicionar.error && <MensagemErro>{adicionar.error.message}</MensagemErro>}

      <div className="grid gap-3 sm:grid-cols-2">
        {coluna('Presente', 'presente')}
        {coluna('Passado', 'passado')}
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-creme p-3">
        <BotaoAudio texto={paraFalar(verbo.exemplo.texto)} lingua={codigo} />
        <span className="flex flex-col">
          <Exemplo frase={verbo.exemplo.texto} lingua={codigo} />
          <span className="text-sm text-cinza">{verbo.exemplo.traducao}</span>
        </span>
      </div>
    </article>
  )
}
