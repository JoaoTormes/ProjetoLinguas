import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Idioma } from '../api'
import { paraISO } from '../datas'
import { formaCarimbo, textoCarimbo } from '../carimbos'
import Carimbo from '../components/Carimbo'
import { Botao, Cartao, Carregando, Erro, MensagemErro, TituloPagina } from '../components/ui'
import { classeBotao, classeCampo } from '../estilos'

const corCampo = 'h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-borda bg-white p-1'
// Rótulo visível acima de cada campo (o nome do campo fica escrito, não só no placeholder)
const rotulo = "flex flex-col gap-1.5 text-sm font-semibold text-cinza"

export default function Ajustes() {
  const idiomas = useQuery({ queryKey: ['idiomas'], queryFn: api.idiomas })
  if (idiomas.error) return <Erro erro={idiomas.error} />
  if (!idiomas.data) return <Carregando />

  return (
    <>
      <TituloPagina>Ajustes</TituloPagina>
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
  const [simbolo, setSimbolo] = useState('')
  const cliente = useQueryClient()
  const criar = useMutation({
    mutationFn: () => api.criarIdioma({ nome: nome.trim(), cor, simbolo: simbolo.trim() }),
    onSuccess: async () => {
      await cliente.invalidateQueries({ queryKey: ['idiomas'] })
      await cliente.invalidateQueries({ queryKey: ['metas'] })
      setNome('')
      setSimbolo('')
    },
  })
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (nome.trim()) criar.mutate()
  }

  return (
    <Cartao titulo="Idiomas">
      <form onSubmit={enviar} className="flex flex-wrap items-end gap-2.5">
        <label className={`${rotulo} flex-[1_1_200px]`}>
          Novo idioma
          <input className={classeCampo} placeholder="Ex.: Inglês" value={nome} maxLength={30} required onChange={(e) => setNome(e.target.value)} />
        </label>
        <CampoSimbolo valor={simbolo} onMudar={setSimbolo} nome={nome} cor={cor} />
        <label className={rotulo}>
          Cor
          <input type="color" className={corCampo} value={cor} onChange={(e) => setCor(e.target.value)} />
        </label>
        <Botao type="submit" variante="primario" disabled={criar.isPending}>{criar.isPending ? 'Adicionando...' : 'Adicionar'}</Botao>
      </form>
      {criar.error && <MensagemErro>{criar.error.message}</MensagemErro>}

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
  const [simbolo, setSimbolo] = useState(idioma.simbolo)
  const cliente = useQueryClient()
  // Nome, cor e "ativo" aparecem em todas as telas: recarrega o que depende de idiomas.
  const recarregar = () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: ['idiomas'] }),
      cliente.invalidateQueries({ queryKey: ['metas'] }),
    ])

  const salvar = useMutation({
    mutationFn: () => api.alterarIdioma(idioma.id, { nome: nome.trim(), cor, simbolo: simbolo.trim() }),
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
    setSimbolo(idioma.simbolo)
    salvar.reset()
    setEditando(false)
  }

  if (editando) {
    return (
      <li className="border-b border-areia py-3">
        <form onSubmit={enviar} className="flex flex-wrap items-end gap-2">
          <label className={`${rotulo} flex-[1_1_180px]`}>
            Nome
            <input className={classeCampo} value={nome} maxLength={30} required onChange={(e) => setNome(e.target.value)} />
          </label>
          <CampoSimbolo valor={simbolo} onMudar={setSimbolo} nome={nome} cor={cor} />
          <label className={rotulo}>
            Cor
            <input type="color" className={corCampo} value={cor} onChange={(e) => setCor(e.target.value)} />
          </label>
          <Botao type="submit" variante="primario" disabled={salvar.isPending}>{salvar.isPending ? 'Salvando...' : 'Salvar'}</Botao>
          <Botao onClick={cancelar}>Cancelar</Botao>
        </form>
        {salvar.error && <MensagemErro>{salvar.error.message}</MensagemErro>}
      </li>
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-areia px-1 py-3">
      <Carimbo cor={idioma.cor} texto={textoCarimbo(idioma)} forma={formaCarimbo(idioma.id)} tamanho={40} giro={-6} />
      <b className={`flex-1 text-base ${idioma.ativo ? '' : 'text-cinza'}`}>{idioma.nome}</b>
      {!idioma.ativo && <span className="rounded-full bg-areia px-2.5 py-0.5 text-xs font-bold text-cinza">arquivado</span>}
      <span className="flex gap-1.5">
        <Botao tamanho="p" variante="fantasma" onClick={() => setEditando(true)} aria-label={`Editar ${idioma.nome}`}>Editar</Botao>
        <Botao tamanho="p" variante="fantasma" onClick={() => alternarAtivo.mutate()} disabled={alternarAtivo.isPending}>
          {idioma.ativo ? 'Arquivar' : 'Reativar'}
        </Botao>
      </span>
      {alternarAtivo.error && <MensagemErro>{alternarAtivo.error.message}</MensagemErro>}
    </li>
  )
}

// Campo do símbolo do carimbo, com a prévia ao lado enquanto você digita.
function CampoSimbolo({ valor, onMudar, nome, cor }: { valor: string; onMudar: (v: string) => void; nome: string; cor: string }) {
  return (
    <label className={`${rotulo} flex-none`}>
      Símbolo do carimbo
      <span className="flex items-center gap-2">
        <input
          title="Até 3 caracteres (ex.: 中, FR). Vazio = iniciais do nome."
          className={`${classeCampo} w-20! text-center`}
          placeholder="中"
          value={valor}
          onChange={(e) => onMudar([...e.target.value].slice(0, 3).join(''))}
        />
        <span title="Prévia do carimbo">
          <Carimbo cor={cor} texto={textoCarimbo({ nome: nome || '?', simbolo: valor })} tamanho={40} giro={-6} />
        </span>
      </span>
    </label>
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
        <Botao variante="primario" onClick={() => exportar.mutate()} disabled={exportar.isPending}>
          {exportar.isPending ? 'Exportando...' : 'Exportar backup'}
        </Botao>
        {/* O input de arquivo fica escondido dentro do label, que tem cara de botão */}
        <label className={`${classeBotao('secundario')} has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-coral ${importar.isPending ? 'pointer-events-none opacity-60' : ''}`}>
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
