import { signal } from '@preact/signals'

/** Shell languages. Kyrgyz texts are drafts until a native editor reviews them. */
export const LANGS = ['ky', 'ru', 'en'] as const
export type Lang = (typeof LANGS)[number]
export type Localized = { ru: string; ky?: string; en?: string }
export const LANG_NAMES: Record<Lang, string> = { ky: 'Кыргызча', ru: 'Русский', en: 'English' }
/** Locale tags for dates and numbers. */
export const LOCALE: Record<Lang, string> = { ky: 'ky-KG', ru: 'ru-RU', en: 'en-GB' }

function fromPhone(): Lang {
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l.toLowerCase().slice(0, 2)
    if ((LANGS as readonly string[]).includes(code)) return code as Lang
  }
  return 'ky'
}
const stored = localStorage.getItem('lang')
export const lang = signal<Lang>((LANGS as readonly string[]).includes(stored ?? '') ? (stored as Lang) : fromPhone())
/** True once the person has picked a language (first-run screen). */
export const langChosen = signal(!!stored)

export function setLang(l: Lang) {
  lang.value = l
  langChosen.value = true
  localStorage.setItem('lang', l)
  document.documentElement.lang = l
}
document.documentElement.lang = lang.value

/** Pick the current language from a {ky, ru, en} value; falls back to Russian, then Kyrgyz, then English. */
export const loc = (v: Localized) => v[lang.value] || v.ru || v.ky || v.en || ''

const dict = {
  hello: { ky: 'Салам', ru: 'Привет', en: 'Hi' },
  welcome: { ky: 'BooGoo\'го кош келиңиз', ru: 'Добро пожаловать в BooGoo', en: 'Welcome to BooGoo' },
  apps: { ky: 'Колдонмолор', ru: 'Приложения', en: 'Apps' },
  signIn: { ky: 'Кирүү', ru: 'Войти', en: 'Sign in' },
  signOut: { ky: 'Чыгуу', ru: 'Выйти', en: 'Sign out' },
  signInTitle: { ky: 'BooGoo\'го кирүү', ru: 'Вход в BooGoo', en: 'Sign in to BooGoo' },
  signInWhy: { ky: 'Добуш берүү жана жыйынтыктарды көрүү үчүн.', ru: 'Чтобы голосовать и видеть результаты.', en: 'To vote and see the results.' },
  withGoogle: { ky: 'Google менен кирүү', ru: 'Войти через Google', en: 'Continue with Google' },
  withApple: { ky: 'Apple менен кирүү', ru: 'Войти через Apple', en: 'Continue with Apple' },
  soon: { ky: 'жакында', ru: 'скоро', en: 'soon' },
  or: { ky: 'же', ru: 'или', en: 'or' },
  email: { ky: 'Электрондук почта', ru: 'Эл. почта', en: 'Email' },
  sendCode: { ky: 'Код жөнөтүү', ru: 'Прислать код', en: 'Send me a code' },
  codeSent: { ky: '6 сандуу код жөнөтүлдү:', ru: 'Мы отправили 6-значный код на', en: 'We sent a 6-digit code to' },
  code: { ky: 'Код', ru: 'Код', en: 'Code' },
  verify: { ky: 'Кирүү', ru: 'Войти', en: 'Sign in' },
  otherEmail: { ky: 'Башка почта', ru: 'Другая почта', en: 'Use another email' },
  close: { ky: 'Жабуу', ru: 'Закрыть', en: 'Close' },
  home: { ky: 'Башкы бет', ru: 'Домой', en: 'Home' },
  back: { ky: 'Артка', ru: 'Назад', en: 'Back' },
  account: { ky: 'Аккаунт', ru: 'Аккаунт', en: 'Account' },
  language: { ky: 'Тил', ru: 'Язык', en: 'Language' },
  demoMode: { ky: 'Демо режим: маалыматтар ушул браузерде гана сакталат.', ru: 'Демо-режим: данные хранятся только в этом браузере.', en: 'Demo mode: data is kept in this browser only.' },
  demoCode: { ky: 'Демо: сиздин кодуңуз', ru: 'Демо: ваш код', en: 'Demo: your code is' },
  // Question of the day
  qotd: { ky: 'Күндүн суроосу', ru: 'Вопрос дня', en: 'Question of the day' },
  qotdShort: { ky: 'Суроо', ru: 'Вопрос', en: 'Question' },
  today: { ky: 'Бүгүн', ru: 'Сегодня', en: 'Today' },
  past: { ky: 'Мурунку суроолор', ru: 'Прошлые вопросы', en: 'Past questions' },
  answerToSee: { ky: 'Жыйынтыкты көрүү үчүн жооп бериңиз', ru: 'Ответьте, чтобы увидеть результаты', en: 'Answer to see the results' },
  signInToVote: { ky: 'Жооп берүү үчүн кириңиз', ru: 'Войдите, чтобы ответить', en: 'Sign in to answer' },
  yourAnswer: { ky: 'сиздин жообуңуз', ru: 'ваш ответ', en: 'your answer' },
  votes: { ky: 'добуш', ru: 'голосов', en: 'votes' },
  average: { ky: 'орточо', ru: 'среднее', en: 'average' },
  closed: { ky: 'Добуш берүү жабылды', ru: 'Голосование закрыто', en: 'Voting closed' },
  notVoted: { ky: 'сиз добуш берген жоксуз', ru: 'вы не голосовали', en: 'you did not vote' },
  tooFew: { ky: 'Азырынча жооптор аз: пайыздар 5 добуштан кийин көрүнөт.', ru: 'Пока мало ответов: проценты появятся с 5 голосов.', en: 'Too few answers yet: percentages appear at 5 votes.' },
  noPoll: { ky: 'Азырынча суроо жок. Эртең кайрылыңыз!', ru: 'Вопроса пока нет. Загляните завтра!', en: 'No question yet. Come back tomorrow!' },
  loadMore: { ky: 'Дагы көрсөтүү', ru: 'Показать ещё', en: 'Show more' },
  error: { ky: 'Бир нерсе туура эмес болду', ru: 'Что-то пошло не так', en: 'Something went wrong' },
  retry: { ky: 'Кайра аракет кылуу', ru: 'Повторить', en: 'Try again' },
  // Install
  installTitle: { ky: 'BooGoo\'ну орнотуңуз', ru: 'Установите BooGoo', en: 'Install BooGoo' },
  installIos: { ky: 'Ылдыйдагы «Бөлүшүү» баскычын, андан кийин «Башкы экранга» дегенди басыңыз. Колдонмо толук экранда ачылат.', ru: 'Нажмите «Поделиться» внизу, затем «На экран Домой». Приложение откроется на весь экран.', en: 'Tap Share at the bottom, then "Add to Home Screen". The app opens full screen.' },
  installAndroid: { ky: 'Толук экранда колдонуу үчүн BooGoo\'ну башкы экранга кошуңуз.', ru: 'Добавьте BooGoo на главный экран: откроется на весь экран.', en: 'Add BooGoo to your home screen to use it full screen.' },
  install: { ky: 'Орнотуу', ru: 'Установить', en: 'Install' },
  later: { ky: 'Кийинчерээк', ru: 'Позже', en: 'Later' },
  version: { ky: 'Версия', ru: 'Версия', en: 'Version' },
  updateReady: { ky: 'Жаңы версия даяр', ru: 'Доступна новая версия', en: 'A new version is ready' },
  reload: { ky: 'Жаңылоо', ru: 'Обновить', en: 'Reload' },
  spaceHome: { ky: 'Үй', ru: 'Дом', en: 'Home' },
  spaceTools: { ky: 'Куралдар', ru: 'Инструменты', en: 'Tools' },
  spaceSearch: { ky: 'Издөө', ru: 'Поиск', en: 'Search' },
  spaceSky: { ky: 'Асман', ru: 'Небо', en: 'Sky' },
  spaceMe: { ky: 'Мен', ru: 'Я', en: 'Me' },
  openMenu: { ky: 'Менюну ачуу', ru: 'Открыть меню', en: 'Open menu' },
  closeMenu: { ky: 'Менюну жабуу', ru: 'Закрыть меню', en: 'Close menu' },
  greetMorning: { ky: 'Кутман таң', ru: 'Доброе утро', en: 'Good morning' },
  greetDay: { ky: 'Кутман күн', ru: 'Добрый день', en: 'Good afternoon' },
  greetEvening: { ky: 'Кутман кеч', ru: 'Добрый вечер', en: 'Good evening' },
  greetNight: { ky: 'Бейпил түн', ru: 'Доброй ночи', en: 'Good night' },
  yourWidgets: { ky: 'Сиздин виджеттер', ru: 'Ваши виджеты', en: 'Your widgets' },
  searchPlaceholder: { ky: 'Адамдар, виджеттер, жөндөөлөр…', ru: 'Люди, виджеты, настройки…', en: 'People, widgets, settings…' },
  nothingFound: { ky: 'Эч нерсе табылган жок', ru: 'Ничего не найдено', en: 'Nothing found' },
  sectionSpaces: { ky: 'Бөлүмдөр', ru: 'Разделы', en: 'Spaces' },
  sectionWidgets: { ky: 'Виджеттер', ru: 'Виджеты', en: 'Widgets' },
  sectionActions: { ky: 'Аракеттер', ru: 'Действия', en: 'Actions' },
  youAreCenter: { ky: 'Сиз өз асманыңыздын борборусуз, Темир Казык сыяктуу.', ru: 'Вы — центр своего неба, как Полярная звезда.', en: 'You are the centre of your sky, like the Pole Star.' },
  you: { ky: 'Сиз', ru: 'Вы', en: 'You' },
  friends: { ky: 'Достор', ru: 'Друзья', en: 'Friends' },
  mayKnow: { ky: 'Тааныш болушуңуз мүмкүн', ru: 'Возможно, вы знакомы', en: 'People you may know' },
  sampleData: { ky: 'үлгү маалымат', ru: 'пример данных', en: 'sample data' },
  inviteFriends: { ky: 'Досторду чакыруу', ru: 'Пригласить друзей', en: 'Invite friends' },
  inviteSoon: { ky: 'Чакыруулар жакында иштей баштайт.', ru: 'Приглашения скоро заработают.', en: 'Invitations are coming soon.' },
  listView: { ky: 'Тизме', ru: 'Список', en: 'List' },
  skyView: { ky: 'Асман', ru: 'Небо', en: 'Sky' },
  settings: { ky: 'Жөндөөлөр', ru: 'Настройки', en: 'Settings' },
  backToProfile: { ky: 'Профилге кайтуу', ru: 'К профилю', en: 'Back to profile' },
  profileIncomplete: { ky: 'Профилди толуктаңыз: туулган күн жана жынысы.', ru: 'Заполните профиль: дата рождения и пол.', en: 'Complete your profile: birth date and gender.' },
  chooseLanguage: { ky: 'Тилди тандаңыз', ru: 'Выберите язык', en: 'Choose your language' },
  continue: { ky: 'Улантуу', ru: 'Продолжить', en: 'Continue' },
  signedOutMe: { ky: 'Профилиңизди көрүү үчүн кириңиз.', ru: 'Войдите, чтобы увидеть свой профиль.', en: 'Sign in to see your profile.' },
  cityBishkek: { ky: 'Бишкек', ru: 'Бишкек', en: 'Bishkek' },
  open: { ky: 'Ачуу', ru: 'Открыть', en: 'Open' },
  sky3dUnavailable: { ky: '3D асман бул түзмөктө иштебейт, тизме көрсөтүлдү.', ru: '3D-небо недоступно на этом устройстве, показан список.', en: 'The 3D sky is not available on this device, so here is a list.' },
  mutual: { ky: 'жалпы дос', ru: 'общ. друзей', en: 'mutual' },
  member: { ky: 'мүчө', ru: 'участник', en: 'member' },
  whatsNew: { ky: 'Жаңылыктар', ru: 'Что нового', en: 'What\'s new' },
  gotIt: { ky: 'Түшүндүм', ru: 'Понятно', en: 'Got it' },
  newMark: { ky: 'жаңы', ru: 'новое', en: 'new' },
  versionShort: { ky: 'версия', ru: 'версия', en: 'version' },
  // ky: draft
  skyEmpty: { ky: 'Асманыңыз азырынча бош. Досторуңузду чакыруу мүмкүнчүлүгү жакында келет.', ru: 'Ваше небо пока пустое. Скоро вы сможете приглашать друзей.', en: 'Your sky is empty for now. Inviting friends is coming soon.' },
} satisfies Record<string, Localized>

export type Key = keyof typeof dict
export const t = (k: Key) => loc(dict[k])

/** Kyrgyz and English nouns after numbers: ky keeps the singular ("5 добуш"); ru has three forms. */
export function plural(n: number, forms: { en: [string, string]; ru: [string, string, string]; ky: string }) {
  if (lang.value === 'ky') return forms.ky
  if (lang.value === 'en') return n === 1 ? forms.en[0] : forms.en[1]
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms.ru[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms.ru[1]
  return forms.ru[2]
}
export const fmtNumber = (n: number) => n.toLocaleString(LOCALE[lang.value])
export const votesLabel = (n: number) =>
  `${fmtNumber(n)} ${plural(n, { en: ['vote', 'votes'], ru: ['голос', 'голоса', 'голосов'], ky: 'добуш' })}`

// Many browsers have no Kyrgyz calendar data and would print English, so Kyrgyz dates are formatted here.
const KY_DAYS = ['Жекшемби', 'Дүйшөмбү', 'Шейшемби', 'Шаршемби', 'Бейшемби', 'Жума', 'Ишемби']
const KY_DAYS_SHORT = ['Жк', 'Дш', 'Шш', 'Шр', 'Бш', 'Жм', 'Иш']
const KY_MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']
const kyIntl = Intl.DateTimeFormat.supportedLocalesOf('ky').length > 0

/** A date as "Thursday, 3 December" in the current language. `tz` defaults to Bishkek. */
export function fmtDate(d: Date, style: 'long' | 'short' = 'long', tz = 'Asia/Bishkek') {
  if (lang.value === 'ky' && !kyIntl) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'numeric' }).formatToParts(d)
    const get = (t: string) => parts.find((p) => p.type === t)!.value
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
    const day = `${get('day')}-${KY_MONTHS[Number(get('month')) - 1]}`
    return `${(style === 'long' ? KY_DAYS : KY_DAYS_SHORT)[wd]}, ${day}`
  }
  return d.toLocaleDateString(LOCALE[lang.value], { timeZone: tz, weekday: style, day: 'numeric', month: 'long' })
}

export const formatDay = (iso: string) => fmtDate(new Date(iso + 'T12:00:00Z'), 'short', 'UTC')
