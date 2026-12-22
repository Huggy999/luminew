/* Всё, что меняет владелец: контакты, цены, сроки, палитра.
   Цены, сроки и скидки сейчас ПРИМЕРНЫЕ — замените и поставьте demo: false. */
const CONFIG = {
  demo: true,                  // показывает строку «цены примерные»
  brand: 'Luxury Gift Boxes',
  currency: '₽',
  // Контакты: пустые строки на сайте не показываются
  phone: '',                   // '+7 900 000-00-00'
  email: '',                   // 'hello@example.ru'
  telegram: '',                // имя без @
  city: '',                    // 'Москва, самовывоз по записи'
  // Куда отправлять заявку (POST, JSON). Пока пусто — покупатель копирует текст заявки.
  endpoint: '',
  privacyUrl: '',              // ссылка на политику обработки данных; включает галочку согласия

  leadDays: 5,                 // рабочих дней до отправки, сумма steps без доставки
  steps: [
    { name: 'Макет', text: 'Присылаем рисунок крышки с вашей надписью. Правим, пока не подтвердите.', days: 1 },
    { name: 'Тиснение и сборка', text: 'Готовим клише, тиснём крышку, оклеиваем короб.', days: 3 },
    { name: 'Наполнение', text: 'Укладываем подарок в тишью, завязываем бант, фотографируем для вас.', days: 1 },
    { name: 'Доставка', text: 'Курьером или до пункта выдачи. Стоимость считаем по адресу.', days: 2, label: '1–4 дня' },
  ],

  // Скидка от тиража: от N коробок — процент
  tiers: [[1, 0], [10, 5], [50, 12], [100, 18], [300, 25]],

  // wall — фон, ink — текст на нём, deep — тёмные секции, pale — текст на них
  colors: {
    cherry:   { name: 'Вишня',   box: '#8a1230', wall: '#f3c6cb', ink: '#3a0614', deep: '#4d0819', pale: '#f9dde0', ribbon: 'ivory',  foil: 'gold' },
    ink:      { name: 'Чернила', box: '#1f3a7a', wall: '#b8cdf0', ink: '#0c1738', deep: '#12224d', pale: '#d9e5fa', ribbon: 'pink',   foil: 'silver' },
    milk:     { name: 'Молоко',  box: '#f1ece2', wall: '#c9b7e0', ink: '#2a1545', deep: '#331a54', pale: '#e8dff4', ribbon: 'cherry', foil: 'gold' },
    graphite: { name: 'Графит',  box: '#26272b', wall: '#f7dd8a', ink: '#1d1a10', deep: '#1d1a10', pale: '#f7e7b4', ribbon: 'copper', foil: 'copper' },
    powder:   { name: 'Пудра',   box: '#ecb6ba', wall: '#9c1c3c', ink: '#fff0ee', deep: '#4d0819', pale: '#f9dde0', ribbon: 'cherry', foil: 'blind', shade: '#2a0310' },
  },
  ribbons: {
    ivory:  { name: 'Слоновая кость', color: '#f6efe2' },
    pink:   { name: 'Розовая',        color: '#f3b9c0' },
    cherry: { name: 'Вишнёвая',       color: '#8a1230' },
    copper: { name: 'Медная',         color: '#d08a5e' },
    blue:   { name: 'Синяя',          color: '#2f56a0' },
    black:  { name: 'Чёрная',         color: '#2a2a2e' },
  },
  foils: {
    gold:   { name: 'Золото',  css: 'linear-gradient(135deg,#fff3c4,#d9a93a 45%,#fbe39a 60%,#a87314)' },
    silver: { name: 'Серебро', css: 'linear-gradient(135deg,#fff,#aab2bc 45%,#f2f5f8 60%,#7f8894)' },
    copper: { name: 'Медь',    css: 'linear-gradient(135deg,#ffdcc6,#d37d54 45%,#ffc9ab 60%,#96451f)' },
    blind:  { name: 'Без фольги', css: 'linear-gradient(135deg,#e9e6e2,#cfcac4)' },
  },
  fonts: { serif: 'Антиква', script: 'Каллиграфия', sans: 'Гротеск' },
  // w/d/h — пропорции рисунка, cap — сколько предметов помещается
  sizes: {
    s:    { name: 'Малая',    cm: '20 × 15 × 8 см',  price: 2900, cap: 2, w: 230, d: 172, h: 90 },
    cube: { name: 'Куб',      cm: '18 × 18 × 16 см', price: 3400, cap: 2, w: 208, d: 208, h: 176 },
    long: { name: 'Длинная',  cm: '38 × 12 × 11 см', price: 3600, cap: 2, w: 420, d: 134, h: 118 },
    m:    { name: 'Средняя',  cm: '30 × 21 × 10 см', price: 3900, cap: 4, w: 330, d: 230, h: 112 },
    l:    { name: 'Большая',  cm: '38 × 26 × 13 см', price: 5400, cap: 6, w: 420, d: 288, h: 142 },
  },
  items: {
    candle: { name: 'Свеча',            note: 'соевый воск, 200 мл',       price: 1900 },
    tea:    { name: 'Чай в жестяной банке', note: 'листовой, 100 г',       price: 1200 },
    choc:   { name: 'Шоколад',          note: 'плитка ручной работы, 90 г', price: 900 },
    cup:    { name: 'Чашка',            note: 'фарфор, 250 мл',            price: 1800 },
    card:   { name: 'Открытка',         note: 'ваш текст от руки',         price: 400 },
    own:    { name: 'Свой подарок',     note: 'привезёте или пришлёте нам', price: 0 },
  },
  collection: [
    { title: 'День рождения', text: 'Имя крупно, возраст или дата мелко.', color: 'cherry', ribbon: 'ivory', foil: 'gold', font: 'serif', size: 'm', name: 'Анна', sub: '30 лет', items: ['candle', 'choc', 'card'] },
    { title: 'Свадьба', text: 'Инициалы пары и дата свадьбы.', color: 'milk', ribbon: 'pink', foil: 'gold', font: 'script', size: 'cube', name: 'А и М', sub: '12 июня', items: ['cup', 'card'] },
    { title: 'Новоселье', text: 'Фамилия семьи, внутри — всё для первого чаепития.', color: 'ink', ribbon: 'ivory', foil: 'silver', font: 'script', size: 'l', name: 'Орловы', sub: 'новый дом', items: ['tea', 'cup', 'candle', 'choc'] },
    { title: 'Под бутылку', text: 'Длинный короб: бутылку кладёте свою, мы её закрепим.', color: 'graphite', ribbon: 'copper', foil: 'copper', font: 'sans', size: 'long', name: 'Михаил', sub: '', items: ['own'] },
  ],
};
