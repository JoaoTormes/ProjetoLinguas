import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Curso, type Idioma, type Palavra } from '../api'
import { chave } from '../catalogos'
import { classeCampo } from '../estilos'
import BotaoAudio from './BotaoAudio'
import { BarraProgresso, Botao, Carregando, Erro, MensagemErro } from './ui'

// Catálogo de palavras de referência: a "biblioteca". Adicionar copia a palavra para o seu
// vocabulário (a "estante"), e só aí ela conta para a meta da semana.
// No banco, cada idioma tem a sua tabela (hsk, lista_frances); aqui na tela os dois viram o
// mesmo formato (ItemCatalogo), então um componente só desenha qualquer catálogo.

type ItemCatalogo = {
  termo: string // o que vai para o vocabulário (爱, le livre)
  apoio: string // linha de cima: pinyin no chinês, tema no francês
  traducao: string
  nota: string // vai para o campo "pronúncia ou nota" da palavra
  exibir?: string // como mostrar o termo, se for diferente (russo: com o acento tônico, хоте́ть)
}

type PropsComuns = { idioma: Idioma; minhas: Palavra[] }

// ---------- Os dois catálogos: cada um busca a sua rota e converte para ItemCatalogo ----------

export function CatalogoHsk(props: PropsComuns) {
  const consulta = useQuery({ queryKey: ['catalogo', 'hsk', 1], queryFn: () => api.hsk(1), staleTime: Infinity })
  const itens = consulta.data?.map((p) => ({ termo: p.hanzi, apoio: p.pinyin, traducao: p.traducao, nota: p.pinyin }))
  return (
    <Catalogo
      {...props}
      nome="HSK 1"
      lingua="zh-CN"
      itens={itens}
      erro={consulta.error}
      placeholder="Buscar hanzi, pinyin ou inglês"
      fonte="Lista: complete-hsk-vocabulary (MIT). Traduções: CC-CEDICT (CC BY-SA 4.0), algumas ajustadas à mão."
    />
  )
}

export function CatalogoFrances(props: PropsComuns) {
  const consulta = useQuery({ queryKey: ['catalogo', 'frances', 'A1'], queryFn: () => api.frances('A1'), staleTime: Infinity })
  const itens = consulta.data?.map((p) => ({ termo: p.termo, apoio: p.tema, traducao: p.traducao, nota: '' }))
  return (
    <Catalogo
      {...props}
      nome="francês A1"
      lingua="fr-FR"
      itens={itens}
      erro={consulta.error}
      placeholder="Buscar palavra, tradução ou tema"
      fonte="Lista do LINGUAS, não oficial (escrita para este projeto). Veja dados/frances/FONTE.md."
    />
  )
}

export function CatalogoRusso(props: PropsComuns) {
  const consulta = useQuery({ queryKey: ['catalogo', 'russo'], queryFn: api.russo, staleTime: Infinity })
  const itens = consulta.data?.map((p) => ({
    termo: p.palavra, // sem o acento: é como se escreve (e o que a busca e o "já tenho" comparam)
    exibir: p.acentuada,
    apoio: `nº ${p.posicao} · ${p.classe}`,
    traducao: p.traducao,
    nota: `${p.acentuada} · ${p.classe}`,
  }))
  return (
    <Catalogo
      {...props}
      nome="Top 1000"
      lingua="ru"
      itens={itens}
      erro={consulta.error}
      placeholder="Buscar em russo ou inglês"
      fonte="As 1000 mais usadas no russo falado (legendas de filmes). OpenRussian.org e FrequencyWords, CC BY-SA 4.0. Veja dados/russo/FONTE.md."
    />
  )
}

// Vocabulário por tema do Curso A1: os dados já vieram com o curso (não busca nada).
export function CatalogoCurso({ curso, ...props }: PropsComuns & { curso: Curso }) {
  const russo = curso.lingua === 'russo'
  const itens = curso.vocabulario.flatMap((t) =>
    t.palavras.map((p) => ({ termo: p.termo, exibir: p.exibir || undefined, apoio: t.tema, traducao: p.traducao, nota: p.nota })),
  )
  return (
    <Catalogo
      {...props}
      nome="curso A1"
      lingua={russo ? 'ru' : 'fr-FR'}
      itens={itens}
      erro={null}
      grupos={curso.vocabulario.map((t) => t.tema)}
      placeholder={russo ? 'Buscar em russo ou português' : 'Buscar em francês ou português'}
      fonte={`Vocabulário do plano de estudo (docs/planos/plano-${curso.lingua}-a1.md). ${
        russo ? 'A nota guarda a palavra com o acento tônico.' : 'A nota guarda o gênero, quando o artigo não mostra.'
      }`}
    />
  )
}

// ---------- A tela comum ----------

type Props = PropsComuns & {
  nome: string
  lingua: string // atributo lang: ajuda o navegador a escolher a fonte e a pronúncia certas
  itens: ItemCatalogo[] | undefined
  erro: Error | null
  placeholder: string
  fonte: string
  grupos?: string[] // temas para filtrar (o "apoio" de cada item); sem grupos, não há filtro
}

function Catalogo({ idioma, minhas, nome, lingua, itens, erro, placeholder, fonte, grupos }: Props) {
  const [soFaltam, setSoFaltam] = useState(false)
  const [grupo, setGrupo] = useState<string | null>(null)
  const [busca, setBusca] = useState('')

  if (erro) return <Erro erro={erro} />
  if (!itens) return <Carregando />

  const tenho = new Set(minhas.map((p) => chave(p.termo)))
  const aprendidas = itens.filter((p) => tenho.has(chave(p.termo))).length
  const total = itens.length
  const procura = busca.trim().toLowerCase()
  const lista = itens.filter(
    (p) =>
      (!soFaltam || !tenho.has(chave(p.termo))) &&
      (!grupo || p.apoio === grupo) &&
      (!procura || `${p.termo} ${p.apoio} ${p.traducao}`.toLowerCase().includes(procura)),
  )

  const pilula = (ativo: boolean) =>
    `inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold transition-colors ${
      ativo ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
    }`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="m-0">
          <b className="mr-1.5 font-titulo text-numero font-extrabold text-coral-escuro">
            {aprendidas} de {total}
          </b>
          <span className="text-cinza">palavras do {nome} no seu vocabulário</span>
        </p>
        <BarraProgresso pct={Math.round((aprendidas * 100) / total)} rotulo={`Progresso no ${nome}`} batida={aprendidas === total} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Quais palavras mostrar" className="flex gap-2">
          <button type="button" aria-pressed={!soFaltam} onClick={() => setSoFaltam(false)} className={pilula(!soFaltam)}>
            Todas
          </button>
          <button type="button" aria-pressed={soFaltam} onClick={() => setSoFaltam(true)} className={pilula(soFaltam)}>
            Faltam {total - aprendidas}
          </button>
        </div>
        <input
          type="search"
          aria-label={`Buscar no ${nome}`}
          placeholder={placeholder}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className={`${classeCampo} rounded-full sm:max-w-xs! sm:flex-1`}
        />
      </div>

      {grupos && (
        <div role="group" aria-label="Tema" className="flex flex-wrap gap-1.5">
          {[null, ...grupos].map((g) => (
            <button
              key={g ?? 'todos'}
              type="button"
              aria-pressed={grupo === g}
              onClick={() => setGrupo(g)}
              className={`${pilula(grupo === g)} min-h-8! px-3! text-xs! whitespace-nowrap`}
            >
              {g ?? 'Todos os temas'}
            </button>
          ))}
        </div>
      )}

      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        {lista.map((p) => (
          <ItemDoCatalogo key={p.termo} item={p} idioma={idioma} lingua={lingua} jaTenho={tenho.has(chave(p.termo))} />
        ))}
      </ul>
      {lista.length === 0 && (
        <p className="m-0 text-cinza">
          {soFaltam && !procura ? `Você já tem todas as palavras do ${nome}. Parabéns!` : `Nada encontrado para "${busca}".`}
        </p>
      )}
      <p className="m-0 text-xs text-cinza">{fonte}</p>
    </div>
  )
}

function ItemDoCatalogo({ item, idioma, lingua, jaTenho }: { item: ItemCatalogo; idioma: Idioma; lingua: string; jaTenho: boolean }) {
  const cliente = useQueryClient()
  const adicionar = useMutation({
    mutationFn: () => api.criarPalavra({ idioma_id: idioma.id, termo: item.termo, traducao: item.traducao, nota: item.nota }),
    onSuccess: () =>
      Promise.all([cliente.invalidateQueries({ queryKey: ['palavras'] }), cliente.invalidateQueries({ queryKey: ['metas'] })]),
  })

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${jaTenho ? 'border-areia bg-creme' : 'border-borda bg-white'}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        {/* hanzi pedem mais tamanho que letras latinas para os traços ficarem legíveis */}
        <b className={`font-titulo font-bold ${lingua.startsWith('zh') ? 'text-secao' : 'text-lg'}`} lang={lingua}>
          {item.exibir ?? item.termo}
        </b>
        <span className="truncate text-sm text-cinza" title={item.traducao}>
          <span className="font-semibold text-marinho">{item.apoio}</span> · {item.traducao}
        </span>
        {adicionar.error && <MensagemErro>{adicionar.error.message}</MensagemErro>}
      </span>
      <BotaoAudio texto={item.termo} lingua={lingua} />
      {jaTenho ? (
        <span className="flex items-center gap-1 text-sm font-semibold text-marinho">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M2.5 7.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          tenho
        </span>
      ) : (
        <Botao
          tamanho="p"
          onClick={() => adicionar.mutate()}
          disabled={adicionar.isPending}
          aria-label={`Adicionar ${item.termo} ao vocabulário`}
        >
          {adicionar.isPending ? '...' : 'Adicionar'}
        </Botao>
      )}
    </li>
  )
}
