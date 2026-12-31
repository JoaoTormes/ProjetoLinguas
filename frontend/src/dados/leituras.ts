// Textos curtos de leitura (nível A1) para a aba "Leitura" do Vocabulário. Escritos para o projeto,
// com o vocabulário do Curso A1. No russo, o acento tônico vem marcado (á), como no resto do site.
//
// glossario: cada palavra do texto (em minúsculas, sem o acento tônico) -> forma de dicionário e tradução.
// "termo" é o que vai para o vocabulário se você clicar em "Adicionar" (substantivo com artigo no francês).
// Nomes próprios (Léa, А́нна...) ficam fora do glossário e não são clicáveis.

import { LEITURAS_CHINES, NOMES_CHINES } from './leituras-chines'

// leitura: o pinyin, nos textos em chinês (aparece no cartão da palavra e vai para a nota dela).
export type Glosa = { termo: string; traducao: string; exibir?: string; leitura?: string }
export type Leitura = { titulo: string; texto: string; traducao: string; glossario: Record<string, Glosa> }

export type LinguaLeitura = 'frances' | 'russo' | 'chines'

export const LEITURAS: Record<LinguaLeitura, Leitura[]> = {
  chines: LEITURAS_CHINES,
  frances: [
    {
      titulo: 'Je m’appelle Léa',
      texto:
        "Bonjour ! Je m'appelle Léa. J'ai vingt ans et j'habite à Lyon, en France. Je suis étudiante. J'aime le café, la musique et le cinéma. Le matin, je prends le bus pour aller à l'université. Le soir, je mange avec ma famille. Mon frère s'appelle Paul. Il a seize ans et il aime le football.",
      traducao:
        'Olá! Eu me chamo Léa. Tenho vinte anos e moro em Lyon, na França. Sou estudante. Gosto de café, de música e de cinema. De manhã, pego o ônibus para ir à universidade. À noite, janto com a minha família. Meu irmão se chama Paul. Ele tem dezesseis anos e gosta de futebol.',
      glossario: {
        bonjour: { termo: 'bonjour', traducao: 'bom dia, olá' },
        je: { termo: 'je', traducao: 'eu' },
        "m'appelle": { termo: "s'appeler", traducao: 'me chamo (verbo chamar-se)' },
        "j'ai": { termo: 'avoir', traducao: 'eu tenho (verbo ter)' },
        vingt: { termo: 'vingt', traducao: 'vinte' },
        ans: { termo: 'un an', traducao: 'anos (um ano)' },
        et: { termo: 'et', traducao: 'e' },
        "j'habite": { termo: 'habiter', traducao: 'eu moro (verbo morar)' },
        à: { termo: 'à', traducao: 'em, a, para' },
        en: { termo: 'en', traducao: 'em, na (com países femininos)' },
        france: { termo: 'la France', traducao: 'a França' },
        suis: { termo: 'être', traducao: 'sou, estou (verbo ser/estar)' },
        étudiante: { termo: "l'étudiante", traducao: 'a estudante' },
        "j'aime": { termo: 'aimer', traducao: 'eu gosto, eu amo (verbo gostar)' },
        le: { termo: 'le', traducao: 'o (artigo masculino)' },
        la: { termo: 'la', traducao: 'a (artigo feminino)' },
        café: { termo: 'le café', traducao: 'o café' },
        musique: { termo: 'la musique', traducao: 'a música' },
        cinéma: { termo: 'le cinéma', traducao: 'o cinema' },
        matin: { termo: 'le matin', traducao: 'a manhã (le matin = de manhã)' },
        prends: { termo: 'prendre', traducao: 'pego, tomo (verbo pegar)' },
        bus: { termo: 'le bus', traducao: 'o ônibus' },
        pour: { termo: 'pour', traducao: 'para' },
        aller: { termo: 'aller', traducao: 'ir' },
        "l'université": { termo: "l'université", traducao: 'a universidade' },
        soir: { termo: 'le soir', traducao: 'a noite (le soir = à noite)' },
        mange: { termo: 'manger', traducao: 'como (verbo comer)' },
        avec: { termo: 'avec', traducao: 'com' },
        ma: { termo: 'ma', traducao: 'minha' },
        famille: { termo: 'la famille', traducao: 'a família' },
        mon: { termo: 'mon', traducao: 'meu' },
        frère: { termo: 'le frère', traducao: 'o irmão' },
        "s'appelle": { termo: "s'appeler", traducao: 'se chama (verbo chamar-se)' },
        il: { termo: 'il', traducao: 'ele' },
        a: { termo: 'avoir', traducao: 'tem (verbo ter)' },
        seize: { termo: 'seize', traducao: 'dezesseis' },
        aime: { termo: 'aimer', traducao: 'gosta (verbo gostar)' },
        football: { termo: 'le football', traducao: 'o futebol' },
      },
    },
    {
      titulo: 'Au café',
      texto:
        "Aujourd'hui, il fait beau. Paul et Léa sont au café. Paul prend un croissant et un café au lait. Léa veut un thé et une tarte aux pommes. Le serveur est très sympa. « L'addition, s'il vous plaît ! » Ça fait huit euros. Léa paie et ils vont au parc.",
      traducao:
        'Hoje faz tempo bom. Paul e Léa estão no café. Paul pede um croissant e um café com leite. Léa quer um chá e uma torta de maçã. O garçom é muito simpático. "A conta, por favor!" Dá oito euros. Léa paga e eles vão ao parque.',
      glossario: {
        "aujourd'hui": { termo: "aujourd'hui", traducao: 'hoje' },
        il: { termo: 'il', traducao: 'ele; também o "sujeito" de expressões de tempo' },
        fait: { termo: 'faire', traducao: 'faz (verbo fazer)' },
        beau: { termo: 'beau', traducao: 'bonito; il fait beau = faz tempo bom' },
        et: { termo: 'et', traducao: 'e' },
        sont: { termo: 'être', traducao: 'são, estão (verbo ser/estar)' },
        au: { termo: 'au', traducao: 'no, ao (à + le)' },
        café: { termo: 'le café', traducao: 'o café (bebida e lugar)' },
        prend: { termo: 'prendre', traducao: 'pega, pede (verbo pegar)' },
        un: { termo: 'un', traducao: 'um' },
        croissant: { termo: 'le croissant', traducao: 'o croissant' },
        lait: { termo: 'le lait', traducao: 'o leite (café au lait = café com leite)' },
        veut: { termo: 'vouloir', traducao: 'quer (verbo querer)' },
        thé: { termo: 'le thé', traducao: 'o chá' },
        une: { termo: 'une', traducao: 'uma' },
        tarte: { termo: 'la tarte', traducao: 'a torta' },
        aux: { termo: 'aux', traducao: 'de, com (à + les)' },
        pommes: { termo: 'la pomme', traducao: 'maçãs (la pomme = a maçã)' },
        le: { termo: 'le', traducao: 'o (artigo masculino)' },
        serveur: { termo: 'le serveur', traducao: 'o garçom' },
        est: { termo: 'être', traducao: 'é, está (verbo ser/estar)' },
        très: { termo: 'très', traducao: 'muito' },
        sympa: { termo: 'sympa', traducao: 'simpático, legal' },
        "l'addition": { termo: "l'addition", traducao: 'a conta (no restaurante)' },
        "s'il": { termo: "s'il vous plaît", traducao: "por favor (s'il vous plaît)" },
        vous: { termo: 'vous', traducao: 'você, o senhor (formal); vocês' },
        plaît: { termo: "s'il vous plaît", traducao: "por favor (s'il vous plaît)" },
        ça: { termo: 'ça', traducao: 'isso; ça fait = dá, custa' },
        huit: { termo: 'huit', traducao: 'oito' },
        euros: { termo: "l'euro", traducao: 'euros' },
        paie: { termo: 'payer', traducao: 'paga (verbo pagar)' },
        ils: { termo: 'ils', traducao: 'eles' },
        vont: { termo: 'aller', traducao: 'vão (verbo ir)' },
        parc: { termo: 'le parc', traducao: 'o parque' },
      },
    },
    {
      titulo: 'Mon appartement',
      texto:
        "J'habite dans un petit appartement. Il y a une cuisine, une salle de bain et deux chambres. Dans ma chambre, il y a un lit, une table et une grande fenêtre. Le week-end, je lis un livre ou je regarde un film. J'aime mon appartement, mais je préfère la plage !",
      traducao:
        'Moro num apartamento pequeno. Tem uma cozinha, um banheiro e dois quartos. No meu quarto, tem uma cama, uma mesa e uma janela grande. No fim de semana, leio um livro ou vejo um filme. Gosto do meu apartamento, mas prefiro a praia!',
      glossario: {
        "j'habite": { termo: 'habiter', traducao: 'eu moro (verbo morar)' },
        dans: { termo: 'dans', traducao: 'em, dentro de' },
        un: { termo: 'un', traducao: 'um' },
        petit: { termo: 'petit', traducao: 'pequeno' },
        appartement: { termo: "l'appartement", traducao: 'o apartamento' },
        il: { termo: 'il y a', traducao: 'il y a = há, tem' },
        y: { termo: 'il y a', traducao: 'il y a = há, tem' },
        a: { termo: 'il y a', traducao: 'il y a = há, tem' },
        une: { termo: 'une', traducao: 'uma' },
        cuisine: { termo: 'la cuisine', traducao: 'a cozinha' },
        salle: { termo: 'la salle de bain', traducao: 'o banheiro (salle de bain)' },
        de: { termo: 'de', traducao: 'de' },
        bain: { termo: 'la salle de bain', traducao: 'o banheiro (salle de bain)' },
        et: { termo: 'et', traducao: 'e' },
        deux: { termo: 'deux', traducao: 'dois' },
        chambres: { termo: 'la chambre', traducao: 'quartos (la chambre = o quarto)' },
        ma: { termo: 'ma', traducao: 'minha' },
        chambre: { termo: 'la chambre', traducao: 'o quarto' },
        lit: { termo: 'le lit', traducao: 'a cama' },
        table: { termo: 'la table', traducao: 'a mesa' },
        grande: { termo: 'grand', traducao: 'grande' },
        fenêtre: { termo: 'la fenêtre', traducao: 'a janela' },
        le: { termo: 'le', traducao: 'o (artigo masculino)' },
        'week-end': { termo: 'le week-end', traducao: 'o fim de semana' },
        je: { termo: 'je', traducao: 'eu' },
        lis: { termo: 'lire', traducao: 'leio (verbo ler)' },
        livre: { termo: 'le livre', traducao: 'o livro' },
        ou: { termo: 'ou', traducao: 'ou' },
        regarde: { termo: 'regarder', traducao: 'vejo, assisto (verbo olhar/assistir)' },
        film: { termo: 'le film', traducao: 'o filme' },
        "j'aime": { termo: 'aimer', traducao: 'eu gosto (verbo gostar)' },
        mon: { termo: 'mon', traducao: 'meu' },
        mais: { termo: 'mais', traducao: 'mas' },
        préfère: { termo: 'préférer', traducao: 'prefiro (verbo preferir)' },
        la: { termo: 'la', traducao: 'a (artigo feminino)' },
        plage: { termo: 'la plage', traducao: 'a praia' },
      },
    },
  ],
  russo: [
    {
      titulo: 'Меня́ зову́т А́нна',
      texto:
        'Приве́т! Меня́ зову́т А́нна. Мне два́дцать лет. Я живу́ в Москве́. Я студе́нтка. Я люблю́ чита́ть кни́ги и пить чай. У меня́ есть брат. Его́ зову́т Ива́н. Он рабо́тает в ба́нке. Ве́чером мы у́жинаем до́ма.',
      traducao:
        'Oi! Eu me chamo Anna. Tenho vinte anos. Moro em Moscou. Sou estudante. Gosto de ler livros e de tomar chá. Tenho um irmão. Ele se chama Ivan. Ele trabalha num banco. À noite, jantamos em casa.',
      glossario: {
        привет: { termo: 'привет', exibir: 'приве́т', traducao: 'oi' },
        меня: { termo: 'меня', exibir: 'меня́', traducao: 'me, a mim (меня зовут = eu me chamo)' },
        зовут: { termo: 'звать', exibir: 'зову́т', traducao: 'chamam (меня зовут = eu me chamo)' },
        мне: { termo: 'мне', exibir: 'мне', traducao: 'para mim (мне 20 лет = tenho 20 anos)' },
        двадцать: { termo: 'двадцать', exibir: 'два́дцать', traducao: 'vinte' },
        лет: { termo: 'год', exibir: 'лет', traducao: 'anos (forma de "год" depois de números)' },
        я: { termo: 'я', exibir: 'я', traducao: 'eu' },
        живу: { termo: 'жить', exibir: 'живу́', traducao: 'moro, vivo (verbo жить)' },
        в: { termo: 'в', exibir: 'в', traducao: 'em' },
        москве: { termo: 'Москва', exibir: 'Москве́', traducao: 'Moscou (в Москве = em Moscou)' },
        студентка: { termo: 'студентка', exibir: 'студе́нтка', traducao: 'a estudante (mulher)' },
        люблю: { termo: 'любить', exibir: 'люблю́', traducao: 'gosto, amo (verbo любить)' },
        читать: { termo: 'читать', exibir: 'чита́ть', traducao: 'ler' },
        книги: { termo: 'книга', exibir: 'кни́ги', traducao: 'livros (книга = o livro)' },
        и: { termo: 'и', exibir: 'и', traducao: 'e' },
        пить: { termo: 'пить', exibir: 'пить', traducao: 'beber, tomar' },
        чай: { termo: 'чай', exibir: 'чай', traducao: 'o chá' },
        у: { termo: 'у', exibir: 'у', traducao: 'com, junto de (у меня есть = eu tenho)' },
        есть: { termo: 'есть', exibir: 'есть', traducao: 'há, existe (у меня есть = eu tenho)' },
        брат: { termo: 'брат', exibir: 'брат', traducao: 'o irmão' },
        его: { termo: 'его', exibir: 'его́', traducao: 'o, a ele (lê-se "iivó")' },
        он: { termo: 'он', exibir: 'он', traducao: 'ele' },
        работает: { termo: 'работать', exibir: 'рабо́тает', traducao: 'trabalha (verbo работать)' },
        банке: { termo: 'банк', exibir: 'ба́нке', traducao: 'banco (в банке = no banco)' },
        вечером: { termo: 'вечером', exibir: 'ве́чером', traducao: 'à noite, no fim do dia' },
        мы: { termo: 'мы', exibir: 'мы', traducao: 'nós' },
        ужинаем: { termo: 'ужинать', exibir: 'у́жинаем', traducao: 'jantamos (verbo ужинать)' },
        дома: { termo: 'дома', exibir: 'до́ма', traducao: 'em casa' },
      },
    },
    {
      titulo: 'В кафе́',
      texto:
        'Сего́дня хоро́шая пого́да. А́нна и Ива́н в кафе́. Ива́н хо́чет ко́фе и бутербро́д. А́нна берёт чай и торт. Официа́нт о́чень ми́лый. Пото́м они́ гуля́ют в па́рке.',
      traducao:
        'Hoje o tempo está bom. Anna e Ivan estão no café. Ivan quer um café e um sanduíche. Anna pede chá e bolo. O garçom é muito simpático. Depois eles passeiam no parque.',
      glossario: {
        сегодня: { termo: 'сегодня', exibir: 'сего́дня', traducao: 'hoje (lê-se "sivódnia")' },
        хорошая: { termo: 'хороший', exibir: 'хоро́шая', traducao: 'boa (хороший = bom)' },
        погода: { termo: 'погода', exibir: 'пого́да', traducao: 'o tempo (clima)' },
        и: { termo: 'и', exibir: 'и', traducao: 'e' },
        в: { termo: 'в', exibir: 'в', traducao: 'em' },
        кафе: { termo: 'кафе', exibir: 'кафе́', traducao: 'o café (lugar)' },
        хочет: { termo: 'хотеть', exibir: 'хо́чет', traducao: 'quer (verbo хотеть)' },
        кофе: { termo: 'кофе', exibir: 'ко́фе', traducao: 'o café (bebida; masculino)' },
        бутерброд: { termo: 'бутерброд', exibir: 'бутербро́д', traducao: 'o sanduíche' },
        берёт: { termo: 'брать', exibir: 'берёт', traducao: 'pega, pede (verbo брать)' },
        чай: { termo: 'чай', exibir: 'чай', traducao: 'o chá' },
        торт: { termo: 'торт', exibir: 'торт', traducao: 'o bolo' },
        официант: { termo: 'официант', exibir: 'официа́нт', traducao: 'o garçom' },
        очень: { termo: 'очень', exibir: 'о́чень', traducao: 'muito' },
        милый: { termo: 'милый', exibir: 'ми́лый', traducao: 'simpático, gentil' },
        потом: { termo: 'потом', exibir: 'пото́м', traducao: 'depois' },
        они: { termo: 'они', exibir: 'они́', traducao: 'eles, elas' },
        гуляют: { termo: 'гулять', exibir: 'гуля́ют', traducao: 'passeiam (verbo гулять)' },
        парке: { termo: 'парк', exibir: 'па́рке', traducao: 'parque (в парке = no parque)' },
      },
    },
    {
      titulo: 'Моя́ кварти́ра',
      texto:
        'Я живу́ в ма́ленькой кварти́ре. Там есть ку́хня, ва́нная и одна́ ко́мната. В ко́мнате есть крова́ть, стол и стул. Окно́ большо́е. Ве́чером я смотрю́ фильм и́ли чита́ю. Я о́чень люблю́ свою́ кварти́ру.',
      traducao:
        'Moro num apartamento pequeno. Lá tem uma cozinha, um banheiro e um quarto. No quarto tem uma cama, uma mesa e uma cadeira. A janela é grande. À noite, vejo um filme ou leio. Gosto muito do meu apartamento.',
      glossario: {
        я: { termo: 'я', exibir: 'я', traducao: 'eu' },
        живу: { termo: 'жить', exibir: 'живу́', traducao: 'moro, vivo (verbo жить)' },
        в: { termo: 'в', exibir: 'в', traducao: 'em' },
        маленькой: { termo: 'маленький', exibir: 'ма́ленькой', traducao: 'pequena (маленький = pequeno)' },
        квартире: { termo: 'квартира', exibir: 'кварти́ре', traducao: 'apartamento (в квартире = no apartamento)' },
        там: { termo: 'там', exibir: 'там', traducao: 'lá, ali' },
        есть: { termo: 'есть', exibir: 'есть', traducao: 'há, tem' },
        кухня: { termo: 'кухня', exibir: 'ку́хня', traducao: 'a cozinha' },
        ванная: { termo: 'ванная', exibir: 'ва́нная', traducao: 'o banheiro' },
        и: { termo: 'и', exibir: 'и', traducao: 'e' },
        одна: { termo: 'один', exibir: 'одна́', traducao: 'uma (один = um)' },
        комната: { termo: 'комната', exibir: 'ко́мната', traducao: 'o quarto, o cômodo' },
        комнате: { termo: 'комната', exibir: 'ко́мнате', traducao: 'quarto (в комнате = no quarto)' },
        кровать: { termo: 'кровать', exibir: 'крова́ть', traducao: 'a cama' },
        стол: { termo: 'стол', exibir: 'стол', traducao: 'a mesa' },
        стул: { termo: 'стул', exibir: 'стул', traducao: 'a cadeira' },
        окно: { termo: 'окно', exibir: 'окно́', traducao: 'a janela' },
        большое: { termo: 'большой', exibir: 'большо́е', traducao: 'grande (большой)' },
        вечером: { termo: 'вечером', exibir: 'ве́чером', traducao: 'à noite, no fim do dia' },
        смотрю: { termo: 'смотреть', exibir: 'смотрю́', traducao: 'vejo, assisto (verbo смотреть)' },
        фильм: { termo: 'фильм', exibir: 'фильм', traducao: 'o filme' },
        или: { termo: 'или', exibir: 'и́ли', traducao: 'ou' },
        читаю: { termo: 'читать', exibir: 'чита́ю', traducao: 'leio (verbo читать)' },
        очень: { termo: 'очень', exibir: 'о́чень', traducao: 'muito' },
        люблю: { termo: 'любить', exibir: 'люблю́', traducao: 'gosto, amo (verbo любить)' },
        свою: { termo: 'свой', exibir: 'свою́', traducao: 'meu, seu (o próprio: свой)' },
        квартиру: { termo: 'квартира', exibir: 'кварти́ру', traducao: 'apartamento (o objeto do verbo)' },
      },
    },
  ],
}

// Nomes próprios: aparecem nos textos, mas não são clicáveis.
export const NOMES = new Set(['léa', 'paul', 'lyon', 'анна', 'иван', ...NOMES_CHINES])

// Quebra o texto em pedaços: palavras (letras, apóstrofo, hífen e o acento tônico) e o resto (espaço, pontuação).
// chave: a palavra em minúsculas e sem o acento tônico, para procurar no glossário.
export function pedacos(texto: string, glossario?: Record<string, Glosa>, nomes?: Set<string>): { texto: string; chave: string | null }[] {
  if (glossario && /\p{Script=Han}/u.test(texto)) return pedacosChines(texto, glossario, nomes ?? new Set())
  return (texto.match(/[\p{L}\u0301'’-]+|[^\p{L}\u0301'’-]+/gu) ?? []).map((p) => ({
    texto: p,
    chave: /\p{L}/u.test(p)
      ? p
          .toLowerCase()
          .replace(/\u0301/g, '')
          .replace(/’/g, "'")
      : null,
  }))
}

// Monta a frase de exemplo: o trecho entre os sinais de fim de frase (. ! ? e os do chinês) que contém
// a palavra clicada, com a palavra marcada por **. Recebe os pedaços do texto e a posição da palavra.
export function fraseDe(pedacos: { texto: string }[], posicao: number): string {
  const fim = (t: string) => /[.!?。！？]/.test(t)
  let inicio = posicao
  while (inicio > 0 && !fim(pedacos[inicio - 1].texto)) inicio--
  let ultimo = posicao
  while (ultimo < pedacos.length - 1 && !fim(pedacos[ultimo].texto)) ultimo++
  const partes = pedacos.slice(inicio, ultimo + 1).map((p, i) => (inicio + i === posicao ? `**${p.texto}**` : p.texto))
  // O pedaço do fim pode trazer o começo da próxima frase (". Je"): corta depois do sinal.
  const frase = partes
    .join('')
    .replace(/([.!?。！？]).*$/s, '$1')
    .trim()
  return frase.length <= 300 ? frase : ''
}

// O chinês não tem espaço entre as palavras. Em cada caractere, procura no glossário (e nos nomes) a palavra
// MAIS LONGA que começa ali (até 4 caracteres): em 好吃, pega 好吃 e não só 好. Se nada bate, o caractere
// fica sozinho. Pontuação e números (o que não é hanzi) viram pedaços sem chave.
const MAIOR_PALAVRA = 4

function pedacosChines(texto: string, glossario: Record<string, Glosa>, nomes: Set<string>) {
  const saida: { texto: string; chave: string | null }[] = []
  let i = 0
  while (i < texto.length) {
    if (!/\p{Script=Han}/u.test(texto[i])) {
      let fim = i
      while (fim < texto.length && !/\p{Script=Han}/u.test(texto[fim])) fim++
      saida.push({ texto: texto.slice(i, fim), chave: null })
      i = fim
      continue
    }
    let tamanho = MAIOR_PALAVRA
    while (tamanho > 1 && !(glossario[texto.slice(i, i + tamanho)] || nomes.has(texto.slice(i, i + tamanho)))) tamanho--
    const palavra = texto.slice(i, i + tamanho)
    saida.push({ texto: palavra, chave: palavra })
    i += tamanho
  }
  return saida
}
