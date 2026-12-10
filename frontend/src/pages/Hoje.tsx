import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'
import { DIAS_CURTOS, paraISO, segundaDaSemana, somarDias, tituloDoDia } from '../datas'
import Carimbo from '../components/Carimbo'
import Checklist from '../components/Checklist'
import { giroDoDia, sigla } from '../carimbos'
import Revisao from '../components/Revisao'
import { BarraProgresso, Cartao, Carregando, Erro } from '../components/ui'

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

  const consultas = [idiomas, atividades, registros, streak, metas]
  const falhou = consultas.find((c) => c.error)?.error
  if (falhou) return <Erro erro={falhou} />
  if (!idiomas.data || !atividades.data || !registros.data || !streak.data || !metas.data) return <Carregando />

  const ativos = idiomas.data.filter((i) => i.ativo)
  const idioma = ativos.find((i) => i.id === idiomaEscolhido) ?? ativos[0]
  const porId = new Map(idiomas.data.map((i) => [i.id, i]))

  // Para cada dia da semana, quais idiomas foram estudados (em ordem, sem repetir).
  const idiomasDoDia = (dia: string) => [
    ...new Set(registros.data.filter((r) => r.data === dia).map((r) => r.idioma_id)),
  ]

  return (
    <>
      <h1 className="m-0 font-titulo text-[40px] leading-tight font-extrabold tracking-tight">{tituloDoDia(agora)}</h1>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* ---------- Streak + carimbos da semana ---------- */}
        <section aria-label="Streak" className="flex flex-col gap-5 rounded-[18px] border border-borda bg-white p-6">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
            <span className="font-titulo text-[104px] leading-[0.85] font-extrabold text-coral">{streak.data.atual}</span>
            <div className="pb-1">
              <b className="block font-titulo text-2xl">{streak.data.atual === 1 ? 'dia seguido' : 'dias seguidos'}</b>
              <span className="text-cinza">
                Recorde {streak.data.recorde} · {streak.data.total} {streak.data.total === 1 ? 'dia' : 'dias'} no total
              </span>
            </div>
          </div>

          <ol className="m-0 grid list-none grid-cols-7 gap-2 p-0">
            {semana.map((dia, i) => {
              const estudados = idiomasDoDia(dia)
              const primeiro = porId.get(estudados[0])
              const futuro = dia > hoje
              return (
                <li key={dia} className="flex flex-col items-center gap-1">
                  <span className={`text-xs ${dia === hoje ? 'font-bold text-coral-escuro' : 'text-cinza'}`}>{DIAS_CURTOS[i]}</span>
                  <div
                    aria-label={`${DIAS_CURTOS[i]} ${dia.slice(8)}: ${primeiro ? 'estudado' : futuro ? 'ainda não chegou' : 'sem estudo'}`}
                    className={`relative grid aspect-square w-full place-items-center rounded-xl ${
                      dia === hoje ? 'border-2 border-coral' : futuro ? 'border border-dotted border-[#cfc6b6]' : 'border border-dashed border-borda bg-creme'
                    }`}
                  >
                    {primeiro && <Carimbo cor={primeiro.cor} texto={sigla(primeiro.nome)} giro={giroDoDia(dia)} tamanho={38} />}
                    {estudados.length > 1 && (
                      <span className="absolute -right-1 -bottom-1 rounded-full bg-marinho px-1.5 text-[11px] font-bold text-white">
                        +{estudados.length - 1}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-cinza">{dia.slice(8)}</span>
                </li>
              )
            })}
          </ol>

          <p className={`m-0 font-semibold ${streak.data.estudou_hoje ? 'text-marinho' : 'text-coral-escuro'}`}>
            {streak.data.estudou_hoje
              ? 'Hoje já está carimbado. Bom trabalho!'
              : 'Marque uma atividade no checklist para carimbar hoje.'}
          </p>
        </section>

        {/* ---------- Metas de palavras ---------- */}
        <Cartao titulo="Metas da semana">
          {ativos.length === 0 && <p className="m-0 text-cinza">Nenhum idioma ativo.</p>}
          {ativos.map((i) => {
            const meta = metas.data.idiomas.find((m) => m.idioma_id === i.id)
            if (!meta || meta.meta_semanal === 0) {
              return (
                <div key={i.id} className="flex flex-col gap-1">
                  <b className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: i.cor }} />{i.nome}</b>
                  <span className="text-cinza">
                    Sem meta de palavras. <Link to="/vocabulario" className="font-bold text-marinho">Definir no Vocabulário</Link>
                  </span>
                </div>
              )
            }
            const batida = meta.feitas >= meta.meta_semanal
            return (
              <div key={i.id} className="flex flex-col gap-2">
                <div className="flex justify-between gap-3">
                  <b className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: i.cor }} />{i.nome}</b>
                  <span className="text-cinza">{meta.feitas} de {meta.meta_semanal} palavras{batida ? ' · meta batida' : ''}</span>
                </div>
                <BarraProgresso pct={meta.progresso} rotulo={`Meta de ${i.nome}`} batida={batida} />
              </div>
            )
          })}
        </Cartao>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* ---------- Checklist (componente compartilhado com o Calendário) ---------- */}
        <Checklist
          titulo="Checklist de hoje"
          dia={hoje}
          idioma={idioma}
          ativos={ativos}
          onTrocarIdioma={setIdiomaEscolhido}
          atividades={atividades.data}
          registros={registros.data}
        />

        {/* key: ao trocar de idioma, o cartão recomeça do zero */}
        {idioma && <Revisao key={idioma.id} idioma={idioma} />}
      </div>
    </>
  )
}
