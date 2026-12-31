// Os números de 1 a 100 em francês, russo e mandarim, gerados pelas REGRAS de cada língua
// (é assim que se aprende: decorar 1 a 20 e as dezenas, o resto é combinação).

// ---------- Francês ----------
// 1 a 16 têm nome próprio; 17 a 19 = dix + unidade. De 21 a 69: dezena + unidade com hífen,
// menos o 1, que leva "et" (vingt et un). 70 = 60 + 10 (soixante-dix), 80 = 4 × 20 (quatre-vingts),
// 90 = 4 × 20 + 10 (quatre-vingt-dix). O 81 e o 91 NÃO levam "et".
const FR_ATE_16 = [
  '',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
]
const FR_DEZENAS: Record<number, string> = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' }

export function frances(n: number): string {
  if (n <= 16) return FR_ATE_16[n]
  if (n < 20) return `dix-${FR_ATE_16[n - 10]}`
  if (n === 100) return 'cent'
  if (n === 80) return 'quatre-vingts' // só o 80 redondo leva "s"
  if (n > 80) return `quatre-vingt-${frances(n - 80)}`
  if (n >= 70) return n === 71 ? 'soixante et onze' : `soixante-${frances(n - 60)}`
  const dezena = FR_DEZENAS[Math.floor(n / 10)]
  const unidade = n % 10
  return unidade === 0 ? dezena : unidade === 1 ? `${dezena} et un` : `${dezena}-${FR_ATE_16[unidade]}`
}

// ---------- Russo (com acento tônico) ----------
// 11 a 19 terminam em -надцать; as dezenas são irregulares (со́рок, девяно́сто). Número composto =
// dezena + espaço + unidade (два́дцать оди́н). O acento cai em lugares diferentes: vale ouvir.
const RU_ATE_19 = [
  '',
  'оди́н',
  'два',
  'три',
  'четы́ре',
  'пять',
  'шесть',
  'семь',
  'во́семь',
  'де́вять',
  'де́сять',
  'оди́ннадцать',
  'двена́дцать',
  'трина́дцать',
  'четы́рнадцать',
  'пятна́дцать',
  'шестна́дцать',
  'семна́дцать',
  'восемна́дцать',
  'девятна́дцать',
]
const RU_DEZENAS = ['', '', 'два́дцать', 'три́дцать', 'со́рок', 'пятьдеся́т', 'шестьдеся́т', 'се́мьдесят', 'во́семьдесят', 'девяно́сто']

export function russo(n: number): string {
  if (n < 20) return RU_ATE_19[n]
  if (n === 100) return 'сто'
  const unidade = n % 10
  const dezena = RU_DEZENAS[Math.floor(n / 10)]
  return unidade === 0 ? dezena : `${dezena} ${RU_ATE_19[unidade]}`
}

// ---------- Mandarim ----------
// O mais lógico dos três: 11 = 十一 (dez-um), 20 = 二十 (dois-dez), 21 = 二十一 (dois-dez-um).
// No pinyin, o apóstrofo separa sílabas quando a seguinte começa com a/e/o: 十二 shí'èr.
const ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']
const PY = ['', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ']

export function mandarim(n: number): { hanzi: string; pinyin: string } {
  if (n === 100) return { hanzi: '一百', pinyin: 'yìbǎi' } // 一 muda para 4º tom antes de 3º tom
  if (n < 10) return { hanzi: ZH[n], pinyin: PY[n] }
  const dezena = Math.floor(n / 10)
  const unidade = n % 10
  const silabas = [...(dezena > 1 ? [PY[dezena]] : []), 'shí', ...(unidade ? [PY[unidade]] : [])]
  return {
    hanzi: (dezena > 1 ? ZH[dezena] : '') + '十' + ZH[unidade],
    pinyin: silabas.reduce((junto, s) => junto + (/^[aeoāáǎàēéěèōóǒò]/.test(s) ? "'" : '') + s),
  }
}

export const NUMEROS = Array.from({ length: 100 }, (_, i) => i + 1)
