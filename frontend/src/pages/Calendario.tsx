import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, type Registro } from '../api'
import { DIAS_CURTOS, deISO, paraISO, segundaDaSemana, somarDias, tituloDoDia, tituloDoMes } from '../datas'
import { giroDoDia, sigla } from '../carimbos'
import Carimbo from '../components/Carimbo'
import Checklist from '../components/Checklist'
import { Carregando, Erro } from '../components/ui'

// Cores do mapa do ano, por quantidade de atividades no dia: 0, 1, 2, 3, 4 ou mais.
const NIVEIS = ['#efe8db', '#f6c9c2', '#ee9a8f', '#E66B5B', '#a9402f']

// Conta quantos registros (atividades) há em cada dia: { "2026-12-10": 3, ... }
function contarPorDia(registros: Registro[]): Map<string, number> {
  const contagem = new Map<string, number>()
  for (const r of registros) contagem.set(r.data, (contagem.get(r.data) ?? 0) + 1)
  return contagem
}

export default function Calendario() {
  const [agora] = useState(() => new Date())
  const hoje = paraISO(agora)

  // Mês mostrado (mes: janeiro = 0) e dia escolhido
  const [ano, setAno] = useState(agora.getFullYear())
  const [mes, setMes] = useState(agora.getMonth())
  const [escolhido, setEscolhido] = useState(hoje)
  const [idiomaEscolhido, setIdiomaEscolhido] = useState<number | null>(null)

  const primeiro = new Date(ano, mes, 1)
  const ultimo = new Date(ano, mes + 1, 0) // dia 0 do mês seguinte = último dia deste mês
  const inicioMes = paraISO(primeiro)
  const fimMes = paraISO(ultimo)

  // Mapa do ano: 53 semanas, de segunda a domingo, terminando na semana atual.
  const inicioAno = paraISO(somarDias(segundaDaSemana(agora), -52 * 7))

  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  const atividades = useQuery({ queryKey: ['atividades'], queryFn: api.atividades })
  const doMes = useQuery({ queryKey: ['registros', inicioMes, fimMes], queryFn: () => api.registros(inicioMes, fimMes),
    placeholderData: keepPreviousData, // mantém o mês anterior na tela enquanto o novo carrega
  })
  const doAno = useQuery({ queryKey: ['registros', inicioAno, hoje], queryFn: () => api.registros(inicioAno, hoje) })

  const falhou = [idiomas, atividades, doMes, doAno].find((c) => c.error)?.error
  if (falhou) return <Erro erro={falhou} />
  if (!idiomas.data || !atividades.data || !doMes.data || !doAno.data) return <Carregando />

  const ativos = idiomas.data.filter((i) => i.ativo)
  const porId = new Map(idiomas.data.map((i) => [i.id, i]))
  const idioma = ativos.find((i) => i.id === idiomaEscolhido) ?? ativos[0]

  const ehMesAtual = ano === agora.getFullYear() && mes === agora.getMonth()
  // Ao trocar de mês, escolhe hoje (mês atual) ou o último dia do mês (meses passados).
  const irPara = (deslocamento: number) => {
    const alvo = new Date(ano, mes + deslocamento, 1)
    setAno(alvo.getFullYear())
    setMes(alvo.getMonth())
    const atual = alvo.getFullYear() === agora.getFullYear() && alvo.getMonth() === agora.getMonth()
    setEscolhido(atual ? hoje : paraISO(new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0)))
  }

  // Células do mês: espaços vazios até o dia 1 cair no dia da semana certo, depois os dias.
  const vazios = (primeiro.getDay() + 6) % 7
  const dias = Array.from({ length: ultimo.getDate() }, (_, i) => paraISO(new Date(ano, mes, i + 1)))

  const contagemAno = contarPorDia(doAno.data)
  const quadrados = Array.from({ length: 53 * 7 }, (_, i) => paraISO(somarDias(deISO(inicioAno), i)))
  const diasEstudados = [...contagemAno.keys()].length

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="m-0 font-titulo text-[40px] leading-tight font-extrabold tracking-tight">{tituloDoMes(ano, mes)}</h1>
        <div className="flex gap-2">
          <button type="button" aria-label="Mês anterior" onClick={() => irPara(-1)} className="grid size-11 cursor-pointer place-items-center rounded-full border border-borda bg-white text-xl text-tinta">
            ‹
          </button>
          {!ehMesAtual && (
            <button type="button" onClick={() => irPara(agora.getMonth() - mes + 12 * (agora.getFullYear() - ano))} className="min-h-11 cursor-pointer rounded-full border border-borda bg-white px-4 font-semibold text-tinta">
              Hoje
            </button>
          )}
          <button type="button" aria-label="Mês seguinte" disabled={ehMesAtual} onClick={() => irPara(1)} className="grid size-11 cursor-pointer place-items-center rounded-full border border-borda bg-white text-xl text-tinta disabled:cursor-default disabled:text-[#b9b0a2]">
            ›
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        {/* ---------- Mês ---------- */}
        <section aria-label="Mês" className="min-w-0 flex-[999_1_560px] rounded-[18px] border border-borda bg-white p-4 sm:p-6">
          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[13px] text-cinza sm:gap-2">
            {DIAS_CURTOS.map((d) => <span key={d}>{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: vazios }, (_, i) => <span key={'v' + i} />)}
            {dias.map((dia) => {
              const futuro = dia > hoje
              const estudados = [...new Set(doMes.data.filter((r) => r.data === dia).map((r) => r.idioma_id))]
              const primeiroIdioma = porId.get(estudados[0])
              const selecionado = dia === escolhido
              return (
                <button
                  key={dia}
                  type="button"
                  disabled={futuro}
                  aria-pressed={selecionado}
                  aria-label={`${Number(dia.slice(8))}${primeiroIdioma ? ', estudado' : ''}${dia === hoje ? ', hoje' : ''}`}
                  onClick={() => setEscolhido(dia)}
                  className={`relative grid aspect-[1.15] cursor-pointer place-items-center rounded-xl p-0 disabled:cursor-default ${
                    dia === hoje
                      ? 'border-2 border-coral'
                      : selecionado
                        ? 'border-2 border-marinho'
                        : futuro
                          ? 'border border-dotted border-[#cfc6b6]'
                          : 'border border-dashed border-borda'
                  } ${selecionado ? 'bg-areia' : futuro ? 'bg-transparent' : 'bg-creme'}`}
                >
                  <span className={`absolute top-1 left-1.5 text-xs font-semibold sm:top-1.5 sm:left-2 sm:text-[13px] ${futuro ? 'text-[#b9b0a2]' : 'text-cinza'}`}>
                    {Number(dia.slice(8))}
                  </span>
                  {primeiroIdioma && (
                    <span className="mt-2 scale-75 sm:scale-100">
                      <Carimbo cor={primeiroIdioma.cor} texto={sigla(primeiroIdioma.nome)} giro={giroDoDia(dia)} tamanho={36} />
                    </span>
                  )}
                  {estudados.length > 1 && (
                    <span className="absolute right-1 bottom-1 rounded-full bg-marinho px-1.5 text-[10px] font-bold text-white">+{estudados.length - 1}</span>
                  )}
                </button>
              )
            })}
          </div>
          <p className="m-0 mt-3.5 text-sm text-cinza">Clique num dia para ver e corrigir o que foi estudado. A borda coral é hoje.</p>
        </section>

        {/* ---------- Dia escolhido ---------- */}
        <div className="min-w-0 flex-[1_1_320px]">
          <Checklist
            titulo={escolhido === hoje ? 'Checklist de hoje' : tituloDoDia(deISO(escolhido))}
            dia={escolhido}
            idioma={idioma}
            ativos={ativos}
            onTrocarIdioma={setIdiomaEscolhido}
            atividades={atividades.data}
            registros={doMes.data}
          />
        </div>
      </div>

      {/* ---------- Mapa do ano ---------- */}
      <section aria-label="Seu ano" className="flex flex-col gap-3.5 rounded-[18px] border border-borda bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="m-0 font-titulo text-[22px] font-bold">
            Seu ano: {diasEstudados} {diasEstudados === 1 ? 'dia estudado' : 'dias estudados'}
          </h2>
          <span className="text-sm text-cinza">cada quadrado é um dia; quanto mais escuro, mais atividades</span>
        </div>
        <div className="overflow-x-auto pb-1">
          <div
            role="img"
            aria-label={`Mapa das últimas 53 semanas: ${diasEstudados} dias com estudo`}
            className="grid w-max grid-flow-col grid-rows-[repeat(7,14px)] auto-cols-[14px] gap-1"
          >
            {quadrados.map((dia) => {
              const n = contagemAno.get(dia) ?? 0
              return (
                <span
                  key={dia}
                  title={dia > hoje ? undefined : `${dia.split('-').reverse().join('/')}: ${n} ${n === 1 ? 'atividade' : 'atividades'}`}
                  className="size-3.5 rounded-[3px]"
                  style={{ background: dia > hoje ? 'transparent' : NIVEIS[Math.min(n, 4)] }}
                />
              )
            })}
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[13px] text-cinza">
          <span>menos</span>
          {NIVEIS.map((cor) => <span key={cor} className="size-3.5 rounded-[3px]" style={{ background: cor }} />)}
          <span>mais</span>
        </div>
      </section>
    </>
  )
}
