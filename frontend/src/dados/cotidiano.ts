// Documentos do dia a dia para a aba Leitura → "Dia a dia": cardápio, mensagens, horário de trem...
// Escritos para o projeto (não oficiais). Cada documento é uma lista de PARTES (parágrafo, lista, tabela,
// mensagem); o TIPO decide o visual (o cardápio parece cardápio, as mensagens parecem um celular).
// Os textos ficam em cotidiano-frances.ts e cotidiano-russo.ts; este arquivo só define o formato.

import type { Glosa } from './leituras'
import { COTIDIANO_FRANCES } from './cotidiano-frances'
import { COTIDIANO_RUSSO } from './cotidiano-russo'

export type TipoDocumento =
  'cardapio' | 'mensagens' | 'horario' | 'anuncio' | 'postal' | 'ficha' | 'folheto' | 'tempo' | 'funcionamento' | 'placa'

export type Parte =
  | { k: 'texto'; texto: string } // parágrafo
  | { k: 'secao'; texto: string } // subtítulo (ex.: "Boissons chaudes")
  | { k: 'itens'; itens: [string, string][] } // rótulo ........ valor (preço, horário, campo de ficha)
  | { k: 'tabela'; colunas: string[]; linhas: string[][] }
  | { k: 'msg'; de: 'eu' | 'outro'; texto: string; hora: string } // balão de conversa

// certa: o índice da opção correta. explicacao: aparece depois de responder (em português).
export type Pergunta = { pergunta: string; opcoes: string[]; certa: number; explicacao: string }

export type Documento = {
  tipo: TipoDocumento
  rotulo: string // nome curto em português, para o botão (ex.: "Cardápio")
  titulo: string // título no idioma, dentro do documento (ex.: "Café du Parc")
  partes: Parte[]
  perguntas: Pergunta[]
}

export type Cotidiano = {
  documentos: Documento[]
  glossario: Record<string, Glosa> // um glossário só para todos os documentos do idioma
  nomes: string[] // nomes próprios: aparecem, mas não são clicáveis
}

export const COTIDIANO: Record<'frances' | 'russo', Cotidiano> = {
  frances: COTIDIANO_FRANCES,
  russo: COTIDIANO_RUSSO,
}

// Todos os textos de um documento, em ordem (para conferir o glossário e para o botão "Ouvir").
export function textosDo(doc: Documento): string[] {
  return [
    doc.titulo,
    ...doc.partes.flatMap((p) => (p.k === 'itens' ? p.itens.flat() : p.k === 'tabela' ? [...p.colunas, ...p.linhas.flat()] : [p.texto])),
  ]
}
