// Dados fixos para estudar a pronúncia e a escrita do chinês (não mudam, então não precisam de banco).
// "som": o hanzi que a voz do navegador vai ler. Ela não sabe ler pinyin escrito em letras latinas,
// por isso cada quadradinho toca um caractere de exemplo com aquele som (escolhidos com uma leitura só).

export type Tom = { numero: number; nome: string; dica: string; pinyin: string; som: string; sentido: string; curva: string }

// curva: pontos do desenho do tom numa escala de 1 (grave) a 5 (agudo), como nos livros de chinês.
export const TONS: Tom[] = [
  { numero: 1, nome: '1º tom', dica: 'alto e reto, como cantar uma nota', pinyin: 'mā', som: '妈', sentido: 'mãe', curva: '5 5' },
  { numero: 2, nome: '2º tom', dica: 'sobe, como quem pergunta "hein?"', pinyin: 'má', som: '麻', sentido: 'cânhamo', curva: '3 5' },
  { numero: 3, nome: '3º tom', dica: 'desce e volta a subir', pinyin: 'mǎ', som: '马', sentido: 'cavalo', curva: '2 1 4' },
  { numero: 4, nome: '4º tom', dica: 'cai forte, como uma ordem: "não!"', pinyin: 'mà', som: '骂', sentido: 'xingar', curva: '5 1' },
  { numero: 0, nome: 'neutro', dica: 'curto e leve, sem marca', pinyin: 'ma', som: '吗', sentido: '(partícula de pergunta)', curva: '' },
]

export type Som = { pinyin: string; som: string; exemplo: string; dica?: string }
export type Grupo = { nome: string; sons: Som[] }

// As iniciais (começo da sílaba), agrupadas por onde a boca produz o som.
// As dicas comparam com o português do Brasil: são aproximações, o ouvido é quem manda.
export const INICIAIS: Grupo[] = [
  {
    nome: 'Lábios',
    sons: [
      { pinyin: 'b', som: '爸', exemplo: 'bà', dica: '"p" sem sopro' },
      { pinyin: 'p', som: '怕', exemplo: 'pà', dica: '"p" com sopro forte' },
      { pinyin: 'm', som: '妈', exemplo: 'mā', dica: 'como "m"' },
      { pinyin: 'f', som: '发', exemplo: 'fā', dica: 'como "f"' },
    ],
  },
  {
    nome: 'Ponta da língua',
    sons: [
      { pinyin: 'd', som: '大', exemplo: 'dà', dica: '"t" sem sopro' },
      { pinyin: 't', som: '他', exemplo: 'tā', dica: '"t" com sopro forte' },
      { pinyin: 'n', som: '拿', exemplo: 'ná', dica: 'como "n"' },
      { pinyin: 'l', som: '拉', exemplo: 'lā', dica: 'como "l" de "lá"' },
    ],
  },
  {
    nome: 'Fundo da boca',
    sons: [
      { pinyin: 'g', som: '哥', exemplo: 'gē', dica: '"k" sem sopro' },
      { pinyin: 'k', som: '课', exemplo: 'kè', dica: '"k" com sopro forte' },
      { pinyin: 'h', som: '喝', exemplo: 'hē', dica: 'como o "rr" de "carro"' },
    ],
  },
  {
    nome: 'Língua no céu da boca',
    sons: [
      { pinyin: 'j', som: '鸡', exemplo: 'jī', dica: '"dj" de "Djavan", língua baixa' },
      { pinyin: 'q', som: '七', exemplo: 'qī', dica: '"tch" com sopro' },
      { pinyin: 'x', som: '西', exemplo: 'xī', dica: '"x" de "xícara", bem suave' },
    ],
  },
  {
    nome: 'Língua enrolada para trás',
    sons: [
      { pinyin: 'zh', som: '知', exemplo: 'zhī', dica: '"dj" com a língua enrolada' },
      { pinyin: 'ch', som: '吃', exemplo: 'chī', dica: '"tch" com a língua enrolada e sopro' },
      { pinyin: 'sh', som: '师', exemplo: 'shī', dica: '"ch" de "chuva" com a língua enrolada' },
      { pinyin: 'r', som: '日', exemplo: 'rì', dica: 'entre o "j" e o "r" do inglês' },
    ],
  },
  {
    nome: 'Língua nos dentes',
    sons: [
      { pinyin: 'z', som: '资', exemplo: 'zī', dica: '"dz", como em "pizza" falado rápido' },
      { pinyin: 'c', som: '次', exemplo: 'cì', dica: '"ts" com sopro' },
      { pinyin: 's', som: '四', exemplo: 'sì', dica: 'como "s"' },
    ],
  },
]

// As finais (o resto da sílaba). Sozinhas, várias se escrevem com y- ou w- na frente (ie -> yě).
export const FINAIS: Grupo[] = [
  {
    nome: 'Simples',
    sons: [
      { pinyin: 'a', som: '啊', exemplo: 'ā', dica: 'como "á"' },
      { pinyin: 'o', som: '哦', exemplo: 'ó', dica: '"ô" com um "u" no começo: "uô"' },
      { pinyin: 'e', som: '饿', exemplo: 'è', dica: '"â" lá no fundo da garganta' },
      { pinyin: 'i', som: '衣', exemplo: 'yī', dica: 'como "i"' },
      { pinyin: 'u', som: '乌', exemplo: 'wū', dica: 'como "u"' },
      { pinyin: 'ü', som: '鱼', exemplo: 'yú', dica: 'diga "i" com os lábios de "u"' },
      { pinyin: 'er', som: '二', exemplo: 'èr', dica: '"âr" com a língua enrolada' },
    ],
  },
  {
    nome: 'Ditongos',
    sons: [
      { pinyin: 'ai', som: '爱', exemplo: 'ài', dica: 'como "ai"' },
      { pinyin: 'ei', som: '黑', exemplo: 'hēi', dica: 'como "ei"' },
      { pinyin: 'ao', som: '奥', exemplo: 'ào', dica: 'como "au"' },
      { pinyin: 'ou', som: '欧', exemplo: 'ōu', dica: 'como "ou" de "outro"' },
    ],
  },
  {
    nome: 'Com n / ng',
    sons: [
      { pinyin: 'an', som: '安', exemplo: 'ān', dica: '"an" com o "n" bem marcado' },
      { pinyin: 'en', som: '恩', exemplo: 'ēn', dica: '"ân" com o "n" marcado' },
      { pinyin: 'ang', som: '昂', exemplo: 'áng', dica: '"ã" nasal, do fundo' },
      { pinyin: 'eng', som: '冷', exemplo: 'lěng', dica: '"ân" nasal, do fundo' },
      { pinyin: 'ong', som: '东', exemplo: 'dōng', dica: 'soa "ung"' },
      { pinyin: 'in', som: '因', exemplo: 'yīn', dica: '"in" com o "n" marcado' },
      { pinyin: 'ing', som: '英', exemplo: 'yīng', dica: '"in" nasal, do fundo' },
    ],
  },
  {
    nome: 'Começando com i',
    sons: [
      { pinyin: 'ia', som: '呀', exemplo: 'yā' },
      { pinyin: 'ie', som: '也', exemplo: 'yě', dica: 'soa "iê"' },
      { pinyin: 'iao', som: '要', exemplo: 'yào' },
      { pinyin: 'iu', som: '有', exemplo: 'yǒu', dica: 'soa "iôu"' },
      { pinyin: 'ian', som: '烟', exemplo: 'yān', dica: 'soa "ién", não "ian"' },
      { pinyin: 'iang', som: '样', exemplo: 'yàng' },
      { pinyin: 'iong', som: '用', exemplo: 'yòng', dica: 'soa "iung"' },
    ],
  },
  {
    nome: 'Começando com u',
    sons: [
      { pinyin: 'ua', som: '挖', exemplo: 'wā' },
      { pinyin: 'uo', som: '我', exemplo: 'wǒ', dica: 'soa "uô"' },
      { pinyin: 'uai', som: '外', exemplo: 'wài' },
      { pinyin: 'ui', som: '为', exemplo: 'wèi', dica: 'soa "uêi"' },
      { pinyin: 'uan', som: '晚', exemplo: 'wǎn' },
      { pinyin: 'un', som: '问', exemplo: 'wèn', dica: 'soa "uân"' },
      { pinyin: 'uang', som: '王', exemplo: 'wáng' },
    ],
  },
  {
    nome: 'Começando com ü',
    sons: [
      { pinyin: 'üe', som: '月', exemplo: 'yuè', dica: '"ü" + "ê"' },
      { pinyin: 'üan', som: '远', exemplo: 'yuǎn', dica: '"ü" + "én"' },
      { pinyin: 'ün', som: '云', exemplo: 'yún', dica: '"ü" + "n"' },
    ],
  },
]

// Radicais: "peças" que se repetem dentro dos hanzi e costumam dar uma pista do sentido.
// variante: a forma "espremida" que a peça ganha quando fica do lado esquerdo (亻, 氵...).
// exemplos: hanzi (do HSK 1 sempre que possível) em que a peça aparece.
export type Radical = { forma: string; variante?: string; pinyin: string; sentido: string; exemplos: string[] }

export const RADICAIS: Radical[] = [
  { forma: '人', variante: '亻', pinyin: 'rén', sentido: 'pessoa', exemplos: ['你', '他', '们', '住'] },
  { forma: '口', pinyin: 'kǒu', sentido: 'boca', exemplos: ['吃', '喝', '吗', '叫'] },
  { forma: '女', pinyin: 'nǚ', sentido: 'mulher', exemplos: ['妈', '好', '她', '姐'] },
  { forma: '水', variante: '氵', pinyin: 'shuǐ', sentido: 'água', exemplos: ['没', '汉', '漂', '河'] },
  { forma: '言', variante: '讠', pinyin: 'yán', sentido: 'fala, palavra', exemplos: ['说', '话', '谁', '谢'] },
  { forma: '心', variante: '忄', pinyin: 'xīn', sentido: 'coração, sentimento', exemplos: ['想', '您', '怎', '忙'] },
  { forma: '手', variante: '扌', pinyin: 'shǒu', sentido: 'mão', exemplos: ['打', '找', '拿'] },
  { forma: '木', pinyin: 'mù', sentido: 'árvore, madeira', exemplos: ['杯', '椅', '桌', '本'] },
  { forma: '日', pinyin: 'rì', sentido: 'sol, dia', exemplos: ['明', '昨', '时', '是'] },
  { forma: '月', pinyin: 'yuè', sentido: 'lua (e também corpo)', exemplos: ['朋', '有', '服'] },
  { forma: '火', variante: '灬', pinyin: 'huǒ', sentido: 'fogo', exemplos: ['热', '点'] },
  { forma: '土', pinyin: 'tǔ', sentido: 'terra', exemplos: ['在', '坐', '地'] },
  { forma: '门', pinyin: 'mén', sentido: 'porta', exemplos: ['问', '间'] },
  { forma: '金', variante: '钅', pinyin: 'jīn', sentido: 'metal, ouro', exemplos: ['钱', '钟'] },
  { forma: '食', variante: '饣', pinyin: 'shí', sentido: 'comida', exemplos: ['饭', '馆', '饿'] },
  { forma: '宀', pinyin: 'mián', sentido: 'teto, casa', exemplos: ['家', '字'] },
  { forma: '目', pinyin: 'mù', sentido: 'olho', exemplos: ['看', '睡', '眼'] },
  { forma: '大', pinyin: 'dà', sentido: 'grande (uma pessoa de braços abertos)', exemplos: ['天', '太'] },
]
