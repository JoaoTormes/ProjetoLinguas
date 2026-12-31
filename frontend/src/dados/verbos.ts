// Conjugação no presente dos verbos mais usados no nível A1 (modo "Verbos" da página Treinar).
// formas: na ordem das pessoas (eu, tu, ele/ela, nós, vós/vocês, eles/elas).
// No francês, as formas que começam com vogal fazem a elisão com "je": je + ai = j'ai (a tela cuida disso).
// No russo, o acento tônico vem marcado (á); a correção ignora a marca.

export type Verbo = { infinitivo: string; traducao: string; grupo: string; formas: string[] }

export const PESSOAS = {
  frances: ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'],
  russo: ['я', 'ты', 'он / она́', 'мы', 'вы', 'они́'],
}
export const PESSOAS_PT = ['eu', 'tu / você', 'ele / ela', 'nós', 'vocês / o senhor', 'eles / elas']

export const VERBOS: Record<'frances' | 'russo', Verbo[]> = {
  frances: [
    { infinitivo: 'être', traducao: 'ser, estar', grupo: 'irregular', formas: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'] },
    { infinitivo: 'avoir', traducao: 'ter', grupo: 'irregular', formas: ['ai', 'as', 'a', 'avons', 'avez', 'ont'] },
    { infinitivo: 'aller', traducao: 'ir', grupo: 'irregular', formas: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'] },
    { infinitivo: 'faire', traducao: 'fazer', grupo: 'irregular', formas: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'] },
    {
      infinitivo: 'parler',
      traducao: 'falar',
      grupo: 'verbo em -er (modelo)',
      formas: ['parle', 'parles', 'parle', 'parlons', 'parlez', 'parlent'],
    },
    {
      infinitivo: 'aimer',
      traducao: 'gostar, amar',
      grupo: 'verbo em -er',
      formas: ['aime', 'aimes', 'aime', 'aimons', 'aimez', 'aiment'],
    },
    {
      infinitivo: 'habiter',
      traducao: 'morar',
      grupo: 'verbo em -er',
      formas: ['habite', 'habites', 'habite', 'habitons', 'habitez', 'habitent'],
    },
    {
      infinitivo: 'manger',
      traducao: 'comer',
      grupo: 'verbo em -er (nous mangeons, com "e")',
      formas: ['mange', 'manges', 'mange', 'mangeons', 'mangez', 'mangent'],
    },
    {
      infinitivo: "s'appeler",
      traducao: 'chamar-se',
      grupo: 'verbo em -er (dobra o "l")',
      formas: ["m'appelle", "t'appelles", "s'appelle", 'nous appelons', 'vous appelez', "s'appellent"],
    },
    { infinitivo: 'vouloir', traducao: 'querer', grupo: 'irregular', formas: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'] },
    { infinitivo: 'pouvoir', traducao: 'poder', grupo: 'irregular', formas: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'] },
    {
      infinitivo: 'prendre',
      traducao: 'pegar, tomar',
      grupo: 'irregular',
      formas: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'],
    },
    { infinitivo: 'venir', traducao: 'vir', grupo: 'irregular', formas: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'] },
  ],
  russo: [
    {
      infinitivo: 'знать',
      traducao: 'saber, conhecer',
      grupo: '1ª conjugação (-ю, -ешь)',
      formas: ['зна́ю', 'зна́ешь', 'зна́ет', 'зна́ем', 'зна́ете', 'зна́ют'],
    },
    {
      infinitivo: 'де́лать',
      traducao: 'fazer',
      grupo: '1ª conjugação',
      formas: ['де́лаю', 'де́лаешь', 'де́лает', 'де́лаем', 'де́лаете', 'де́лают'],
    },
    {
      infinitivo: 'чита́ть',
      traducao: 'ler',
      grupo: '1ª conjugação',
      formas: ['чита́ю', 'чита́ешь', 'чита́ет', 'чита́ем', 'чита́ете', 'чита́ют'],
    },
    {
      infinitivo: 'понима́ть',
      traducao: 'entender',
      grupo: '1ª conjugação',
      formas: ['понима́ю', 'понима́ешь', 'понима́ет', 'понима́ем', 'понима́ете', 'понима́ют'],
    },
    {
      infinitivo: 'рабо́тать',
      traducao: 'trabalhar',
      grupo: '1ª conjugação',
      formas: ['рабо́таю', 'рабо́таешь', 'рабо́тает', 'рабо́таем', 'рабо́таете', 'рабо́тают'],
    },
    {
      infinitivo: 'говори́ть',
      traducao: 'falar',
      grupo: '2ª conjugação (-ю, -ишь)',
      formas: ['говорю́', 'говори́шь', 'говори́т', 'говори́м', 'говори́те', 'говоря́т'],
    },
    {
      infinitivo: 'люби́ть',
      traducao: 'gostar, amar',
      grupo: '2ª conjugação (я люблю́, com "л")',
      formas: ['люблю́', 'лю́бишь', 'лю́бит', 'лю́бим', 'лю́бите', 'лю́бят'],
    },
    {
      infinitivo: 'смотре́ть',
      traducao: 'ver, assistir',
      grupo: '2ª conjugação',
      formas: ['смотрю́', 'смо́тришь', 'смо́трит', 'смо́трим', 'смо́трите', 'смо́трят'],
    },
    {
      infinitivo: 'жить',
      traducao: 'morar, viver',
      grupo: 'irregular (жив-)',
      formas: ['живу́', 'живёшь', 'живёт', 'живём', 'живёте', 'живу́т'],
    },
    {
      infinitivo: 'хоте́ть',
      traducao: 'querer',
      grupo: 'irregular (mistura as duas conjugações)',
      formas: ['хочу́', 'хо́чешь', 'хо́чет', 'хоти́м', 'хоти́те', 'хотя́т'],
    },
    { infinitivo: 'идти́', traducao: 'ir (a pé)', grupo: 'irregular (ид-)', formas: ['иду́', 'идёшь', 'идёт', 'идём', 'идёте', 'иду́т'] },
    { infinitivo: 'есть', traducao: 'comer', grupo: 'irregular', formas: ['ем', 'ешь', 'ест', 'еди́м', 'еди́те', 'едя́т'] },
    { infinitivo: 'пить', traducao: 'beber', grupo: 'irregular (пь-)', formas: ['пью', 'пьёшь', 'пьёт', 'пьём', 'пьёте', 'пьют'] },
  ],
}

// "je" + forma, com elisão antes de vogal ou h mudo (j'ai, j'aime, j'habite). Nas outras pessoas, só junta.
// pronome: por padrão o da tabela ("il / elle"); para conferir a resposta, passe um só ("elle").
export function comPronome(lingua: 'frances' | 'russo', pessoa: number, forma: string, pronome = PESSOAS[lingua][pessoa]): string {
  if (lingua === 'frances') {
    if (/^(m'|t'|s'|nous |vous )/.test(forma)) return pessoa === 0 ? `je ${forma}` : `${pronome} ${forma}` // s'appeler já traz o reflexivo
    if (pessoa === 0 && /^[aeiouéèêh]/i.test(forma)) return `j'${forma}`
  }
  return `${pronome} ${forma}`
}
