import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Palavra } from '../api'

const campo = 'min-h-11 rounded-[10px] border border-borda bg-creme px-3 text-base text-tinta'
const botaoLeve = 'min-h-10 cursor-pointer rounded-[10px] border border-borda bg-white px-3 text-sm font-bold text-tinta hover:border-cinza'

// Uma palavra da lista. Clicando em "Editar", a linha vira um pequeno formulário.
export default function LinhaPalavra({ palavra, daSemana }: { palavra: Palavra; daSemana: boolean }) {
  const [editando, setEditando] = useState(false)
  const [termo, setTermo] = useState(palavra.termo)
  const [traducao, setTraducao] = useState(palavra.traducao)
  const [nota, setNota] = useState(palavra.nota)

  const cliente = useQueryClient()
  const recarregar = () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: ['palavras'] }),
      cliente.invalidateQueries({ queryKey: ['metas'] }),
    ])

  const salvar = useMutation({
    mutationFn: () => api.alterarPalavra(palavra.id, { termo: termo.trim(), traducao: traducao.trim(), nota: nota.trim() }),
    onSuccess: async () => {
      await recarregar()
      setEditando(false)
    },
  })
  const apagar = useMutation({ mutationFn: () => api.apagarPalavra(palavra.id), onSuccess: recarregar })

  const enviar = (e: FormEvent) => {
    e.preventDefault() // impede o navegador de recarregar a página ao enviar o formulário
    if (termo.trim()) salvar.mutate()
  }
  const cancelar = () => {
    setTermo(palavra.termo)
    setTraducao(palavra.traducao)
    setNota(palavra.nota)
    salvar.reset()
    setEditando(false)
  }
  const remover = () => {
    if (confirm(`Remover "${palavra.termo}" da lista?`)) apagar.mutate()
  }

  const [ano, mes, dia] = palavra.criada_em.split('-')

  if (editando) {
    return (
      <li className="border-b border-areia py-3">
        <form onSubmit={enviar} className="flex flex-wrap gap-2">
          <input aria-label="Palavra" className={`${campo} flex-[1_1_160px]`} value={termo} maxLength={80} required onChange={(e) => setTermo(e.target.value)} />
          <input aria-label="Tradução" className={`${campo} flex-[1_1_160px]`} value={traducao} maxLength={200} onChange={(e) => setTraducao(e.target.value)} />
          <input aria-label="Pronúncia ou nota" className={`${campo} flex-[1_1_140px]`} value={nota} maxLength={500} placeholder="Pronúncia ou nota" onChange={(e) => setNota(e.target.value)} />
          <button type="submit" disabled={salvar.isPending} className="min-h-11 cursor-pointer rounded-[10px] border-0 bg-marinho px-4 font-bold text-white disabled:cursor-wait">
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </button>
          <button type="button" onClick={cancelar} className={botaoLeve}>Cancelar</button>
        </form>
        {salvar.error && <p role="alert" className="m-0 mt-2 font-semibold text-coral-escuro">{salvar.error.message}</p>}
      </li>
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-areia px-1 py-3">
      <span className="flex flex-[1_1_220px] flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <b className="text-xl font-bold">{palavra.termo}</b>
        {palavra.nota && <span className="text-sm text-cinza">{palavra.nota}</span>}
        <span>{palavra.traducao}</span>
      </span>
      {daSemana && <span className="rounded-full bg-[#fff1ee] px-2.5 py-0.5 text-[13px] font-bold text-coral-escuro">nesta semana</span>}
      <span className="text-sm whitespace-nowrap text-cinza" title={palavra.criada_em}>{dia}/{mes}/{ano.slice(2)}</span>
      <span className="flex gap-1.5">
        <button type="button" onClick={() => setEditando(true)} className={botaoLeve} aria-label={`Editar ${palavra.termo}`}>Editar</button>
        <button type="button" onClick={remover} disabled={apagar.isPending} className={botaoLeve} aria-label={`Remover ${palavra.termo}`}>
          {apagar.isPending ? '...' : 'Remover'}
        </button>
      </span>
      {apagar.error && <p role="alert" className="m-0 w-full font-semibold text-coral-escuro">{apagar.error.message}</p>}
    </li>
  )
}
