// Dados fixos para estudar o alfabeto cirílico (33 letras). Não mudam, então não precisam de banco.
// exemplo: palavra com o acento tônico marcado (á); a voz lê a palavra sem a marca.
// As dicas comparam com o português do Brasil: são aproximações, o ouvido é quem manda.

export type Letra = {
  letra: string
  som: string
  exemplo: string
  sentido: string
  dica?: string
}
export type GrupoLetras = { nome: string; descricao: string; letras: Letra[] }

export const ALFABETO: GrupoLetras[] = [
  {
    nome: 'Velhas conhecidas',
    descricao: 'Mesma forma e mesmo som do português.',
    letras: [
      {
        letra: 'А а',
        som: 'a',
        exemplo: 'ма́ма',
        sentido: 'mãe',
        dica: '"a" aberto, como em "casa"',
      },
      {
        letra: 'К к',
        som: 'k',
        exemplo: 'кот',
        sentido: 'gato',
        dica: 'como "c" de "casa"',
      },
      {
        letra: 'М м',
        som: 'm',
        exemplo: 'мир',
        sentido: 'paz, mundo',
        dica: 'como "m"',
      },
      {
        letra: 'О о',
        som: 'o',
        exemplo: 'он',
        sentido: 'ele',
        dica: '"ô" só na sílaba tônica; fora dela soa "a"',
      },
      {
        letra: 'Т т',
        som: 't',
        exemplo: 'там',
        sentido: 'lá',
        dica: 'como "t" de "tatu" (nunca "tch")',
      },
    ],
  },
  {
    nome: 'Falsos amigos',
    descricao: 'Parecem letras latinas, mas o som é outro. As que mais confundem no começo.',
    letras: [
      {
        letra: 'В в',
        som: 'v',
        exemplo: 'вода́',
        sentido: 'água',
        dica: 'é o nosso "v"',
      },
      {
        letra: 'Е е',
        som: 'ie',
        exemplo: 'нет',
        sentido: 'não',
        dica: '"ié", com um "i" rápido antes',
      },
      {
        letra: 'Н н',
        som: 'n',
        exemplo: 'нос',
        sentido: 'nariz',
        dica: 'é o nosso "n"',
      },
      {
        letra: 'Р р',
        som: 'r',
        exemplo: 'рука́',
        sentido: 'mão, braço',
        dica: '"r" vibrado, como em "caro", sempre',
      },
      {
        letra: 'С с',
        som: 's',
        exemplo: 'сок',
        sentido: 'suco',
        dica: 'é o nosso "s", nunca soa "z"',
      },
      {
        letra: 'У у',
        som: 'u',
        exemplo: 'суп',
        sentido: 'sopa',
        dica: 'é o nosso "u"',
      },
      {
        letra: 'Х х',
        som: 'kh',
        exemplo: 'хлеб',
        sentido: 'pão',
        dica: 'como o "rr" de "carro", raspando a garganta',
      },
    ],
  },
  {
    nome: 'Novas, com sons conhecidos',
    descricao: 'Forma nova, mas o som existe no português.',
    letras: [
      {
        letra: 'Б б',
        som: 'b',
        exemplo: 'брат',
        sentido: 'irmão',
        dica: 'como "b"',
      },
      {
        letra: 'Г г',
        som: 'g',
        exemplo: 'год',
        sentido: 'ano',
        dica: '"g" de "gato", mesmo antes de e e i',
      },
      {
        letra: 'Д д',
        som: 'd',
        exemplo: 'дом',
        sentido: 'casa',
        dica: 'como "d" de "dado" (nunca "dj")',
      },
      {
        letra: 'З з',
        som: 'z',
        exemplo: 'зима́',
        sentido: 'inverno',
        dica: 'como "z"',
      },
      {
        letra: 'И и',
        som: 'i',
        exemplo: 'кино́',
        sentido: 'cinema',
        dica: 'como "i"',
      },
      {
        letra: 'Й й',
        som: 'i curto',
        exemplo: 'мой',
        sentido: 'meu',
        dica: '"i" rápido, como em "pai"',
      },
      {
        letra: 'Л л',
        som: 'l',
        exemplo: 'ла́мпа',
        sentido: 'lâmpada',
        dica: '"l" mais grave, com a língua mais para trás',
      },
      {
        letra: 'П п',
        som: 'p',
        exemplo: 'па́па',
        sentido: 'papai',
        dica: 'como "p"',
      },
      {
        letra: 'Ф ф',
        som: 'f',
        exemplo: 'фо́то',
        sentido: 'foto',
        dica: 'como "f"',
      },
      {
        letra: 'Э э',
        som: 'é',
        exemplo: 'э́то',
        sentido: 'isto',
        dica: '"é" aberto, sem o "i" do Е',
      },
      {
        letra: 'Ю ю',
        som: 'iu',
        exemplo: 'юг',
        sentido: 'sul',
        dica: '"iu" numa sílaba só',
      },
      {
        letra: 'Я я',
        som: 'ia',
        exemplo: 'я',
        sentido: 'eu',
        dica: '"iá" numa sílaba só',
      },
      {
        letra: 'Ё ё',
        som: 'io',
        exemplo: 'ёж',
        sentido: 'ouriço',
        dica: '"iô", e é sempre a sílaba tônica',
      },
      {
        letra: 'Ж ж',
        som: 'j',
        exemplo: 'жена́',
        sentido: 'esposa',
        dica: '"j" de "já", mais grave',
      },
    ],
  },
  {
    nome: 'Sons novos',
    descricao: 'Sem equivalente exato no português: vale ouvir várias vezes.',
    letras: [
      {
        letra: 'Ц ц',
        som: 'ts',
        exemplo: 'цирк',
        sentido: 'circo',
        dica: '"ts" juntos, como em "tsunami"',
      },
      {
        letra: 'Ч ч',
        som: 'tch',
        exemplo: 'чай',
        sentido: 'chá',
        dica: '"tch" de "tchau"',
      },
      {
        letra: 'Ш ш',
        som: 'ch',
        exemplo: 'ша́пка',
        sentido: 'gorro',
        dica: '"ch" de "chuva", com a língua mais para trás',
      },
      {
        letra: 'Щ щ',
        som: 'chch',
        exemplo: 'борщ',
        sentido: 'borsch (sopa)',
        dica: '"ch" longo e suave, língua mais para a frente',
      },
      {
        letra: 'Ы ы',
        som: 'y',
        exemplo: 'мы',
        sentido: 'nós',
        dica: '"i" com a língua puxada para trás, quase um "ui"',
      },
    ],
  },
  {
    nome: 'Sinais (sem som próprio)',
    descricao: 'Não são lidos: mudam o som da letra vizinha.',
    letras: [
      {
        letra: 'Ь ь',
        som: 'sinal brando',
        exemplo: 'мать',
        sentido: 'mãe',
        dica: 'amolece a consoante de antes: o "t" fica com um "i" escondido',
      },
      {
        letra: 'Ъ ъ',
        som: 'sinal duro',
        exemplo: 'подъе́зд',
        sentido: 'entrada do prédio',
        dica: 'separa: "pad-iést", sem juntar o "d" com o "ie"',
      },
    ],
  },
]

// Regras de leitura: o russo não se lê letra por letra. A pronúncia entre aspas é aproximada,
// escrita como um brasileiro leria ("h" = o "r" de "rato"; o apóstrofo marca consoante "mole").
export type RegraLeitura = { titulo: string; texto: string; exemplo: string; sentido: string }
export type GrupoRegras = { nome: string; descricao: string; regras: RegraLeitura[] }

export const LEITURA: GrupoRegras[] = [
  {
    nome: 'Vogais fracas',
    descricao: 'Só a sílaba tônica é lida "cheia". As outras vogais enfraquecem: é a regra que mais muda a leitura.',
    regras: [
      {
        titulo: 'O acento tônico',
        texto:
          'O russo não escreve o acento: os livros de estudo e este site marcam a sílaba forte com um traço (á). Decorar o acento junto com a palavra faz diferença.',
        exemplo: 'молоко́',
        sentido: 'leite',
      },
      {
        titulo: 'O "o" fraco vira "a"',
        texto: 'Fora da sílaba tônica, o О soa como "a". Por isso молоко́ se lê "malakó": só o último o é "ô".',
        exemplo: 'хорошо́',
        sentido: 'bom, bem ("harachó")',
      },
      {
        titulo: 'O "е" e o "я" fracos viram "i"',
        texto: 'Antes da sílaba tônica, Е e Я soam perto de um "i" curto. сестра́ se lê "sistrá", não "siestrá".',
        exemplo: 'сестра́',
        sentido: 'irmã ("sistrá")',
      },
      {
        titulo: 'O "ё" é sempre tônico',
        texto: 'Onde há Ё, ali está o acento, e ele soa "iô". Muitos textos escrevem Е no lugar de Ё: aí só decorando.',
        exemplo: 'мёд',
        sentido: 'mel ("miót")',
      },
    ],
  },
  {
    nome: 'Consoantes que mudam',
    descricao: 'Algumas consoantes trocam de som conforme a posição. Parece difícil, mas é sempre a mesma lógica.',
    regras: [
      {
        titulo: 'No fim da palavra, a consoante "perde a voz"',
        texto: 'Б, В, Г, Д, Ж, З no fim da palavra soam como П, Ф, К, Т, Ш, С. хлеб se lê "hliép"; год, "gót".',
        exemplo: 'хлеб',
        sentido: 'pão ("hliép")',
      },
      {
        titulo: 'Consoantes juntas se igualam',
        texto: 'Duas consoantes seguidas ficam do mesmo tipo da segunda. В antes de Т vira "f": вто́рник se lê "ftórnik".',
        exemplo: 'вто́рник',
        sentido: 'terça-feira ("ftórnik")',
      },
      {
        titulo: 'O "г" de -ого e -его soa "v"',
        texto: 'Nas terminações -ого e -его (e em сего́дня), o Г se lê "v": его́ é "iivó", сего́дня é "sivódnia".',
        exemplo: 'сего́дня',
        sentido: 'hoje ("sivódnia")',
      },
      {
        titulo: '-ться e -тся soam "tsa"',
        texto: 'O final dos verbos com -ся: учи́ться se lê "uchítsa". O Ь some na fala.',
        exemplo: 'учи́ться',
        sentido: 'estudar ("uchítsa")',
      },
    ],
  },
  {
    nome: 'Exceções que aparecem todo dia',
    descricao: 'Poucas, mas em palavras muito usadas: vale decorar como estão.',
    regras: [
      {
        titulo: 'что se lê "chtó"',
        texto: 'O Ч de что ("o quê") e de чтобы soa como Ш: "chtó". Vale também para коне́чно ("kaniéchna", claro).',
        exemplo: 'что',
        sentido: 'o quê ("chtó")',
      },
      {
        titulo: 'здра́вствуйте: o primeiro "в" é mudo',
        texto: 'A saudação formal se lê "zdrástvuiti": o В depois do primeiro А não é pronunciado.',
        exemplo: 'здра́вствуйте',
        sentido: 'olá, formal ("zdrástvuiti")',
      },
    ],
  },
]

// Tira a marca de acento (o "´" combinante, U+0301) para a voz não tropeçar nela.
export const semAcento = (texto: string) => texto.replace(/́/g, '')
