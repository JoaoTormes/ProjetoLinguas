import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Atividade, type Idioma, type Registro } from '../api'
import { Cartao, MensagemErro, SeletorIdioma } from './ui'

type Props = {
  titulo: string
  dia: string // data ISO do checklist ("2026-12-10")
  idioma: Idioma | undefined // idioma escolhido
  ativos: Idioma[] // idiomas que aparecem como abas
  onTrocarIdioma: (id: number) => void
  atividades: Atividade[]
  registros: Registro[] // pode vir com outros dias: o filtro é feito aqui
  onPrimeiraDoDia?: () => void // chamado quando o dia, que estava vazio, ganha a primeira atividade
}

// Checklist de um dia: um botão por atividade; clicar marca (POST) ou desmarca (DELETE).
// Usado na tela Hoje (dia = hoje) e no Calendário (dia escolhido).
export default function Checklist({ titulo, dia, idioma, ativos, onTrocarIdioma, atividades, registros, onPrimeiraDoDia }: Props) {
  const cliente = useQueryClient()
  const alternar = useMutation({
    mutationFn: async ({ idioma, atividadeId, existente }: { idioma: Idioma; atividadeId: number; existente?: Registro }) => {
      if (existente) await api.apagarRegistro(existente.id)
      else await api.criarRegistro({ data: dia, idioma_id: idioma.id, atividade_id: atividadeId })
    },
    // Recarrega tudo que depende dos registros: listas de qualquer período e o streak.
    onSuccess: async (_, { existente }) => {
      const diaEstavaVazio = !registros.some((r) => r.data === dia)
      await Promise.all([
        cliente.invalidateQueries({ queryKey: ['registros'] }),
        cliente.invalidateQueries({ queryKey: ['streak'] }),
      ])
      if (!existente && diaEstavaVazio) onPrimeiraDoDia?.()
    },
  })

  if (!idioma) {
    return (
      <Cartao titulo={titulo}>
        <p className="m-0 text-cinza">Cadastre ou ative um idioma para começar.</p>
      </Cartao>
    )
  }

  const feitos = registros.filter((r) => r.data === dia && r.idioma_id === idioma.id)
  // Outros idiomas estudados no mesmo dia (para mostrar um aviso nas abas).
  const comRegistro = new Set(registros.filter((r) => r.data === dia).map((r) => r.idioma_id))

  return (
    <Cartao titulo={titulo}>
      {ativos.length > 1 && (
        <SeletorIdioma idiomas={ativos} atual={idioma.id} onTrocar={onTrocarIdioma} marcados={comRegistro} />
      )}

      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {atividades.map((a) => {
          const existente = feitos.find((r) => r.atividade_id === a.id)
          const salvando = alternar.isPending && alternar.variables?.atividadeId === a.id
          return (
            <li key={a.id}>
              <button
                type="button"
                aria-pressed={!!existente}
                disabled={alternar.isPending}
                onClick={() => alternar.mutate({ idioma, atividadeId: a.id, existente })}
                className={`flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-left text-base transition-colors disabled:cursor-wait ${
                  existente ? 'border-coral bg-[#fff4f2]' : 'border-borda bg-white hover:border-cinza'
                }`}
              >
                <span className={`grid size-6 shrink-0 place-items-center rounded-md ${existente ? 'bg-coral' : 'border-2 border-[#b9b0a2]'}`}>
                  {existente && (
                    <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
                      <path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className="flex-1">{a.nome}</span>
                {salvando && <span className="text-sm text-cinza">salvando...</span>}
              </button>
            </li>
          )
        })}
      </ul>

      <p className="m-0 text-sm text-cinza">
        {feitos.length} de {atividades.length} feitas em {idioma.nome}
      </p>
      {alternar.error && <MensagemErro>Não salvou: {alternar.error.message}</MensagemErro>}
    </Cartao>
  )
}
