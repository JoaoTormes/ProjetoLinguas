// Conjugação no presente e no passado dos verbos mais usados no nível A1 (modo "Verbos" da página Treinar).
// formas: na ordem das pessoas (eu, tu, ele/ela, nós, vós/vocês, eles/elas).
// No francês, as formas que começam com vogal fazem a elisão com "je": je + ai = j'ai (a tela cuida disso).
// No russo, o acento tônico vem marcado (á); a correção ignora a marca.

// passado: passé composé (francês, 6 pessoas) ou passado do russo (4 formas: ele, ela, neutro, plural).
// "(e)" e "(s)" marcam a concordância do particípio com être: allé(e) aceita "allé" e "allée".
export type Verbo = { infinitivo: string; traducao: string; grupo: string; formas: string[]; passado: string[]; grupoPassado: string }
export type Tempo = 'presente' | 'passado'

export const PESSOAS = {
  frances: ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'],
  russo: ['я', 'ты', 'он / она́', 'мы', 'вы', 'они́'],
}
export const PESSOAS_PT = ['eu', 'tu / você', 'ele / ela', 'nós', 'vocês / o senhor', 'eles / elas']

// No passado, o russo não muda pela pessoa e sim pelo GÊNERO e número: я, ты e он usam a mesma forma
// se quem fala é homem (я знал), e a forma feminina se é mulher (я зна́ла).
const PESSOAS_PASSADO_RU = ['он', 'она́', 'оно́', 'мы / вы / они́']
const PESSOAS_PASSADO_RU_PT = ['masculino (я, ты, он)', 'feminino (я, ты, она́)', 'neutro', 'plural']

export const pessoasDe = (lingua: 'frances' | 'russo', tempo: Tempo) =>
  tempo === 'passado' && lingua === 'russo' ? PESSOAS_PASSADO_RU : PESSOAS[lingua]
export const pessoasPtDe = (lingua: 'frances' | 'russo', tempo: Tempo) =>
  tempo === 'passado' && lingua === 'russo' ? PESSOAS_PASSADO_RU_PT : PESSOAS_PT
export const formasDe = (v: Verbo, tempo: Tempo) => (tempo === 'passado' ? v.passado : v.formas)
export const grupoDe = (v: Verbo, tempo: Tempo) => (tempo === 'passado' ? v.grupoPassado : v.grupo)

// As respostas aceitas de uma forma com concordância: "allé(e)(s)" -> allé, allés, allée, allées.
export function variantes(forma: string): string[] {
  const m = forma.match(/\(([^)]*)\)/)
  if (!m) return [forma]
  const antes = forma.slice(0, m.index),
    depois = forma.slice((m.index ?? 0) + m[0].length)
  return [...variantes(antes + depois), ...variantes(antes + m[1] + depois)]
}

export const VERBOS: Record<'frances' | 'russo', Verbo[]> = {
  frances: [
    {
      infinitivo: 'être',
      traducao: 'ser, estar',
      grupo: 'irregular',
      formas: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'],
      passado: ['ai été', 'as été', 'a été', 'avons été', 'avez été', 'ont été'],
      grupoPassado: 'passé composé com avoir (été não muda)',
    },
    {
      infinitivo: 'avoir',
      traducao: 'ter',
      grupo: 'irregular',
      formas: ['ai', 'as', 'a', 'avons', 'avez', 'ont'],
      passado: ['ai eu', 'as eu', 'a eu', 'avons eu', 'avez eu', 'ont eu'],
      grupoPassado: 'passé composé com avoir',
    },
    {
      infinitivo: 'aller',
      traducao: 'ir',
      grupo: 'irregular',
      formas: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'],
      passado: ['suis allé(e)', 'es allé(e)', 'est allé(e)', 'sommes allé(e)s', 'êtes allé(e)(s)', 'sont allé(e)s'],
      grupoPassado: 'passé composé com être: o particípio concorda (e no feminino, s no plural)',
    },
    {
      infinitivo: 'faire',
      traducao: 'fazer',
      grupo: 'irregular',
      formas: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'],
      passado: ['ai fait', 'as fait', 'a fait', 'avons fait', 'avez fait', 'ont fait'],
      grupoPassado: 'passé composé com avoir (particípio irregular: fait)',
    },
    {
      infinitivo: 'parler',
      traducao: 'falar',
      grupo: 'verbo em -er (modelo)',
      formas: ['parle', 'parles', 'parle', 'parlons', 'parlez', 'parlent'],
      passado: ['ai parlé', 'as parlé', 'a parlé', 'avons parlé', 'avez parlé', 'ont parlé'],
      grupoPassado: 'passé composé com avoir (-er vira -é)',
    },
    {
      infinitivo: 'aimer',
      traducao: 'gostar, amar',
      grupo: 'verbo em -er',
      formas: ['aime', 'aimes', 'aime', 'aimons', 'aimez', 'aiment'],
      passado: ['ai aimé', 'as aimé', 'a aimé', 'avons aimé', 'avez aimé', 'ont aimé'],
      grupoPassado: 'passé composé com avoir',
    },
    {
      infinitivo: 'habiter',
      traducao: 'morar',
      grupo: 'verbo em -er',
      formas: ['habite', 'habites', 'habite', 'habitons', 'habitez', 'habitent'],
      passado: ['ai habité', 'as habité', 'a habité', 'avons habité', 'avez habité', 'ont habité'],
      grupoPassado: 'passé composé com avoir',
    },
    {
      infinitivo: 'manger',
      traducao: 'comer',
      grupo: 'verbo em -er (nous mangeons, com "e")',
      formas: ['mange', 'manges', 'mange', 'mangeons', 'mangez', 'mangent'],
      passado: ['ai mangé', 'as mangé', 'a mangé', 'avons mangé', 'avez mangé', 'ont mangé'],
      grupoPassado: 'passé composé com avoir',
    },
    {
      infinitivo: "s'appeler",
      traducao: 'chamar-se',
      grupo: 'verbo em -er (dobra o "l")',
      formas: ["m'appelle", "t'appelles", "s'appelle", 'nous appelons', 'vous appelez', "s'appellent"],
      passado: [
        'me suis appelé(e)',
        "t'es appelé(e)",
        "s'est appelé(e)",
        'nous sommes appelé(e)s',
        'vous êtes appelé(e)(s)',
        'se sont appelé(e)s',
      ],
      grupoPassado: 'verbo reflexivo: passé composé com être',
    },
    {
      infinitivo: 'vouloir',
      traducao: 'querer',
      grupo: 'irregular',
      formas: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'],
      passado: ['ai voulu', 'as voulu', 'a voulu', 'avons voulu', 'avez voulu', 'ont voulu'],
      grupoPassado: 'passé composé com avoir (voulu)',
    },
    {
      infinitivo: 'pouvoir',
      traducao: 'poder',
      grupo: 'irregular',
      formas: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'],
      passado: ['ai pu', 'as pu', 'a pu', 'avons pu', 'avez pu', 'ont pu'],
      grupoPassado: 'passé composé com avoir (pu)',
    },
    {
      infinitivo: 'prendre',
      traducao: 'pegar, tomar',
      grupo: 'irregular',
      formas: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'],
      passado: ['ai pris', 'as pris', 'a pris', 'avons pris', 'avez pris', 'ont pris'],
      grupoPassado: 'passé composé com avoir (pris)',
    },
    {
      infinitivo: 'venir',
      traducao: 'vir',
      grupo: 'irregular',
      formas: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'],
      passado: ['suis venu(e)', 'es venu(e)', 'est venu(e)', 'sommes venu(e)s', 'êtes venu(e)(s)', 'sont venu(e)s'],
      grupoPassado: 'passé composé com être: o particípio concorda (e no feminino, s no plural)',
    },
  ],
  russo: [
    {
      infinitivo: 'знать',
      traducao: 'saber, conhecer',
      grupo: '1ª conjugação (-ю, -ешь)',
      formas: ['зна́ю', 'зна́ешь', 'зна́ет', 'зна́ем', 'зна́ете', 'зна́ют'],
      passado: ['знал', 'зна́ла', 'зна́ло', 'зна́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'де́лать',
      traducao: 'fazer',
      grupo: '1ª conjugação',
      formas: ['де́лаю', 'де́лаешь', 'де́лает', 'де́лаем', 'де́лаете', 'де́лают'],
      passado: ['де́лал', 'де́лала', 'де́лало', 'де́лали'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'чита́ть',
      traducao: 'ler',
      grupo: '1ª conjugação',
      formas: ['чита́ю', 'чита́ешь', 'чита́ет', 'чита́ем', 'чита́ете', 'чита́ют'],
      passado: ['чита́л', 'чита́ла', 'чита́ло', 'чита́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'понима́ть',
      traducao: 'entender',
      grupo: '1ª conjugação',
      formas: ['понима́ю', 'понима́ешь', 'понима́ет', 'понима́ем', 'понима́ете', 'понима́ют'],
      passado: ['понима́л', 'понима́ла', 'понима́ло', 'понима́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'рабо́тать',
      traducao: 'trabalhar',
      grupo: '1ª conjugação',
      formas: ['рабо́таю', 'рабо́таешь', 'рабо́тает', 'рабо́таем', 'рабо́таете', 'рабо́тают'],
      passado: ['рабо́тал', 'рабо́тала', 'рабо́тало', 'рабо́тали'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'говори́ть',
      traducao: 'falar',
      grupo: '2ª conjugação (-ю, -ишь)',
      formas: ['говорю́', 'говори́шь', 'говори́т', 'говори́м', 'говори́те', 'говоря́т'],
      passado: ['говори́л', 'говори́ла', 'говори́ло', 'говори́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'люби́ть',
      traducao: 'gostar, amar',
      grupo: '2ª conjugação (я люблю́, com "л")',
      formas: ['люблю́', 'лю́бишь', 'лю́бит', 'лю́бим', 'лю́бите', 'лю́бят'],
      passado: ['люби́л', 'люби́ла', 'люби́ло', 'люби́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'смотре́ть',
      traducao: 'ver, assistir',
      grupo: '2ª conjugação',
      formas: ['смотрю́', 'смо́тришь', 'смо́трит', 'смо́трим', 'смо́трите', 'смо́трят'],
      passado: ['смотре́л', 'смотре́ла', 'смотре́ло', 'смотре́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'жить',
      traducao: 'morar, viver',
      grupo: 'irregular (жив-)',
      formas: ['живу́', 'живёшь', 'живёт', 'живём', 'живёте', 'живу́т'],
      passado: ['жил', 'жила́', 'жи́ло', 'жи́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural) (o acento pula: жила́)',
    },
    {
      infinitivo: 'хоте́ть',
      traducao: 'querer',
      grupo: 'irregular (mistura as duas conjugações)',
      formas: ['хочу́', 'хо́чешь', 'хо́чет', 'хоти́м', 'хоти́те', 'хотя́т'],
      passado: ['хоте́л', 'хоте́ла', 'хоте́ло', 'хоте́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'идти́',
      traducao: 'ir (a pé)',
      grupo: 'irregular (ид-)',
      formas: ['иду́', 'идёшь', 'идёт', 'идём', 'идёте', 'иду́т'],
      passado: ['шёл', 'шла', 'шло', 'шли'],
      grupoPassado: 'irregular: o passado de идти́ é outra raiz (шёл, шла)',
    },
    {
      infinitivo: 'есть',
      traducao: 'comer',
      grupo: 'irregular',
      formas: ['ем', 'ешь', 'ест', 'еди́м', 'еди́те', 'едя́т'],
      passado: ['ел', 'е́ла', 'е́ло', 'е́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural)',
    },
    {
      infinitivo: 'пить',
      traducao: 'beber',
      grupo: 'irregular (пь-)',
      formas: ['пью', 'пьёшь', 'пьёт', 'пьём', 'пьёте', 'пьют'],
      passado: ['пил', 'пила́', 'пи́ло', 'пи́ли'],
      grupoPassado: 'passado: -л (ele), -ла (ela), -ло (neutro), -ли (plural) (o acento pula: пила́)',
    },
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
