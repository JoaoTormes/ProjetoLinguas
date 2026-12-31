// Treino de casos do russo (modo "Casos" da página Treinar): substantivos no singular com as formas
// escritas à mão (com acento tônico), porque gerar por regra erraria as exceções e o acento que muda de lugar
// (стол → на столе́, оте́ц → отца́). Só os 4 casos do Curso A1: nominativo, genitivo, acusativo e prepositivo.

export type Caso = 'genitivo' | 'acusativo' | 'prepositivo'

export type Substantivo = {
  nominativo: string
  traducao: string
  genitivo: string
  acusativo: string
  prepositivo: string
  lugar?: 'в' | 'на' // é um lugar: as frases usam в/на (onde, para onde) e из/с (de onde)
  longe?: boolean // cidade, país, mar: "Мы е́дем в…" (de transporte) em vez de "Я иду́ в…"
  verbo?: string // frase do acusativo para quem não é lugar (padrão: "Я люблю́")
  nota?: string // exceção que vale explicar
}

export const SUBSTANTIVOS: Substantivo[] = [
  // ---------- Pessoas e animais (no acusativo, masculino de ser vivo = genitivo) ----------
  {
    nominativo: 'брат',
    traducao: 'irmão',
    genitivo: 'бра́та',
    acusativo: 'бра́та',
    prepositivo: 'бра́те',
    nota: 'Ser vivo masculino: o acusativo é igual ao genitivo.',
  },
  { nominativo: 'сестра́', traducao: 'irmã', genitivo: 'сестры́', acusativo: 'сестру́', prepositivo: 'сестре́' },
  { nominativo: 'ма́ма', traducao: 'mãe', genitivo: 'ма́мы', acusativo: 'ма́му', prepositivo: 'ма́ме' },
  {
    nominativo: 'па́па',
    traducao: 'pai',
    genitivo: 'па́пы',
    acusativo: 'па́пу',
    prepositivo: 'па́пе',
    nota: 'Masculino terminado em -а: declina como feminino.',
  },
  {
    nominativo: 'друг',
    traducao: 'amigo',
    genitivo: 'дру́га',
    acusativo: 'дру́га',
    prepositivo: 'дру́ге',
    nota: 'Ser vivo masculino: o acusativo é igual ao genitivo.',
  },
  {
    nominativo: 'подру́га',
    traducao: 'amiga',
    genitivo: 'подру́ги',
    acusativo: 'подру́гу',
    prepositivo: 'подру́ге',
    nota: 'Depois de г, к, х o genitivo é -и, nunca -ы.',
  },
  { nominativo: 'сын', traducao: 'filho', genitivo: 'сы́на', acusativo: 'сы́на', prepositivo: 'сы́не' },
  {
    nominativo: 'дочь',
    traducao: 'filha',
    genitivo: 'до́чери',
    acusativo: 'дочь',
    prepositivo: 'до́чери',
    nota: 'Irregular: ganha -ер- nos outros casos (до́чери).',
  },
  {
    nominativo: 'мать',
    traducao: 'mãe (formal)',
    genitivo: 'ма́тери',
    acusativo: 'мать',
    prepositivo: 'ма́тери',
    nota: 'Irregular: ganha -ер- nos outros casos (ма́тери).',
  },
  {
    nominativo: 'оте́ц',
    traducao: 'pai (formal)',
    genitivo: 'отца́',
    acusativo: 'отца́',
    prepositivo: 'отце́',
    nota: 'O е some nos outros casos (оте́ц → отца́) e a força vai para o fim.',
  },
  {
    nominativo: 'учи́тель',
    traducao: 'professor',
    genitivo: 'учи́теля',
    acusativo: 'учи́теля',
    prepositivo: 'учи́теле',
    nota: 'Masculino em -ь: genitivo em -я.',
  },
  {
    nominativo: 'врач',
    traducao: 'médico',
    genitivo: 'врача́',
    acusativo: 'врача́',
    prepositivo: 'враче́',
    nota: 'A força vai para a terminação (врач → врача́).',
  },
  {
    nominativo: 'кот',
    traducao: 'gato',
    genitivo: 'кота́',
    acusativo: 'кота́',
    prepositivo: 'коте́',
    nota: 'Animal também é ser vivo: acusativo = genitivo.',
  },
  {
    nominativo: 'соба́ка',
    traducao: 'cachorro',
    genitivo: 'соба́ки',
    acusativo: 'соба́ку',
    prepositivo: 'соба́ке',
    nota: 'Depois de к o genitivo é -и.',
  },
  { nominativo: 'семья́', traducao: 'família', genitivo: 'семьи́', acusativo: 'семью́', prepositivo: 'семье́' },

  // ---------- Coisas ----------
  {
    nominativo: 'кни́га',
    traducao: 'livro',
    genitivo: 'кни́ги',
    acusativo: 'кни́гу',
    prepositivo: 'кни́ге',
    verbo: 'Я чита́ю',
    nota: 'Depois de г o genitivo é -и.',
  },
  { nominativo: 'маши́на', traducao: 'carro', genitivo: 'маши́ны', acusativo: 'маши́ну', prepositivo: 'маши́не', verbo: 'Я покупа́ю' },
  {
    nominativo: 'биле́т',
    traducao: 'passagem, ingresso',
    genitivo: 'биле́та',
    acusativo: 'биле́т',
    prepositivo: 'биле́те',
    verbo: 'Я покупа́ю',
  },
  { nominativo: 'па́спорт', traducao: 'passaporte', genitivo: 'па́спорта', acusativo: 'па́спорт', prepositivo: 'па́спорте', verbo: 'Я ищу́' },
  { nominativo: 'телефо́н', traducao: 'telefone', genitivo: 'телефо́на', acusativo: 'телефо́н', prepositivo: 'телефо́не', verbo: 'Я ищу́' },
  {
    nominativo: 'письмо́',
    traducao: 'carta',
    genitivo: 'письма́',
    acusativo: 'письмо́',
    prepositivo: 'письме́',
    verbo: 'Я пишу́',
    nota: 'Neutro: o acusativo é igual ao nominativo.',
  },
  {
    nominativo: 'вода́',
    traducao: 'água',
    genitivo: 'воды́',
    acusativo: 'во́ду',
    prepositivo: 'воде́',
    verbo: 'Я пью',
    nota: 'A força muda de lugar: вода́ → во́ду.',
  },
  {
    nominativo: 'ко́фе',
    traducao: 'café',
    genitivo: 'ко́фе',
    acusativo: 'ко́фе',
    prepositivo: 'ко́фе',
    verbo: 'Я пью',
    nota: 'Palavra estrangeira em -е: não muda em nenhum caso.',
  },
  {
    nominativo: 'чай',
    traducao: 'chá',
    genitivo: 'ча́я',
    acusativo: 'чай',
    prepositivo: 'ча́е',
    verbo: 'Я пью',
    nota: 'Masculino em -й: genitivo em -я.',
  },
  { nominativo: 'сок', traducao: 'suco', genitivo: 'со́ка', acusativo: 'сок', prepositivo: 'со́ке', verbo: 'Я пью' },
  { nominativo: 'молоко́', traducao: 'leite', genitivo: 'молока́', acusativo: 'молоко́', prepositivo: 'молоке́', verbo: 'Я пью' },
  { nominativo: 'хлеб', traducao: 'pão', genitivo: 'хле́ба', acusativo: 'хлеб', prepositivo: 'хле́бе', verbo: 'Я покупа́ю' },
  { nominativo: 'ры́ба', traducao: 'peixe', genitivo: 'ры́бы', acusativo: 'ры́бу', prepositivo: 'ры́бе', verbo: 'Я ем' },
  { nominativo: 'суп', traducao: 'sopa', genitivo: 'су́па', acusativo: 'суп', prepositivo: 'су́пе', verbo: 'Я ем' },
  { nominativo: 'пи́цца', traducao: 'pizza', genitivo: 'пи́ццы', acusativo: 'пи́ццу', prepositivo: 'пи́цце', verbo: 'Я ем' },
  {
    nominativo: 'му́зыка',
    traducao: 'música',
    genitivo: 'му́зыки',
    acusativo: 'му́зыку',
    prepositivo: 'му́зыке',
    verbo: 'Я слу́шаю',
    nota: 'Depois de к o genitivo é -и.',
  },
  { nominativo: 'фильм', traducao: 'filme', genitivo: 'фи́льма', acusativo: 'фильм', prepositivo: 'фи́льме', verbo: 'Я смотрю́' },
  {
    nominativo: 'вре́мя',
    traducao: 'tempo',
    genitivo: 'вре́мени',
    acusativo: 'вре́мя',
    prepositivo: 'вре́мени',
    verbo: 'Я теря́ю',
    nota: 'Neutro em -мя: ganha -ен- (вре́мени).',
  },
  {
    nominativo: 'и́мя',
    traducao: 'nome',
    genitivo: 'и́мени',
    acusativo: 'и́мя',
    prepositivo: 'и́мени',
    verbo: 'Я пишу́',
    nota: 'Neutro em -мя: ganha -ен- (и́мени).',
  },
  {
    nominativo: 'стол',
    traducao: 'mesa',
    genitivo: 'стола́',
    acusativo: 'стол',
    prepositivo: 'столе́',
    verbo: 'Я покупа́ю',
    nota: 'A força vai para a terminação: стол → стола́, столе́.',
  },
  {
    nominativo: 'язы́к',
    traducao: 'língua, idioma',
    genitivo: 'языка́',
    acusativo: 'язы́к',
    prepositivo: 'языке́',
    verbo: 'Я учу́',
    nota: 'A força vai para a terminação: язы́к → языка́.',
  },

  // ---------- Lugares com в ----------
  { nominativo: 'шко́ла', traducao: 'escola', genitivo: 'шко́лы', acusativo: 'шко́лу', prepositivo: 'шко́ле', lugar: 'в' },
  { nominativo: 'рестора́н', traducao: 'restaurante', genitivo: 'рестора́на', acusativo: 'рестора́н', prepositivo: 'рестора́не', lugar: 'в' },
  { nominativo: 'магази́н', traducao: 'loja', genitivo: 'магази́на', acusativo: 'магази́н', prepositivo: 'магази́не', lugar: 'в' },
  {
    nominativo: 'музе́й',
    traducao: 'museu',
    genitivo: 'музе́я',
    acusativo: 'музе́й',
    prepositivo: 'музе́е',
    lugar: 'в',
    nota: 'Masculino em -й: genitivo -я, prepositivo -е.',
  },
  { nominativo: 'гости́ница', traducao: 'hotel', genitivo: 'гости́ницы', acusativo: 'гости́ницу', prepositivo: 'гости́нице', lugar: 'в' },
  { nominativo: 'кварти́ра', traducao: 'apartamento', genitivo: 'кварти́ры', acusativo: 'кварти́ру', prepositivo: 'кварти́ре', lugar: 'в' },
  { nominativo: 'парк', traducao: 'parque', genitivo: 'па́рка', acusativo: 'парк', prepositivo: 'па́рке', lugar: 'в' },
  { nominativo: 'банк', traducao: 'banco', genitivo: 'ба́нка', acusativo: 'банк', prepositivo: 'ба́нке', lugar: 'в' },
  {
    nominativo: 'апте́ка',
    traducao: 'farmácia',
    genitivo: 'апте́ки',
    acusativo: 'апте́ку',
    prepositivo: 'апте́ке',
    lugar: 'в',
    nota: 'Depois de к o genitivo é -и.',
  },
  { nominativo: 'больни́ца', traducao: 'hospital', genitivo: 'больни́цы', acusativo: 'больни́цу', prepositivo: 'больни́це', lugar: 'в' },
  {
    nominativo: 'университе́т',
    traducao: 'universidade',
    genitivo: 'университе́та',
    acusativo: 'университе́т',
    prepositivo: 'университе́те',
    lugar: 'в',
  },
  {
    nominativo: 'метро́',
    traducao: 'metrô',
    genitivo: 'метро́',
    acusativo: 'метро́',
    prepositivo: 'метро́',
    lugar: 'в',
    nota: 'Palavra estrangeira em -о: não muda em nenhum caso.',
  },
  {
    nominativo: 'кино́',
    traducao: 'cinema',
    genitivo: 'кино́',
    acusativo: 'кино́',
    prepositivo: 'кино́',
    lugar: 'в',
    nota: 'Palavra estrangeira em -о: não muda em nenhum caso.',
  },
  { nominativo: 'Москва́', traducao: 'Moscou', genitivo: 'Москвы́', acusativo: 'Москву́', prepositivo: 'Москве́', lugar: 'в', longe: true },
  {
    nominativo: 'Росси́я',
    traducao: 'Rússia',
    genitivo: 'Росси́и',
    acusativo: 'Росси́ю',
    prepositivo: 'Росси́и',
    lugar: 'в',
    longe: true,
    nota: 'Terminada em -ия: genitivo e prepositivo em -ии.',
  },
  {
    nominativo: 'Брази́лия',
    traducao: 'Brasil',
    genitivo: 'Брази́лии',
    acusativo: 'Брази́лию',
    prepositivo: 'Брази́лии',
    lugar: 'в',
    longe: true,
    nota: 'Terminada em -ия: genitivo e prepositivo em -ии.',
  },

  // ---------- Lugares com на (é preciso decorar; o "de onde" é с, não из) ----------
  { nominativo: 'рабо́та', traducao: 'trabalho', genitivo: 'рабо́ты', acusativo: 'рабо́ту', prepositivo: 'рабо́те', lugar: 'на' },
  { nominativo: 'по́чта', traducao: 'correio', genitivo: 'по́чты', acusativo: 'по́чту', prepositivo: 'по́чте', lugar: 'на' },
  { nominativo: 'вокза́л', traducao: 'estação de trem', genitivo: 'вокза́ла', acusativo: 'вокза́л', prepositivo: 'вокза́ле', lugar: 'на' },
  { nominativo: 'у́лица', traducao: 'rua', genitivo: 'у́лицы', acusativo: 'у́лицу', prepositivo: 'у́лице', lugar: 'на' },
  {
    nominativo: 'ры́нок',
    traducao: 'mercado, feira',
    genitivo: 'ры́нка',
    acusativo: 'ры́нок',
    prepositivo: 'ры́нке',
    lugar: 'на',
    nota: 'O о some nos outros casos: ры́нок → ры́нка.',
  },
  { nominativo: 'пляж', traducao: 'praia', genitivo: 'пля́жа', acusativo: 'пляж', prepositivo: 'пля́же', lugar: 'на' },
  {
    nominativo: 'мо́ре',
    traducao: 'mar',
    genitivo: 'мо́ря',
    acusativo: 'мо́ре',
    prepositivo: 'мо́ре',
    lugar: 'на',
    longe: true,
    nota: 'Neutro em -е: genitivo em -я.',
  },
]

export type Pergunta = {
  substantivo: Substantivo
  caso: Caso
  antes: string // o que vem antes da lacuna
  depois: string // o que vem depois (pontuação)
  traducao: string // a frase em português
  resposta: string
}

// "о" vira "об" antes de vogal: об отце́, об и́мени.
const sobre = (forma: string) => (/^[аоуэиАОУЭИ]/.test(forma) ? 'об' : 'о')
const de = (lugar: 'в' | 'на') => (lugar === 'в' ? 'из' : 'с')

// O verbo das frases do acusativo, em português (para a tradução da frase).
const VERBO_PT: Record<string, string> = {
  'Я люблю́': 'Eu amo',
  'Я чита́ю': 'Eu leio',
  'Я покупа́ю': 'Eu compro',
  'Я ищу́': 'Eu procuro',
  'Я пишу́': 'Eu escrevo',
  'Я пью': 'Eu bebo',
  'Я ем': 'Eu como',
  'Я слу́шаю': 'Eu escuto',
  'Я смотрю́': 'Eu assisto',
  'Я теря́ю': 'Eu perco',
  'Я учу́': 'Eu estudo',
}

// Uma frase para cada caso. Lugares e não lugares usam frases diferentes, para a frase fazer sentido.
// A tradução mostra a ideia ("Estou agora em —") e a palavra, sem tentar acertar o artigo do português.
export function perguntaDe(s: Substantivo, caso: Caso): Pergunta {
  const base = { substantivo: s, caso, depois: '.' }
  const pt = s.traducao
  if (s.lugar) {
    if (caso === 'prepositivo')
      return { ...base, antes: `Я сейча́с ${s.lugar}`, traducao: `Estou agora em — ${pt}`, resposta: s.prepositivo }
    if (caso === 'acusativo') {
      const verbo = s.longe ? 'Мы е́дем' : 'Я иду́'
      return {
        ...base,
        antes: `${verbo} ${s.lugar}`,
        traducao: `${s.longe ? 'Vamos (de transporte) para' : 'Vou (a pé) para'} — ${pt}`,
        resposta: s.acusativo,
      }
    }
    return { ...base, antes: `Я е́ду ${de(s.lugar)}`, traducao: `Venho de — ${pt}`, resposta: s.genitivo }
  }
  if (caso === 'prepositivo')
    return { ...base, antes: `Мы говори́м ${sobre(s.prepositivo)}`, traducao: `Falamos sobre — ${pt}`, resposta: s.prepositivo }
  if (caso === 'acusativo') {
    const verbo = s.verbo ?? 'Я люблю́'
    return { ...base, antes: verbo, traducao: `${VERBO_PT[verbo]} — ${pt}`, resposta: s.acusativo }
  }
  return { ...base, antes: 'У меня́ нет', traducao: `Não tenho — ${pt}`, resposta: s.genitivo }
}

// A regra de cada caso, mostrada depois da resposta.
export const REGRA: Record<Caso, string> = {
  prepositivo: 'Prepositivo: onde (в/на) e sobre (о). Quase tudo ganha -е; -ия vira -ии; feminino em -ь vira -и.',
  acusativo:
    'Acusativo: objeto direto e direção (в/на + movimento). Feminino -а → -у, -я → -ю; masculino de coisa e neutro não mudam; masculino de ser vivo = genitivo.',
  genitivo:
    'Genitivo: depois de нет, из, с e у. Feminino -а → -ы (-и depois de г, к, х, ж, ч, ш, щ), -я → -и; masculino ganha -а (-й/-ь → -я); neutro -о → -а, -е → -я.',
}

export const NOME_CASO: Record<Caso, string> = { genitivo: 'Genitivo', acusativo: 'Acusativo', prepositivo: 'Prepositivo' }
