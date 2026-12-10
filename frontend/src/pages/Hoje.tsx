import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma, type Streak } from '../api'
import { DIAS_CURTOS, paraISO, segundaDaSemana, somarDias, tituloDoDia } from '../datas'
import { dataCarimbo, formaCarimbo, giroDoDia, textoCarimbo } from '../carimbos'
import Carimbo from '../components/Carimbo'
import Checklist from '../components/Checklist'
import Revisao from '../components/Revisao'
import { BarraProgresso, Cartao, Carregando, Erro, TituloPagina } from '../components/ui'

// Fundo de "papel de passaporte": arcos finíssimos, como as linhas de segurança de um documento.
const PADRAO_PAPEL =
  'repeating-radial-gradient(circle at 100% 0, transparent 0 13px, rgba(38,59,91,0.05) 13px 14px)'

export default function Hoje() {
  // Lê a data uma vez, quando a tela abre (se virar meia-noite, basta recarregar a página).
  const [agora] = useState(() => new Date())
  const hoje = paraISO(agora)
  const segunda = segundaDaSemana(agora)
  const semana = Array.from({ length: 7 }, (_, i) => paraISO(somarDias(segunda, i)))

  // Cada useQuery busca uma coisa da API e guarda em cache com a "chave" (queryKey).
  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  const atividades = useQuery({ queryKey: ['atividades'], queryFn: api.atividades })
  const registros = useQuery({ queryKey: ['registros', semana[0], semana[6]], queryFn: () => api.registros(semana[0], semana[6]) })
  const streak = useQuery({ queryKey: ['streak'], queryFn: api.streak })
  const metas = useQuery({ queryKey: ['metas'], queryFn: api.metas })

  const [idiomaEscolhido, setIdiomaEscolhido] = useState<number | null>(null)
  const [acabouDeCarimbar, setAcabouDeCarimbar] = useState(false) // dispara a animação do carimbo de hoje

  const consultas = [idiomas, atividades, registros, streak, metas]
  const falhou = consultas.find((c) => c.error)?.error
  if (falhou) return <Erro erro={falhou} />
  if (!idiomas.data || !atividades.data || !registros.data || !streak.data || !metas.data) return <Carregando />

  const ativos = idiomas.data.filter((i) => i.ativo)
  const idioma = ativos.find((i) => i.id === idiomaEscolhido) ?? ativos[0]
  const porId = new Map(idiomas.data.map((i) => [i.id, i]))

  // Para cada dia da semana, os idiomas estudados (em ordem, sem repetir).
  const idiomasDoDia = (dia: string): Idioma[] =>
    [...new Set(registros.data.filter((r) => r.data === dia).map((r) => r.idioma_id))]
      .map((id) => porId.get(id))
      .filter((i): i is Idioma => i !== undefined)

  return (
    <>
      <TituloPagina>{tituloDoDia(agora)}</TituloPagina>

      {/* ---------- A página do passaporte: o visto (streak) e os carimbos da semana ---------- */}
      <section
        aria-label="Passaporte da semana"
        className="grid overflow-hidden rounded-2xl border border-papel-borda bg-papel md:grid-cols-[minmax(230px,290px)_1fr]"
        style={{ backgroundImage: PADRAO_PAPEL }}
      >
        <Visto streak={streak.data} />

        <div className="flex flex-col gap-4 p-5 md:p-7">
          <h2 className="m-0 text-base font-semibold text-cinza">
            Semana de {Number(semana[0].slice(8))} a {Number(semana[6].slice(8))}
          </h2>
          <ol className="m-0 grid list-none grid-cols-7 gap-1 p-0 sm:gap-3">
            {semana.map((dia, i) => {
              const estudados = idiomasDoDia(dia)
              const primeiro = estudados[0]
              const futuro = dia > hoje
              const ehHoje = dia === hoje
              return (
                <li key={dia} className="flex flex-col items-center gap-2">
                  <span className={`text-xs sm:text-sm ${ehHoje ? 'font-bold text-coral-escuro' : futuro ? 'text-[#8a8373]' : 'text-cinza'}`}>
                    {DIAS_CURTOS[i]} <span className="hidden sm:inline">{dia.slice(8)}</span>
                  </span>
                  <div
                    className="relative grid aspect-square w-full max-w-28 place-items-center"
                    aria-label={`${DIAS_CURTOS[i]} ${Number(dia.slice(8))}: ${
                      estudados.length
                        ? 'estudado em ' + estudados.map((e) => e.nome).join(' e ')
                        : futuro ? 'ainda não chegou' : ehHoje ? 'ainda sem carimbo' : 'sem estudo'
                    }`}
                  >
                    {primeiro ? (
                      <Carimbo
                        cor={primeiro.cor}
                        texto={textoCarimbo(primeiro)}
                        forma={formaCarimbo(primeiro.id)}
                        giro={giroDoDia(dia)}
                        data={dataCarimbo(dia)}
                        tamanho="100%"
                        animar={ehHoje && acabouDeCarimbar}
                      />
                    ) : ehHoje ? (
                      <span className="grid size-[88%] place-items-center rounded-full border-2 border-dashed border-coral text-xs font-semibold text-coral-escuro">
                        <span className="hidden sm:inline">hoje</span>
                      </span>
                    ) : !futuro ? (
                      <span className="size-[22%] rounded-full bg-[#d9cfbc]" />
                    ) : null}
                    {estudados.length > 1 && (
                      <span className="absolute -right-0.5 -bottom-0.5 rounded-full bg-marinho px-1.5 text-xs font-bold text-white">
                        +{estudados.length - 1}
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* ---------- Checklist à esquerda; meta e revisão empilhadas à direita ---------- */}
      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Checklist
          titulo="Checklist de hoje"
          dia={hoje}
          idioma={idioma}
          ativos={ativos}
          onTrocarIdioma={setIdiomaEscolhido}
          atividades={atividades.data}
          registros={registros.data}
          onPrimeiraDoDia={() => setAcabouDeCarimbar(true)}
        />

        <div className="flex flex-col gap-6">
          <Cartao titulo="Palavras novas da semana">
            {ativos.length === 0 && <p className="m-0 text-cinza">Nenhum idioma ativo.</p>}
            {ativos.map((i) => {
              const meta = metas.data.idiomas.find((m) => m.idioma_id === i.id)
              const temMeta = !!meta && meta.meta_semanal > 0
              const batida = temMeta && meta.feitas >= meta.meta_semanal
              return (
                <div key={i.id} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <b className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ background: i.cor }} />
                      {i.nome}
                    </b>
                    {temMeta ? (
                      <span className="text-sm whitespace-nowrap text-cinza">
                        <b className="text-tinta">{meta.feitas}</b> de {meta.meta_semanal}
                        {batida ? ' · meta batida' : ''}
                      </span>
                    ) : (
                      <Link to="/vocabulario" className="text-sm font-semibold text-marinho">Definir meta</Link>
                    )}
                  </div>
                  {temMeta && <BarraProgresso pct={meta.progresso} rotulo={`Meta de ${i.nome}`} batida={batida} />}
                </div>
              )
            })}
          </Cartao>

          {/* key: ao trocar de idioma, o cartão recomeça do zero */}
          {idioma && <Revisao key={idioma.id} idioma={idioma} />}
        </div>
      </div>
    </>
  )
}

// O "visto": a parte do passaporte com o streak, separada da semana por uma linha picotada.
function Visto({ streak }: { streak: Streak }) {
  return (
    <div className="flex flex-col justify-center gap-3 border-b-2 border-dashed border-papel-borda p-5 md:border-r-2 md:border-b-0 md:p-7">
      <div className="flex items-end gap-3">
        <span className="font-titulo text-display font-extrabold text-coral-escuro">{streak.atual}</span>
        <b className="pb-1 font-titulo text-secao leading-tight">
          {streak.atual === 1 ? 'dia' : 'dias'}
          <br />
          {streak.atual === 1 ? 'seguido' : 'seguidos'}
        </b>
      </div>
      <p className="m-0 text-sm text-cinza">
        Recorde <b className="text-tinta">{streak.recorde}</b> · {streak.total} {streak.total === 1 ? 'dia' : 'dias'} no total
      </p>
      <p className={`m-0 text-sm font-semibold ${streak.estudou_hoje ? 'text-marinho' : 'text-coral-escuro'}`}>
        {streak.estudou_hoje ? 'Hoje já está carimbado.' : 'Marque uma atividade para carimbar hoje.'}
      </p>
    </div>
  )
}
