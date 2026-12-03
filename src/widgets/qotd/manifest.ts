import type { WidgetManifest } from '../types'

export default {
  id: 'qotd',
  kind: 'native',
  load: () => import('./Widget'),
  card: () => import('./Card'),
  title: { ru: 'Вопрос дня', en: 'Question of the day' },
  subtitle: { ru: 'Один вопрос каждый день', en: 'One question every day' },
  colors: ['#ff8a4c', '#f43f6e'],
  version: '1.1.0',
  changes: [
    { version: '1.1.0', date: '2026-12-03', notes: { ky: 'Кыргызча суроолор жана жооптор. Добуш бергениңизде башка виджеттерге билдирет.', ru: 'Вопросы и ответы на кыргызском. Сообщает другим виджетам, когда вы проголосовали.', en: 'Questions and answers in Kyrgyz. Tells other widgets when you vote.' } },
    { version: '1.0.0', date: '2026-11-29', notes: { ky: 'Биринчи версия', ru: 'Первая версия', en: 'First version' } },
  ],
  iconPath: 'M12 3a8.5 8.5 0 0 0-7.4 12.7L3.4 20l4.4-1.1A8.5 8.5 0 1 0 12 3Zm0 13.6a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Zm1.4-5.1c-.6.4-.7.6-.7 1.2v.3h-1.6v-.4c0-1 .4-1.6 1.2-2.2.6-.4.9-.7.9-1.3 0-.6-.5-1-1.2-1-.8 0-1.3.5-1.4 1.2H9c.1-1.6 1.3-2.7 3.1-2.7 1.7 0 2.9 1 2.9 2.4 0 1.1-.6 1.8-1.6 2.5Z',
} satisfies WidgetManifest
