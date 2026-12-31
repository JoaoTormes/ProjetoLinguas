// Diálogos extras para o modo Escuta (somam-se aos 4 diálogos do Curso A1 de cada idioma).
// Escritos para o projeto, no mesmo formato das falas do curso. No russo, o acento tônico vem marcado.

import type { Fala } from '../api'

export type DialogoEscuta = { titulo: string; falas: Fala[] }

// Atalho para escrever as falas: [quem, é você?, texto, tradução].
const falas = (linhas: [string, boolean, string, string][]): Fala[] =>
  linhas.map(([quem, voce, texto, traducao]) => ({ quem, voce, texto, traducao, som: '' }))

export const ESCUTA_EXTRA: Record<'frances' | 'russo', DialogoEscuta[]> = {
  frances: [
    {
      titulo: 'pedindo no café',
      falas: falas([
        ['Serveur', false, "Bonjour ! Qu'est-ce que vous prenez ?", 'Bom dia! O que vai querer?'],
        ['Vous', true, "Un café au lait et un croissant, s'il vous plaît.", 'Um café com leite e um croissant, por favor.'],
        ['Serveur', false, 'Sur place ou à emporter ?', 'Para comer aqui ou para levar?'],
        ['Vous', true, "Sur place. C'est combien ?", 'Aqui. Quanto é?'],
        ['Serveur', false, 'Ça fait quatre euros soixante-dix.', 'Dá quatro euros e setenta.'],
        ['Vous', true, 'Voilà. Merci !', 'Aqui está. Obrigado!'],
      ]),
    },
    {
      titulo: 'comprando passagem de trem',
      falas: falas([
        ['Vous', true, "Bonjour, un billet pour Paris, s'il vous plaît.", 'Bom dia, uma passagem para Paris, por favor.'],
        ['Employée', false, "Pour aujourd'hui ?", 'Para hoje?'],
        ['Vous', true, 'Oui, pour le train de midi.', 'Sim, para o trem do meio-dia.'],
        ['Employée', false, 'Aller simple ou aller-retour ?', 'Só ida ou ida e volta?'],
        ['Vous', true, "Aller-retour, s'il vous plaît.", 'Ida e volta, por favor.'],
        ['Employée', false, 'Quatre-vingts euros. Le train part de la voie trois.', 'Oitenta euros. O trem sai da plataforma três.'],
      ]),
    },
    {
      titulo: 'na farmácia',
      falas: falas([
        ['Pharmacien', false, 'Bonjour, je peux vous aider ?', 'Bom dia, posso ajudar?'],
        ['Vous', true, "Oui, j'ai mal à la tête depuis hier.", 'Sim, estou com dor de cabeça desde ontem.'],
        ['Pharmacien', false, 'Vous avez de la fièvre ?', 'Está com febre?'],
        ['Vous', true, 'Non, je suis juste fatigué.', 'Não, só estou cansado.'],
        ['Pharmacien', false, 'Prenez ce médicament trois fois par jour.', 'Tome este remédio três vezes por dia.'],
      ]),
    },
    {
      titulo: 'combinando um jantar por telefone',
      falas: falas([
        ['Paul', false, "Allô, c'est Paul. Tu es où ?", 'Alô, é o Paul. Onde você está?'],
        ['Vous', true, 'Je suis à la maison. Pourquoi ?', 'Estou em casa. Por quê?'],
        ['Paul', false, 'On mange ensemble ce soir ?', 'Vamos jantar juntos hoje à noite?'],
        ['Vous', true, 'Bonne idée ! À quelle heure ?', 'Boa ideia! A que horas?'],
        ['Paul', false, 'À huit heures, au restaurant italien.', 'Às oito, no restaurante italiano.'],
        ['Vous', true, 'Parfait, à ce soir !', 'Perfeito, até a noite!'],
      ]),
    },
  ],
  russo: [
    {
      titulo: 'pedindo no café',
      falas: falas([
        ['Официа́нт', false, 'Здра́вствуйте! Что бу́дете зака́зывать?', 'Olá! O que vai pedir?'],
        ['Вы', true, 'Ко́фе с молоко́м и блины́, пожа́луйста.', 'Café com leite e blinis, por favor.'],
        ['Официа́нт', false, 'Здесь и́ли с собо́й?', 'Para comer aqui ou para levar?'],
        ['Вы', true, 'Здесь. Ско́лько э́то сто́ит?', 'Aqui. Quanto custa?'],
        ['Официа́нт', false, 'Четы́реста рубле́й.', 'Quatrocentos rublos.'],
        ['Вы', true, 'Вот, пожа́луйста. Спаси́бо!', 'Aqui está. Obrigado!'],
      ]),
    },
    {
      titulo: 'comprando passagem de trem',
      falas: falas([
        ['Вы', true, 'Здра́вствуйте! Оди́н биле́т до Петербу́рга, пожа́луйста.', 'Olá! Uma passagem para São Petersburgo, por favor.'],
        ['Касси́р', false, 'На сего́дня?', 'Para hoje?'],
        ['Вы', true, 'Да, на по́езд в два часа́.', 'Sim, para o trem das duas.'],
        ['Касси́р', false, 'В оди́н коне́ц и́ли туда́ и обра́тно?', 'Só ida ou ida e volta?'],
        ['Вы', true, 'Туда́ и обра́тно.', 'Ida e volta.'],
        ['Касси́р', false, 'Шесть ты́сяч рубле́й. По́езд отхо́дит с тре́тьего пути́.', 'Seis mil rublos. O trem sai da plataforma três.'],
      ]),
    },
    {
      titulo: 'na farmácia',
      falas: falas([
        ['Фармаце́вт', false, 'Здра́вствуйте! Чем могу́ помо́чь?', 'Olá! Em que posso ajudar?'],
        ['Вы', true, 'У меня́ с утра́ боли́т голова́.', 'Estou com dor de cabeça desde a manhã.'],
        ['Фармаце́вт', false, 'У вас есть температу́ра?', 'Está com febre?'],
        ['Вы', true, 'Нет, я про́сто уста́л.', 'Não, só estou cansado.'],
        ['Фармаце́вт', false, 'Принима́йте э́то лека́рство три ра́за в день.', 'Tome este remédio três vezes por dia.'],
      ]),
    },
    {
      titulo: 'combinando um jantar por telefone',
      falas: falas([
        ['Ива́н', false, 'Алло́! Э́то Ива́н. Ты где?', 'Alô! É o Ivan. Onde você está?'],
        ['Вы', true, 'Я до́ма. А что?', 'Estou em casa. Por quê?'],
        ['Ива́н', false, 'Пойдём у́жинать сего́дня ве́чером?', 'Vamos jantar hoje à noite?'],
        ['Вы', true, 'Хоро́шая иде́я! Во ско́лько?', 'Boa ideia! A que horas?'],
        ['Ива́н', false, 'В во́семь, в италья́нском рестора́не.', 'Às oito, no restaurante italiano.'],
        ['Вы', true, 'Отли́чно, до ве́чера!', 'Ótimo, até a noite!'],
      ]),
    },
  ],
}
