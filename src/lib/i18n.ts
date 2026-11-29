import { signal } from '@preact/signals'

export type Lang = 'ru' | 'en'
export type Localized = { ru: string; en?: string }

const stored = localStorage.getItem('lang') as Lang | null
const fromPhone: Lang = navigator.language.toLowerCase().startsWith('en') ? 'en' : 'ru'
export const lang = signal<Lang>(stored ?? fromPhone)

export function setLang(l: Lang) {
  lang.value = l
  localStorage.setItem('lang', l)
  document.documentElement.lang = l
}
document.documentElement.lang = lang.value

/** Pick the current language from a {ru, en} value, falling back to Russian. */
export const loc = (v: Localized) => (lang.value === 'en' && v.en) || v.ru

const dict = {
  hello: { ru: 'Привет', en: 'Hi' },
  welcome: { ru: 'Добро пожаловать в BooGoo', en: 'Welcome to BooGoo' },
  apps: { ru: 'Приложения', en: 'Apps' },
  signIn: { ru: 'Войти', en: 'Sign in' },
  signOut: { ru: 'Выйти', en: 'Sign out' },
  signInTitle: { ru: 'Вход в BooGoo', en: 'Sign in to BooGoo' },
  signInWhy: { ru: 'Чтобы голосовать и видеть результаты.', en: 'To vote and see the results.' },
  withGoogle: { ru: 'Войти через Google', en: 'Continue with Google' },
  withApple: { ru: 'Войти через Apple', en: 'Continue with Apple' },
  soon: { ru: 'скоро', en: 'soon' },
  or: { ru: 'или', en: 'or' },
  email: { ru: 'Эл. почта', en: 'Email' },
  sendCode: { ru: 'Прислать код', en: 'Send me a code' },
  codeSent: { ru: 'Мы отправили 6-значный код на', en: 'We sent a 6-digit code to' },
  code: { ru: 'Код', en: 'Code' },
  verify: { ru: 'Войти', en: 'Sign in' },
  otherEmail: { ru: 'Другая почта', en: 'Use another email' },
  close: { ru: 'Закрыть', en: 'Close' },
  home: { ru: 'Домой', en: 'Home' },
  back: { ru: 'Назад', en: 'Back' },
  account: { ru: 'Аккаунт', en: 'Account' },
  language: { ru: 'Язык', en: 'Language' },
  demoMode: { ru: 'Демо-режим: данные хранятся только в этом браузере.', en: 'Demo mode: data is kept in this browser only.' },
  demoCode: { ru: 'Демо: ваш код', en: 'Demo: your code is' },
  // Question of the day
  qotd: { ru: 'Вопрос дня', en: 'Question of the day' },
  qotdShort: { ru: 'Вопрос', en: 'Question' },
  today: { ru: 'Сегодня', en: 'Today' },
  past: { ru: 'Прошлые вопросы', en: 'Past questions' },
  answerToSee: { ru: 'Ответьте, чтобы увидеть результаты', en: 'Answer to see the results' },
  signInToVote: { ru: 'Войдите, чтобы ответить', en: 'Sign in to answer' },
  yourAnswer: { ru: 'ваш ответ', en: 'your answer' },
  votes: { ru: 'голосов', en: 'votes' },
  average: { ru: 'среднее', en: 'average' },
  closed: { ru: 'Голосование закрыто', en: 'Voting closed' },
  notVoted: { ru: 'вы не голосовали', en: 'you did not vote' },
  tooFew: { ru: 'Пока мало ответов: проценты появятся с 5 голосов.', en: 'Too few answers yet: percentages appear at 5 votes.' },
  noPoll: { ru: 'Вопроса пока нет. Загляните завтра!', en: 'No question yet. Come back tomorrow!' },
  loadMore: { ru: 'Показать ещё', en: 'Show more' },
  error: { ru: 'Что-то пошло не так', en: 'Something went wrong' },
  retry: { ru: 'Повторить', en: 'Try again' },
  // Install
  installTitle: { ru: 'Установите BooGoo', en: 'Install BooGoo' },
  installIos: { ru: 'Нажмите «Поделиться» внизу, затем «На экран Домой». Приложение откроется на весь экран.', en: 'Tap Share at the bottom, then "Add to Home Screen". The app opens full screen.' },
  installAndroid: { ru: 'Добавьте BooGoo на главный экран: откроется на весь экран.', en: 'Add BooGoo to your home screen to use it full screen.' },
  install: { ru: 'Установить', en: 'Install' },
  later: { ru: 'Позже', en: 'Later' },
  version: { ru: 'Версия', en: 'Version' },
  updateReady: { ru: 'Доступна новая версия', en: 'A new version is ready' },
  reload: { ru: 'Обновить', en: 'Reload' },
} satisfies Record<string, Localized>

export type Key = keyof typeof dict
export const t = (k: Key) => loc(dict[k])

export function plural(n: number, en: [string, string], ru: [string, string, string]) {
  if (lang.value === 'en') return n === 1 ? en[0] : en[1]
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return ru[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return ru[1]
  return ru[2]
}
export const votesLabel = (n: number) => `${n.toLocaleString(lang.value)} ${plural(n, ['vote', 'votes'], ['голос', 'голоса', 'голосов'])}`

export const formatDay = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString(lang.value === 'en' ? 'en-GB' : 'ru-RU', { day: 'numeric', month: 'long', weekday: 'short' })
