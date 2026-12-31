// Gênero dos substantivos (modo "Gênero" da página Treinar). Funções puras: recebem a palavra e dizem
// o gênero e por quê, ou null quando não dá para saber com segurança (aí a palavra fica fora do treino).

export type Genero = 'm' | 'f' | 'n'
export type ItemGenero = { mostrar: string; genero: Genero; traducao: string; termo: string; explicacao: string }
type Entrada = { termo: string; traducao: string; nota: string }

const DA_NOTA: Record<string, Genero> = { masculino: 'm', feminino: 'f', neutro: 'n' }
const generoDaNota = (nota: string): Genero | null => {
  const achado = nota.toLowerCase().match(/\b(masculino|feminino|neutro)\b/)
  return achado ? DA_NOTA[achado[1]] : null
}

// ---------- Francês: o artigo diz o gênero ----------

// Dicas de terminação que valem na maioria das palavras (só aparecem quando batem com a palavra).
function dicaFrances(palavra: string, genero: Genero): string {
  if (/(tion|sion)$/.test(palavra) && genero === 'f') return 'Dica: palavras em -tion e -sion são quase sempre femininas.'
  if (/(ment|age)$/.test(palavra) && genero === 'm')
    return 'Dica: palavras em -ment e -age costumam ser masculinas (cuidado: la plage, l’image).'
  if (/(té|ette|ure)$/.test(palavra) && genero === 'f') return 'Dica: palavras em -té, -ette e -ure costumam ser femininas.'
  return 'No francês o gênero quase nunca segue o português: decore a palavra junto com o artigo.'
}

export function generoFrances({ termo, traducao, nota }: Entrada): ItemGenero | null {
  const t = termo.trim()
  let genero: Genero | null = null
  let mostrar = ''
  const artigo = t.match(/^(le|la|un|une)\s+(.+)$/i)
  if (artigo) {
    genero = /^(le|un)$/i.test(artigo[1]) ? 'm' : 'f'
    mostrar = artigo[2]
  } else if (/^l['’]/i.test(t)) {
    genero = generoDaNota(nota) // "l'orange": o artigo não mostra o gênero; só com a nota
    mostrar = t.slice(2)
  }
  if (!genero || !mostrar || genero === 'n') return null
  return { mostrar, genero, traducao, termo: t, explicacao: dicaFrances(mostrar.toLowerCase(), genero) }
}

// ---------- Russo: a terminação diz o gênero (com exceções marcadas na nota) ----------

const REGRA: Record<Genero, string> = {
  m: 'Termina em consoante (ou -й): masculino.',
  f: 'Termina em -а ou -я: feminino.',
  n: 'Termina em -о, -е ou -ё: neutro.',
}

function generoPelaTerminacao(palavra: string): Genero | null {
  const ultima = palavra.slice(-1)
  if (/[бвгджзйклмнпрстфхцчшщ]/.test(ultima)) return 'm'
  if (/[ая]/.test(ultima)) return 'f'
  if (/[оеё]/.test(ultima)) return 'n'
  return null // -ь, -и, -у, -ю...: a terminação não decide
}

export function generoRusso({ termo, traducao, nota }: Entrada): ItemGenero | null {
  const palavra = termo.trim().toLowerCase()
  // Só substantivos no singular, de uma palavra: a tradução começa com "o"/"a" e a nota não diz "plural".
  if (/\s/.test(palavra) || !/^(o|a) /.test(traducao) || /plural/i.test(nota)) return null
  const pelaNota = generoDaNota(nota)
  const pelaRegra = generoPelaTerminacao(palavra)
  const genero = pelaNota ?? pelaRegra
  if (!genero) return null
  let explicacao = REGRA[genero]
  if (palavra.endsWith('ь')) explicacao = 'Termina em -ь: pode ser masculino ou feminino. Esse é preciso decorar.'
  else if (pelaNota === 'm' && pelaRegra === 'f')
    explicacao = 'Termina em -а/-я, mas é masculino porque é um homem (como па́па, дя́дя, мужчи́на): o sentido vence a terminação.'
  else if (pelaNota && pelaRegra && pelaNota !== pelaRegra)
    explicacao = `Exceção: pela terminação seria ${NOME[pelaRegra]}, mas é ${NOME[pelaNota]}. Decore junto com a palavra.`
  else if (pelaNota && !pelaRegra) explicacao = `Palavra estrangeira que não muda: é ${NOME[pelaNota]}. Decore junto com a palavra.`
  // A nota do curso começa com a palavra acentuada ("же́нщина · ..."): se for ela, mostra com o acento tônico.
  const acentuada = nota.split('·')[0].trim()
  const mostrar = acentuada.replace(/\u0301/g, '').toLowerCase() === palavra ? acentuada : termo.trim()
  return { mostrar, genero, traducao, termo: termo.trim(), explicacao }
}

export const NOME: Record<Genero, string> = { m: 'masculino', f: 'feminino', n: 'neutro' }
