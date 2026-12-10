import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma } from '../api'
import { paraISO } from '../datas'
import { Cartao, Carregando, Erro } from '../components/ui'

const campo = 'min-h-11 rounded-[10px] border border-borda bg-creme px-3 text-base text-tinta'
const corCampo = 'h-11 w-14 cursor-pointer rounded-[10px] border border-borda bg-white p-1'
const botaoLeve = 'min-h-10 cursor-pointer rounded-[10px] border border-borda bg-white px-3 text-sm font-bold text-tinta hover:border-cinza disabled:cursor-wait'
const botaoForte = 'min-h-11 cursor-pointer rounded-[10px] border-0 bg-marinho px-4 font-bold text-white disabled:cursor-wait'

export default function Ajustes() {
  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  if (idiomas.error) return <Erro erro={idiomas.error} />
  if (!idiomas.data) return <Carregando />

  return (
    <>
      <h1 className="m-0 font-titulo text-[40px] leading-tight font-extrabold tracking-tight">Ajustes</h1>
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_520px]">
          <CartaoIdiomas idiomas={idiomas.data} />
        </div>
        <div className="min-w-0 flex-[1_1_320px]">
          <CartaoBackup />
        </div>
      </div>
    </>
  )
}

// ---------- Idiomas ----------

function CartaoIdiomas({ idiomas }: { idiomas: Idioma[] }) {
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState('#2f6fd6')
  const cliente = useQueryClient()
  const criar = useMutation({
    mutationFn: () => api.criarIdioma({ nome: nome.trim(), cor }),
    onSuccess: async () => {
      await cliente.invalidateQueries({ queryKey: ['idiomas'] })
      await cliente.invalidateQueries({ queryKey: ['metas'] })
      setNome('')
    },
  })
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (nome.trim()) criar.mutate()
  }

  return (
    <Cartao titulo="Idiomas">
      <form onSubmit={enviar} className="flex flex-wrap items-center gap-2.5">
        <input aria-label="Nome do idioma" className={`${campo} flex-[1_1_200px]`} placeholder="Ex.: Inglês" value={nome} maxLength={30} required onChange={(e) => setNome(e.target.value)} />
        <input aria-label="Cor do idioma" type="color" className={corCampo} value={cor} onChange={(e) => setCor(e.target.value)} />
        <button type="submit" disabled={criar.isPending} className={botaoForte}>{criar.isPending ? 'Adicionando...' : 'Adicionar'}</button>
      </form>
      {criar.error && <p role="alert" className="m-0 font-semibold text-coral-escuro">{criar.error.message}</p>}

      <ul className="m-0 list-none p-0">
        {idiomas.map((i) => <LinhaIdioma key={i.id} idioma={i} />)}
      </ul>
      {idiomas.length === 0 && <p className="m-0 text-cinza">Nenhum idioma ainda. Comece pelo formulário acima.</p>}
      <p className="m-0 text-sm text-cinza">Arquivar esconde o idioma do checklist e do vocabulário, mas mantém todo o histórico.</p>
    </Cartao>
  )
}

function LinhaIdioma({ idioma }: { idioma: Idioma }) {
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState(idioma.nome)
  const [cor, setCor] = useState(idioma.cor)
  const cliente = useQueryClient()
  // Nome, cor e "ativo" aparecem em todas as telas: recarrega o que depende de idiomas.
  const recarregar = () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: ['idiomas'] }),
      cliente.invalidateQueries({ queryKey: ['metas'] }),
    ])

  const salvar = useMutation({
    mutationFn: () => api.alterarIdioma(idioma.id, { nome: nome.trim(), cor }),
    onSuccess: async () => {
      await recarregar()
      setEditando(false)
    },
  })
  const alternarAtivo = useMutation({
    mutationFn: () => api.alterarIdioma(idioma.id, { ativo: !idioma.ativo }),
    onSuccess: recarregar,
  })

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (nome.trim()) salvar.mutate()
  }
  const cancelar = () => {
    setNome(idioma.nome)
    setCor(idioma.cor)
    salvar.reset()
    setEditando(false)
  }

  if (editando) {
    return (
      <li className="border-b border-areia py-3">
        <form onSubmit={enviar} className="flex flex-wrap items-center gap-2">
          <input aria-label="Nome do idioma" className={`${campo} flex-[1_1_180px]`} value={nome} maxLength={30} required onChange={(e) => setNome(e.target.value)} />
          <input aria-label="Cor do idioma" type="color" className={corCampo} value={cor} onChange={(e) => setCor(e.target.value)} />
          <button type="submit" disabled={salvar.isPending} className={botaoForte}>{salvar.isPending ? 'Salvando...' : 'Salvar'}</button>
          <button type="button" onClick={cancelar} className={botaoLeve}>Cancelar</button>
        </form>
        {salvar.error && <p role="alert" className="m-0 mt-2 font-semibold text-coral-escuro">{salvar.error.message}</p>}
      </li>
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-areia px-1 py-3">
      <span className="size-4 shrink-0 rounded-full" style={{ background: idioma.cor }} />
      <b className={`flex-1 text-lg ${idioma.ativo ? '' : 'text-cinza'}`}>{idioma.nome}</b>
      {!idioma.ativo && <span className="rounded-full bg-areia px-2.5 py-0.5 text-[13px] font-bold text-cinza">arquivado</span>}
      <span className="flex gap-1.5">
        <button type="button" onClick={() => setEditando(true)} className={botaoLeve} aria-label={`Editar ${idioma.nome}`}>Editar</button>
        <button type="button" onClick={() => alternarAtivo.mutate()} disabled={alternarAtivo.isPending} className={botaoLeve}>
          {idioma.ativo ? 'Arquivar' : 'Reativar'}
        </button>
      </span>
      {alternarAtivo.error && <p role="alert" className="m-0 w-full font-semibold text-coral-escuro">{alternarAtivo.error.message}</p>}
    </li>
  )
}

// ---------- Backup ----------

function CartaoBackup() {
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null)
  const cliente = useQueryClient()

  const exportar = useMutation({
    mutationFn: api.exportar,
    onSuccess: (dados) => {
      // Cria um arquivo na memória do navegador e simula um clique num link de download.
      const arquivo = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(arquivo)
      link.download = `linguas-backup-${paraISO(new Date())}.json`
      link.click()
      URL.revokeObjectURL(link.href)
      setMensagem({ texto: `Backup exportado: ${dados.registros.length} registros e ${dados.palavras.length} palavras.`, erro: false })
    },
    onError: (e) => setMensagem({ texto: `Não consegui exportar: ${e.message}`, erro: true }),
  })

  const importar = useMutation({
    mutationFn: api.importar,
    onSuccess: async (r) => {
      await cliente.invalidateQueries() // sem chave: TODAS as consultas ficam desatualizadas
      setMensagem({
        texto: `Backup importado: ${r.registros} registros e ${r.palavras} palavras${r.ignorados ? `, ${r.ignorados} itens ignorados` : ''}.`,
        erro: false,
      })
    },
    onError: (e) => setMensagem({ texto: `Não consegui importar: ${e.message}`, erro: true }),
  })

  const escolherArquivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    let dados: { registros?: unknown }
    try {
      dados = JSON.parse(await arquivo.text())
    } catch {
      setMensagem({ texto: 'Esse arquivo não é um JSON válido.', erro: true })
      return
    }
    const qtd = Array.isArray(dados.registros) ? dados.registros.length : 0
    if (confirm(`Substituir TODOS os dados atuais por este backup (${qtd} registros)? Isso não pode ser desfeito.`)) {
      importar.mutate(dados)
    }
  }

  return (
    <Cartao titulo="Backup">
      <p className="m-0 text-cinza">
        Exporte um arquivo JSON com idiomas, registros e palavras. Importar <b className="text-tinta">substitui tudo</b> pelo conteúdo do arquivo.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={() => exportar.mutate()} disabled={exportar.isPending} className={botaoForte}>
          {exportar.isPending ? 'Exportando...' : 'Exportar backup'}
        </button>
        {/* O input de arquivo fica escondido dentro do label, que tem cara de botão */}
        <label className={`flex items-center ${botaoLeve} min-h-11 px-4 ${importar.isPending ? 'pointer-events-none opacity-60' : ''}`}>
          {importar.isPending ? 'Importando...' : 'Importar backup'}
          <input type="file" accept="application/json,.json" className="sr-only" onChange={escolherArquivo} />
        </label>
      </div>
      {mensagem && (
        <p role="status" className={`m-0 font-semibold ${mensagem.erro ? 'text-coral-escuro' : 'text-marinho'}`}>{mensagem.texto}</p>
      )}
      <p className="m-0 text-sm text-cinza">O backup automático do banco continua sendo o scripts/backup.ps1.</p>
    </Cartao>
  )
}
