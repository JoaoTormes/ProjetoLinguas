import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Palavra } from '../api'
import BotaoAudio from './BotaoAudio'
import { Botao, MensagemErro } from './ui'
import { classeCampo } from '../estilos'


// Uma palavra da lista. Clicando em "Editar", a linha vira um pequeno formulário.
// lingua: código da voz (zh-CN, fr-FR); sem ele, a linha fica sem o botão de áudio.
export default function LinhaPalavra({ palavra, daSemana, lingua }: { palavra: Palavra; daSemana: boolean; lingua?: string | null }) {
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
        <form onSubmit={enviar} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_auto_auto]">
          <input aria-label="Palavra" className={classeCampo} value={termo} maxLength={80} required onChange={(e) => setTermo(e.target.value)} />
          <input aria-label="Tradução" className={classeCampo} value={traducao} maxLength={200} onChange={(e) => setTraducao(e.target.value)} />
          <input aria-label="Pronúncia ou nota" className={classeCampo} value={nota} maxLength={500} placeholder="Pronúncia ou nota" onChange={(e) => setNota(e.target.value)} />
          <Botao type="submit" variante="primario" disabled={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </Botao>
          <Botao onClick={cancelar}>Cancelar</Botao>
        </form>
        {salvar.error && <div className="mt-2"><MensagemErro>{salvar.error.message}</MensagemErro></div>}
      </li>
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-areia px-1 py-3">
      {lingua && <BotaoAudio texto={palavra.termo} lingua={lingua} />}
      <span className="flex flex-[1_1_220px] flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline gap-x-2.5">
          <b className="text-secao font-bold">{palavra.termo}</b>
          {palavra.nota && <span className="text-sm text-cinza">{palavra.nota}</span>}
        </span>
        {palavra.traducao && <span className="text-tinta">{palavra.traducao}</span>}
      </span>
      {daSemana && <span className="rounded-full bg-[#fff1ee] px-2.5 py-0.5 text-xs font-bold text-coral-escuro">nesta semana</span>}
      <span className="text-sm whitespace-nowrap text-cinza" title={palavra.criada_em}>{dia}/{mes}/{ano.slice(2)}</span>
      <span className="flex gap-1">
        <Botao tamanho="p" variante="fantasma" onClick={() => setEditando(true)} aria-label={`Editar ${palavra.termo}`}>Editar</Botao>
        <Botao tamanho="p" variante="fantasma" onClick={remover} disabled={apagar.isPending} aria-label={`Remover ${palavra.termo}`}>
          {apagar.isPending ? 'Removendo...' : 'Remover'}
        </Botao>
      </span>
      {apagar.error && <div className="w-full"><MensagemErro>{apagar.error.message}</MensagemErro></div>}
    </li>
  )
}
