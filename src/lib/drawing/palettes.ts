// MIX — библиотека цветовых сочетаний в духе Вада Сандзо
// (по мотивам «A Dictionary of Color Combinations», 和田三造, 1933).
// База — традиционные японские цвета (伝統色 dentōshoku).
// Каждая палитра — готовое сочетание 3–5 цветов для гармоничного решения.

export type PaletteCategory =
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'daylight'
  | 'nature'
  | 'traditional'
  | 'mood';

export interface Palette {
  id: string;
  name: string; // русское название
  jp: string; // японское название (кандзи + ромадзи)
  cat: PaletteCategory;
  colors: string[]; // ключи из JP_COLORS
}

/** Традиционные японские цвета: ключ → HEX + подпись */
export const JP_COLORS: Record<string, { hex: string; label: string }> = {
  // --- белые и нейтральные ---
  shiro: { hex: '#FFFFFF', label: '白 shiro — белый' },
  kinari: { hex: '#FBFAF5', label: '生成り kinari — неотбеленный лён' },
  gofun: { hex: '#FEFEF5', label: '胡粉 gofun — ракушечная белила' },
  shironeri: { hex: '#FDFDF4', label: '白練 shironeri — белёный шёлк' },
  torinoko: { hex: '#EAE0C8', label: '鳥の子 torinoko — яичная скорлупа' },
  zoge: { hex: '#F5F0E6', label: '象牙 zōge — слоновая кость' },
  nyuhaku: { hex: '#F3F3F2', label: '乳白 nyūhaku — молочно-белый' },
  haihaku: { hex: '#E8E5E4', label: '灰白 haihaku — пепельно-белый' },
  ginnezu: { hex: '#91989F', label: '銀鼠 ginnezu — серебристая мышь' },
  hai: { hex: '#808080', label: '灰 hai — пепел' },
  nezumi: { hex: '#656765', label: '鼠 nezumi — мышиный' },
  namari: { hex: '#787878', label: '鉛 namari — свинец' },
  sumi: { hex: '#27221F', label: '墨 sumi — тушь' },
  kokutan: { hex: '#3D3B37', label: '黒檀 kokutan — чёрное дерево' },
  shikkoku: { hex: '#141414', label: '漆黒 shikkoku — лаковая чернота' },

  // --- розовые и красные ---
  sakura: { hex: '#FEF4F4', label: '桜色 sakura-iro — цвет вишни' },
  usubeni: { hex: '#FDEFF2', label: '薄紅 usubeni — бледный алый' },
  taiko: { hex: '#D69090', label: '退紅 taikō — выцветший алый' },
  momo: { hex: '#F09199', label: '桃色 momo-iro — персик' },
  nadeshiko: { hex: '#EEA9BE', label: '撫子 nadeshiko — гвоздика' },
  kurenai: { hex: '#D7003A', label: '紅 kurenai — киноварь сафлора' },
  shinku: { hex: '#A22041', label: '真紅 shinku — чистый алый' },
  akane: { hex: '#B7282E', label: '茜 akane — марена' },
  enji: { hex: '#B9407C', label: '臙脂 enji — кармин' },
  suo: { hex: '#8E354A', label: '蘇芳 suō — саппановое дерево' },
  ebicha: { hex: '#683D45', label: '海老茶 ebicha — креветочный чай' },
  azuki: { hex: '#96514D', label: '小豆 azuki — красная фасоль' },
  shinonome: { hex: '#F5B1AA', label: '東雲 shinonome — рассвет' },

  // --- оранжевые и жёлтые ---
  daidai: { hex: '#EE836F', label: '橙 daidai — горький апельсин' },
  mikan: { hex: '#F08300', label: '蜜柑 mikan — мандарин' },
  kaki: { hex: '#ED6D3D', label: '柿 kaki — хурма' },
  araishu: { hex: '#FB966E', label: '洗朱 araishu — промытая киноварь' },
  shu: { hex: '#EB6101', label: '朱 shu — киноварь' },
  touou: { hex: '#FF9E3D', label: '藤黄 tōō — гуммигут' },
  yamabuki: { hex: '#F8B500', label: '山吹 yamabuki — шпорник' },
  tamago: { hex: '#FCC800', label: '卵色 tamago-iro — яичный' },
  kuchinashi: { hex: '#FDDB00', label: '梔子 kuchinashi — гардения' },
  kogane: { hex: '#E6B422', label: '黄金 kogane — золото' },
  karashi: { hex: '#D0AF4C', label: '芥子 karashi — горчица' },
  ukon: { hex: '#EEBA43', label: '鬱金 ukon — куркума' },

  // --- зелёные ---
  wakanae: { hex: '#C7DC68', label: '若苗 wakanae — ростки' },
  wakakusa: { hex: '#C3D825', label: '若草 wakakusa — молодая трава' },
  moegi: { hex: '#AFCD64', label: '萌黄 moegi — росток' },
  wakatake: { hex: '#A6C668', label: '若竹 wakatake — молодой бамбук' },
  hiwa: { hex: '#B1C446', label: '鶸色 hiwa-iro — снегирь' },
  matcha: { hex: '#C5C56A', label: '抹茶 matcha — чайный порошок' },
  koke: { hex: '#698137', label: '苔 koke — мох' },
  uguisu: { hex: '#6C6A36', label: '鶯 uguisu — японская камышовка' },
  aotake: { hex: '#7EBEAB', label: '青竹 aotake — зелёный бамбук' },
  tokiwa: { hex: '#007B43', label: '常磐 tokiwa — вечная зелень' },
  chitose: { hex: '#316745', label: '千歳緑 chitosemidori — зелень тысячи лет' },
  fukamidori: { hex: '#1E4C3D', label: '深緑 fukamidori — тёмная зелень' },
  miro: { hex: '#3B5444', label: '海松 miro — зелёная губка' },
  byakuroku: { hex: '#A8D8B9', label: '白緑 byakuroku — белая зелень' },
  seiji: { hex: '#9FD8CB', label: '青磁 seiji — селадон' },

  // --- голубые и синие ---
  mizuiro: { hex: '#A2D7DD', label: '水色 mizuiro — цвет воды' },
  sora: { hex: '#A0D8EF', label: '空色 sora-iro — небо' },
  tsuyukusa: { hex: '#38A1DB', label: '露草 tsuyukusa — коммелина' },
  hanada: { hex: '#00A1E9', label: '花色 hanada-iro — цветок' },
  ruri: { hex: '#1E50A2', label: '瑠璃 ruri — лазурит' },
  konjo: { hex: '#003F8E', label: '紺青 konjō — берлинская лазурь' },
  konpeki: { hex: '#007BBB', label: '紺碧 konpeki — синева моря' },
  ai: { hex: '#165E83', label: '藍 ai — индиго' },
  kon: { hex: '#223A70', label: '紺 kon — тёмно-синий' },
  gunjo: { hex: '#4C6CB3', label: '群青 gunjō — ультрамарин' },
  asagi: { hex: '#82AE9E', label: '浅葱 asagi — молодой лук' },
  shinbashi: { hex: '#59B9C6', label: '新橋 shinbashi — синий Синбаси' },
  kamenoi: { hex: '#A0C0C8', label: '瓶覗 kamenoi — взгляд сквозь стекло' },
  onando: { hex: '#54787C', label: '御納戸 onando — синий кладовой' },
  ainezu: { hex: '#5D6C7D', label: '藍鼠 ainezu — индиго-мышиный' },

  // --- фиолетовые ---
  fuji: { hex: '#BBA1CB', label: '藤色 fuji-iro — глициния' },
  fujinezu: { hex: '#9188B8', label: '藤鼠 fujinezu — глициния и дым' },
  sumire: { hex: '#705DA6', label: '菫 sumire — фиалка' },
  ayame: { hex: '#674196', label: '菖蒲 ayame — ирис' },
  shion: { hex: '#867BA8', label: '紫苑 shion — астра' },
  edomurasaki: { hex: '#745399', label: '江戸紫 edo-murasaki — фиолет Эдо' },
  kodomurasaki: { hex: '#895B8A', label: '古代紫 kodai-murasaki — древний фиолет' },
  kyomurasaki: { hex: '#592C6A', label: '京紫 kyō-murasaki — фиолет Киото' },
  komurasaki: { hex: '#460E44', label: '濃紫 kō-murasaki — густой фиолет' },
  nasukon: { hex: '#5B3A5E', label: '茄子紺 nasukon — баклажан' },

  // --- коричневые и землистые ---
  kuchiba: { hex: '#917154', label: '朽葉 kuchiba — опавший лист' },
  shiracha: { hex: '#CC9966', label: '白茶 shiracha — светлый чай' },
  tsuchi: { hex: '#B9885C', label: '土 tsuchi — земля' },
  kuri: { hex: '#764F36', label: '栗 kuri — каштан' },
  hiwada: { hex: '#6B4226', label: '檜皮 hiwada — кора кипариса' },
  kaba: { hex: '#C0A062', label: '樺 kaba — берёста' },
  kogecha: { hex: '#6F4B3E', label: '焦茶 kogecha — жжёный чай' },
  choji: { hex: '#B4866B', label: '丁子茶 chōjicha — гвоздичный чай' },
  kuwanomi: { hex: '#724438', label: '桑の実 kuwanomi — тутовник' },
  rikyucha: { hex: '#6E7B6C', label: '利休茶 rikyūcha — чай Рикю' },
  kohaku: { hex: '#BF783A', label: '琥珀 kohaku — янтарь' },
  tasogare: { hex: '#C89968', label: '黄昏 tasogare — сумерки' },
  usuko: { hex: '#D7BCA4', label: '薄香 usukō — бледный благовонный' },
};

export const PALETTE_CATEGORIES: { id: PaletteCategory | 'all' | 'fav'; name: string }[] = [
  { id: 'all', name: 'Все' },
  { id: 'fav', name: 'Избранные' },
  { id: 'spring', name: 'Весна' },
  { id: 'summer', name: 'Лето' },
  { id: 'autumn', name: 'Осень' },
  { id: 'winter', name: 'Зима' },
  { id: 'daylight', name: 'Свет' },
  { id: 'nature', name: 'Природа' },
  { id: 'traditional', name: 'Классика' },
  { id: 'mood', name: 'Настроение' },
];

export const PALETTES: Palette[] = [
  // ------------------------------ Весна -----------------------------------
  { id: 'sosyun', name: 'Ранняя весна', jp: '早春 sōshun', cat: 'spring', colors: ['sakura', 'wakanae', 'mizuiro'] },
  { id: 'hanaikada', name: 'Цветочный плот', jp: '花筏 hanaikada', cat: 'spring', colors: ['sakura', 'sora', 'shironeri'] },
  { id: 'harugasumi', name: 'Весенняя дымка', jp: '春霞 harugasumi', cat: 'spring', colors: ['usubeni', 'kinari', 'fujinezu'] },
  { id: 'sakurazensen', name: 'Фронт цветения', jp: '桜前線 sakura zensen', cat: 'spring', colors: ['kurenai', 'sakura', 'wakakusa'] },
  { id: 'nanohana', name: 'Рапс', jp: '菜の花 nanohana', cat: 'spring', colors: ['mikan', 'tamago', 'wakakusa'] },
  { id: 'yamabuki', name: 'Золотой шпорник', jp: '山吹 yamabuki', cat: 'spring', colors: ['yamabuki', 'kogane', 'kinari'] },
  { id: 'tsutsuji', name: 'Азалия', jp: '躑躅 tsutsuji', cat: 'spring', colors: ['momo', 'kurenai', 'wakakusa'] },
  { id: 'tsubaki', name: 'Камелия', jp: '椿 tsubaki', cat: 'spring', colors: ['shinku', 'momo', 'sumi'] },
  { id: 'yanagi', name: 'Ива', jp: '柳 yanagi', cat: 'spring', colors: ['moegi', 'aotake', 'kinari'] },
  { id: 'koinobori', name: 'Карпы', jp: '鯉のぼり koinobori', cat: 'spring', colors: ['sora', 'kurenai', 'kinari'] },
  { id: 'hanaakari', name: 'Свет цветов', jp: '花明かり hanaakari', cat: 'spring', colors: ['sakura', 'tamago', 'torinoko'] },
  { id: 'wakaba', name: 'Молодая листва', jp: '若葉 wakaba', cat: 'spring', colors: ['wakatake', 'moegi', 'konpeki'] },
  { id: 'yozakura', name: 'Ночная сакура', jp: '夜桜 yozakura', cat: 'spring', colors: ['usubeni', 'komurasaki', 'sumi'] },
  { id: 'takenoko', name: 'Побеги бамбука', jp: '筍 takenoko', cat: 'spring', colors: ['kinari', 'wakatake', 'torinoko'] },
  { id: 'harunoumi', name: 'Весеннее море', jp: '春の海 haru no umi', cat: 'spring', colors: ['moegi', 'sora', 'konpeki'] },
  { id: 'aitosakura', name: 'Индиго и сакура', jp: '藍と桜 ai to sakura', cat: 'spring', colors: ['konpeki', 'sakura', 'kinari'] },
  { id: 'shidarezakura', name: 'Плакучая сакура', jp: '枝垂桜 shidarezakura', cat: 'spring', colors: ['taiko', 'usubeni', 'haihaku'] },
  { id: 'yaezakura', name: 'Махровая сакура', jp: '八重桜 yaezakura', cat: 'spring', colors: ['momo', 'sakura', 'nadeshiko'] },
  { id: 'haruame', name: 'Весенний дождь', jp: '春雨 harusame', cat: 'spring', colors: ['mizuiro', 'byakuroku', 'shironeri'] },
  { id: 'sumire-hana', name: 'Фиалки', jp: '菫の花 sumire no hana', cat: 'spring', colors: ['sumire', 'wakakusa', 'shiro'] },

  // ------------------------------- Лето ------------------------------------
  { id: 'aoba', name: 'Свежая листва', jp: '青葉 aoba', cat: 'summer', colors: ['moegi', 'wakatake', 'sumi'] },
  { id: 'asagao', name: 'Ипомея', jp: '朝顔 asagao', cat: 'summer', colors: ['ruri', 'sora', 'hiwa'] },
  { id: 'yudachi', name: 'Вечерний ливень', jp: '夕立 yūdachi', cat: 'summer', colors: ['konpeki', 'ai', 'ginnezu'] },
  { id: 'hanabi', name: 'Фейерверк', jp: '花火 hanabi', cat: 'summer', colors: ['kurenai', 'kogane', 'kon'] },
  { id: 'umi', name: 'Море', jp: '海 umi', cat: 'summer', colors: ['konpeki', 'sora', 'shiro'] },
  { id: 'mugibatake', name: 'Пшеничное поле', jp: '麦畑 mugibatake', cat: 'summer', colors: ['karashi', 'kuri', 'kinari'] },
  { id: 'hasu', name: 'Лотос', jp: '蓮 hasu', cat: 'summer', colors: ['momo', 'byakuroku', 'sumi'] },
  { id: 'ajisai', name: 'Гортензия', jp: '紫陽花 ajisai', cat: 'summer', colors: ['ruri', 'fuji', 'moegi'] },
  { id: 'natsunosora', name: 'Летнее небо', jp: '夏空 natsusora', cat: 'summer', colors: ['sora', 'shiro', 'konpeki'] },
  { id: 'hotaru', name: 'Светлячки', jp: '蛍 hotaru', cat: 'summer', colors: ['kogane', 'kuchiba', 'shikkoku'] },
  { id: 'kawasemi', name: 'Зимородок', jp: '翡翠 kawasemi', cat: 'summer', colors: ['konpeki', 'moegi', 'ginnezu'] },
  { id: 'minazuki', name: 'Месяц воды', jp: '水無月 minazuki', cat: 'summer', colors: ['mizuiro', 'byakuroku', 'shironeri'] },
  { id: 'shiohi', name: 'Отлив', jp: '汐干 shiohi', cat: 'summer', colors: ['kamenoi', 'torinoko', 'sora'] },
  { id: 'himawari', name: 'Подсолнух', jp: '向日葵 himawari', cat: 'summer', colors: ['kogane', 'kuchiba', 'matcha'] },
  { id: 'natsuduki', name: 'Летняя луна', jp: '夏の月 natsu no tsuki', cat: 'summer', colors: ['kinari', 'ai', 'ginnezu'] },
  { id: 'semi', name: 'Цикада', jp: '蝉 semi', cat: 'summer', colors: ['koke', 'ukon', 'sumi'] },
  { id: 'yukata', name: 'Юката', jp: '浴衣 yukata', cat: 'summer', colors: ['asagi', 'shiro', 'kurenai'] },
  { id: 'kaze', name: 'Ветер', jp: '風 kaze', cat: 'summer', colors: ['sora', 'wakakusa', 'shiro'] },
  { id: 'shirakumo', name: 'Белые облака', jp: '白雲 shirakumo', cat: 'summer', colors: ['shiro', 'sora', 'haihaku'] },
  { id: 'natsumoyou', name: 'Летний вечер', jp: '夏の夕 natsu no yū', cat: 'summer', colors: ['mikan', 'kurenai', 'kon'] },

  // ------------------------------- Осень -----------------------------------
  { id: 'momiji', name: 'Клён', jp: '紅葉 momiji', cat: 'autumn', colors: ['kurenai', 'kaki', 'kogecha'] },
  { id: 'minori', name: 'Урожай', jp: '実り minori', cat: 'autumn', colors: ['kuri', 'karashi', 'torinoko'] },
  { id: 'ochiba', name: 'Опавшая листва', jp: '落葉 ochiba', cat: 'autumn', colors: ['kuchiba', 'tsuchi', 'sumi'] },
  { id: 'kakinoko', name: 'Хурма', jp: '柿の実 kaki no mi', cat: 'autumn', colors: ['kaki', 'mikan', 'kogecha'] },
  { id: 'chashitsu', name: 'Чайный домик', jp: '茶室 chashitsu', cat: 'autumn', colors: ['matcha', 'rikyucha', 'sumi'] },
  { id: 'kiku', name: 'Хризантема', jp: '菊 kiku', cat: 'autumn', colors: ['yamabuki', 'shiro', 'kogane'] },
  { id: 'susuki', name: 'Мискантус', jp: '薄 susuki', cat: 'autumn', colors: ['shiro', 'tsuchi', 'hai'] },
  { id: 'akikaze', name: 'Осенний ветер', jp: '秋風 akikaze', cat: 'autumn', colors: ['asagi', 'kuchiba', 'sumi'] },
  { id: 'inekari', name: 'Рис после жатвы', jp: '稲刈 inekari', cat: 'autumn', colors: ['karashi', 'kaba', 'kinari'] },
  { id: 'ginnan', name: 'Гинкго', jp: '銀杏 ginnan', cat: 'autumn', colors: ['kuchiba', 'tamago', 'matcha'] },
  { id: 'matsutake', name: 'Мацутакэ', jp: '松茸 matsutake', cat: 'autumn', colors: ['choji', 'torinoko', 'hiwada'] },
  { id: 'tsukimi', name: 'Любование луной', jp: '月見 tsukimi', cat: 'autumn', colors: ['kogane', 'kon', 'shironeri'] },
  { id: 'yugure', name: 'Вечер', jp: '夕暮れ yūgure', cat: 'autumn', colors: ['kurenai', 'enji', 'kon'] },
  { id: 'hagi', name: 'Леспедеца', jp: '萩 hagi', cat: 'autumn', colors: ['momo', 'fujinezu', 'koke'] },
  { id: 'kurimono', name: 'Каштаны', jp: '栗 kuri', cat: 'autumn', colors: ['kuri', 'kaba', 'kinari'] },
  { id: 'amanogawa', name: 'Млечный путь', jp: '天の川 amanogawa', cat: 'autumn', colors: ['ai', 'konpeki', 'shiro'] },
  { id: 'akiame', name: 'Осенний дождь', jp: '秋雨 akiame', cat: 'autumn', colors: ['ainezu', 'kuchiba', 'ginnezu'] },
  { id: 'sumie', name: 'Суми-э', jp: '墨絵 sumi-e', cat: 'autumn', colors: ['sumi', 'hai', 'shironeri'] },
  { id: 'tetsukon', name: 'Железная синь', jp: '鉄紺 tetsukon', cat: 'autumn', colors: ['kon', 'ruri', 'ginnezu'] },
  { id: 'edonishiki', name: 'Парча Эдо', jp: '江戸錦 edo nishiki', cat: 'autumn', colors: ['kurenai', 'edomurasaki', 'kogane'] },

  // ------------------------------- Зима ------------------------------------
  { id: 'yukiakari', name: 'Снежное сияние', jp: '雪明り yukiakari', cat: 'winter', colors: ['shiro', 'mizuiro', 'ginnezu'] },
  { id: 'fuyugare', name: 'Зимнее увядание', jp: '冬枯れ fuyugare', cat: 'winter', colors: ['hai', 'torinoko', 'sumi'] },
  { id: 'sumibi', name: 'Угли', jp: '炭火 sumibi', cat: 'winter', colors: ['akane', 'sumi', 'hai'] },
  { id: 'kitakaze', name: 'Северный ветер', jp: '北風 kitakaze', cat: 'winter', colors: ['konpeki', 'shiro', 'ginnezu'] },
  { id: 'omatsu', name: 'Сосна', jp: '松 matsu', cat: 'winter', colors: ['tokiwa', 'chitose', 'sumi'] },
  { id: 'oshogatsu', name: 'Новый год', jp: 'お正月 oshōgatsu', cat: 'winter', colors: ['kurenai', 'kogane', 'shiro'] },
  { id: 'tsurara', name: 'Сосульки', jp: '氷柱 tsurara', cat: 'winter', colors: ['sora', 'shiro', 'ginnezu'] },
  { id: 'kangetsu', name: 'Зимняя луна', jp: '寒月 kangetsu', cat: 'winter', colors: ['shironeri', 'ainezu', 'sumi'] },
  { id: 'hibachi', name: 'Хибати', jp: '火鉢 hibachi', cat: 'winter', colors: ['ebicha', 'sumi', 'torinoko'] },
  { id: 'arare', name: 'Град', jp: '霰 arare', cat: 'winter', colors: ['ginnezu', 'shiro', 'kon'] },
  { id: 'kohaku-iro', name: 'Красное и белое', jp: '紅白 kōhaku', cat: 'winter', colors: ['kurenai', 'shiro', 'kogane'] },
  { id: 'fuyugomori', name: 'Затворничество', jp: '冬籠り fuyugomori', cat: 'winter', colors: ['enji', 'kogecha', 'kinari'] },
  { id: 'kansetsu', name: 'Снег на ветвях', jp: '梢雪 kansetsu', cat: 'winter', colors: ['miro', 'shiro', 'ginnezu'] },
  { id: 'ran', name: 'Орхидея', jp: '蘭 ran', cat: 'winter', colors: ['sumire', 'shiro', 'kogecha'] },

  // ---------------------------- Время суток --------------------------------
  { id: 'akatsuki', name: 'Рассвет', jp: '曙 akatsuki', cat: 'daylight', colors: ['shinonome', 'sora', 'kinari'] },
  { id: 'yoake', name: 'Заря', jp: '夜明け yoake', cat: 'daylight', colors: ['shinonome', 'mizuiro', 'torinoko'] },
  { id: 'asagiri', name: 'Утренний туман', jp: '朝霧 asagiri', cat: 'daylight', colors: ['mizuiro', 'haihaku', 'shironeri'] },
  { id: 'hirusugari', name: 'После полудня', jp: '昼下がり hirusugari', cat: 'daylight', colors: ['sora', 'wakakusa', 'shiro'] },
  { id: 'yuyake', name: 'Закат', jp: '夕焼け yūyake', cat: 'daylight', colors: ['kurenai', 'mikan', 'kon'] },
  { id: 'tasogare', name: 'Сумерки', jp: '黄昏 tasogare', cat: 'daylight', colors: ['tasogare', 'enji', 'kon'] },
  { id: 'yoru', name: 'Ночь', jp: '夜 yoru', cat: 'daylight', colors: ['kon', 'sumi', 'ginnezu'] },
  { id: 'mayonaka', name: 'Полночь', jp: '真夜中 mayonaka', cat: 'daylight', colors: ['shikkoku', 'konpeki', 'ginnezu'] },
  { id: 'tsukiakari', name: 'Лунный свет', jp: '月明かり tsukiakari', cat: 'daylight', colors: ['kinari', 'ginnezu', 'kon'] },
  { id: 'hoshizora', name: 'Звёздное небо', jp: '星空 hoshizora', cat: 'daylight', colors: ['kon', 'gunjo', 'kinari'] },
  { id: 'nishibi', name: 'Западное солнце', jp: '西日 nishibi', cat: 'daylight', colors: ['mikan', 'kaki', 'torinoko'] },
  { id: 'shigure', name: 'Морось', jp: '時雨 shigure', cat: 'daylight', colors: ['ainezu', 'hai', 'kuchiba'] },
  { id: 'kasumi', name: 'Дымка', jp: '霞 kasumi', cat: 'daylight', colors: ['fujinezu', 'haihaku', 'mizuiro'] },
  { id: 'yamayuki', name: 'Снежная гора', jp: '山雪 yamayuki', cat: 'daylight', colors: ['ginnezu', 'sora', 'shiro'] },
  { id: 'hono', name: 'Пламя', jp: '炎 honō', cat: 'daylight', colors: ['shu', 'kurenai', 'shikkoku'] },

  // ------------------------------ Природа ----------------------------------
  { id: 'yama', name: 'Горы', jp: '山 yama', cat: 'nature', colors: ['chitose', 'kogecha', 'kinari'] },
  { id: 'mori', name: 'Лес', jp: '森 mori', cat: 'nature', colors: ['fukamidori', 'miro', 'uguisu'] },
  { id: 'ike', name: 'Пруд', jp: '池 ike', cat: 'nature', colors: ['aotake', 'moegi', 'sumi'] },
  { id: 'nami', name: 'Волны', jp: '波 nami', cat: 'nature', colors: ['konpeki', 'sora', 'shiro'] },
  { id: 'iwa', name: 'Скалы', jp: '岩 iwa', cat: 'nature', colors: ['hai', 'tsuchi', 'torinoko'] },
  { id: 'ozora', name: 'Небосвод', jp: '大空 ōzora', cat: 'nature', colors: ['ruri', 'sora', 'shiro'] },
  { id: 'ame', name: 'Дождь', jp: '雨 ame', cat: 'nature', colors: ['ai', 'ainezu', 'ginnezu'] },
  { id: 'kawa', name: 'Река', jp: '川 kawa', cat: 'nature', colors: ['sora', 'mizuiro', 'wakakusa'] },
  { id: 'sunahama', name: 'Песчаный пляж', jp: '砂浜 sunahama', cat: 'nature', colors: ['torinoko', 'kamenoi', 'konpeki'] },
  { id: 'komorebi', name: 'Свет сквозь листву', jp: '木漏れ日 komorebi', cat: 'nature', colors: ['wakakusa', 'ukon', 'fukamidori'] },
  { id: 'shibafu', name: 'Газон', jp: '芝生 shibafu', cat: 'nature', colors: ['wakakusa', 'koke', 'ginnezu'] },
  { id: 'tsuchi-iro', name: 'Почва', jp: '土 tsuchi', cat: 'nature', colors: ['tsuchi', 'kuri', 'kogecha'] },
  { id: 'kaigan', name: 'Берег', jp: '海岸 kaigan', cat: 'nature', colors: ['kamenoi', 'shiro', 'konpeki'] },
  { id: 'yukiyama', name: 'Снежные вершины', jp: '雪山 yukiyama', cat: 'nature', colors: ['shiro', 'ginnezu', 'ai'] },
  { id: 'nohara', name: 'Пустошь', jp: '野原 nohara', cat: 'nature', colors: ['moegi', 'karashi', 'torinoko'] },
  { id: 'uminosoko', name: 'Морское дно', jp: '海底 umi no soko', cat: 'nature', colors: ['ruri', 'aotake', 'shikkoku'] },
  { id: 'kumo', name: 'Облака', jp: '雲 kumo', cat: 'nature', colors: ['shiro', 'haihaku', 'ai'] },
  { id: 'uchu', name: 'Космос', jp: '宇宙 uchū', cat: 'nature', colors: ['shikkoku', 'komurasaki', 'kogane'] },
  { id: 'taiyo', name: 'Солнце', jp: '太陽 taiyō', cat: 'nature', colors: ['touou', 'kurenai', 'kogane'] },
  { id: 'ishi', name: 'Камень', jp: '石 ishi', cat: 'nature', colors: ['ginnezu', 'hai', 'haihaku'] },

  // ------------------------------ Классика ---------------------------------
  { id: 'yusoku', name: 'Придворные цвета', jp: '有職 yūsoku', cat: 'traditional', colors: ['ruri', 'kodomurasaki', 'kogane'] },
  { id: 'kyo', name: 'Киото', jp: '京 kyō', cat: 'traditional', colors: ['kyomurasaki', 'momo', 'kinari'] },
  { id: 'edo', name: 'Эдо', jp: '江戸 edo', cat: 'traditional', colors: ['edomurasaki', 'asagi', 'sumi'] },
  { id: 'rikyu', name: 'Рикю', jp: '利休 rikyū', cat: 'traditional', colors: ['matcha', 'rikyucha', 'kinari'] },
  { id: 'azuki-iro', name: 'Красная фасоль', jp: '小豆 azuki', cat: 'traditional', colors: ['azuki', 'torinoko', 'sumi'] },
  { id: 'onando-iro', name: 'Синяя кладовая', jp: '御納戸 onando', cat: 'traditional', colors: ['onando', 'torinoko', 'shu'] },
  { id: 'genji', name: 'Повесть о Гэндзи', jp: '源氏 genji', cat: 'traditional', colors: ['sumire', 'kinari', 'kogane'] },
  { id: 'ukiyo', name: 'Укиё-э', jp: '浮世 ukiyo', cat: 'traditional', colors: ['asagi', 'kurenai', 'sumi'] },
  { id: 'nishiki', name: 'Парча', jp: '錦 nishiki', cat: 'traditional', colors: ['kurenai', 'konpeki', 'kogane', 'momo'] },
  { id: 'shippo', name: 'Семь сокровищ', jp: '七宝 shippō', cat: 'traditional', colors: ['ruri', 'kogane', 'shiro'] },
  { id: 'kusudama', name: 'Ароматный шар', jp: '薬玉 kusudama', cat: 'traditional', colors: ['momo', 'moegi', 'kurenai', 'kogane'] },
  { id: 'kissho', name: 'Счастливое знамение', jp: '吉祥 kisshō', cat: 'traditional', colors: ['kurenai', 'shiro', 'kogane'] },
  { id: 'beni', name: 'Бени', jp: '紅 beni', cat: 'traditional', colors: ['kurenai', 'enji', 'shiro'] },
  { id: 'aizome', name: 'Индиго', jp: '藍染 aizome', cat: 'traditional', colors: ['ai', 'kon', 'ginnezu'] },
  { id: 'wabi', name: 'Ваби-саби', jp: '侘寂 wabi-sabi', cat: 'traditional', colors: ['rikyucha', 'haihaku', 'sumi'] },
  { id: 'miyabi', name: 'Элегантность', jp: '雅 miyabi', cat: 'traditional', colors: ['kodomurasaki', 'usubeni', 'shiro'] },
  { id: 'iki', name: 'Ики', jp: '粋 iki', cat: 'traditional', colors: ['ainezu', 'shiro', 'kuchiba'] },
  { id: 'goten', name: 'Дворец', jp: '御殿 goten', cat: 'traditional', colors: ['enji', 'kogane', 'sumi'] },
  { id: 'junihitoe', name: 'Двенадцать слоёв', jp: '十二単 jūnihitoe', cat: 'traditional', colors: ['momo', 'fuji', 'asagi', 'shiro'] },
  { id: 'asanoha', name: 'Узор конопли', jp: '麻の葉 asanoha', cat: 'traditional', colors: ['ai', 'sora', 'shiro'] },
  { id: 'seigaiha', name: 'Волны синего моря', jp: '青海波 seigaiha', cat: 'traditional', colors: ['konpeki', 'shiro', 'ai'] },
  { id: 'kikko', name: 'Черепаший панцирь', jp: '亀甲 kikkō', cat: 'traditional', colors: ['kogane', 'sumi', 'torinoko'] },
  { id: 'torii', name: 'Тории', jp: '鳥居 torii', cat: 'traditional', colors: ['shu', 'shikkoku', 'kinari'] },
  { id: 'momoyama', name: 'Момояма', jp: '桃山 momoyama', cat: 'traditional', colors: ['kurenai', 'tamago', 'konpeki', 'shiro'] },
  { id: 'heian', name: 'Хэйан', jp: '平安 heian', cat: 'traditional', colors: ['sumire', 'kodomurasaki', 'torinoko'] },

  // ------------------------------ Настроение --------------------------------
  { id: 'jonetsu', name: 'Страсть', jp: '情熱 jōnetsu', cat: 'mood', colors: ['kurenai', 'shu', 'kogane'] },
  { id: 'shizukesa', name: 'Тишина', jp: '静けさ shizukesa', cat: 'mood', colors: ['byakuroku', 'mizuiro', 'shironeri'] },
  { id: 'urei', name: 'Меланхолия', jp: '憂い urei', cat: 'mood', colors: ['nasukon', 'ainezu', 'ginnezu'] },
  { id: 'kibo', name: 'Надежда', jp: '希望 kibō', cat: 'mood', colors: ['wakakusa', 'sora', 'tamago'] },
  { id: 'yume', name: 'Сновидение', jp: '夢 yume', cat: 'mood', colors: ['fuji', 'usubeni', 'mizuiro'] },
  { id: 'iyashi', name: 'Исцеление', jp: '癒し iyashi', cat: 'mood', colors: ['matcha', 'mizuiro', 'kinari'] },
  { id: 'yugen', name: 'Югэн', jp: '幽玄 yūgen', cat: 'mood', colors: ['komurasaki', 'sumi', 'ginnezu'] },
  { id: 'kirameki', name: 'Мерцание', jp: 'きらめき kirameki', cat: 'mood', colors: ['kogane', 'konpeki', 'shiro'] },
  { id: 'nagomi', name: 'Гармония', jp: '和 nagomi', cat: 'mood', colors: ['torinoko', 'koke', 'haihaku'] },
  { id: 'akogare', name: 'Восхищение', jp: '憧憬 akogare', cat: 'mood', colors: ['momo', 'konpeki', 'kinari'] },
  { id: 'natsukashiki', name: 'Ностальгия', jp: '懐かしい natsukashii', cat: 'mood', colors: ['kuchiba', 'karashi', 'torinoko'] },
  { id: 'suzumi', name: 'Прохлада', jp: '涼 suzumi', cat: 'mood', colors: ['mizuiro', 'byakuroku', 'sora'] },
  { id: 'atatakami', name: 'Тепло', jp: '暖かい atatakai', cat: 'mood', colors: ['mikan', 'kaki', 'kinari'] },
  { id: 'yawaraka', name: 'Нежность', jp: '柔らかい yawarakai', cat: 'mood', colors: ['usubeni', 'torinoko', 'mizuiro'] },
  { id: 'hageshii', name: 'Ярость', jp: '激しい hageshii', cat: 'mood', colors: ['shinku', 'shikkoku', 'shu'] },
];

/** HEX цвета по ключу (с запасным белым) */
export function colorHex(key: string): string {
  return JP_COLORS[key]?.hex ?? '#FFFFFF';
}

/** Подпись цвета по ключу */
export function colorLabel(key: string): string {
  return JP_COLORS[key]?.label ?? key;
}
