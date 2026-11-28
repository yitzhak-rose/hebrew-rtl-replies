import { expect, test } from 'claude-code/testing'

const MSG = { plugin: 'hebrew-rtl-replies', component: 'AssistantMessage' } as const

const SAMPLE = [
  '# כותרת עם `code` ו-**English**',
  '',
  'פסקה עם [קישור](https://example.com), *נטוי*, ~~מחוק~~ ו-"Donald Knuth".',
  '',
  '- סעיף ראשון',
  '  - [x] סעיף מקונן',
  '',
  '> ציטוט בעברית',
  '',
  '| עמודה | Column |',
  '|---|---|',
  '| א | b |',
  '',
  '```py',
  'print("שלום")',
  '```',
  '',
  '---',
  '',
  'סוף.',
].join('\n')

test('a mixed Hebrew reply draws on the desktop without failing', async $ => {
  const ui = await $.ui.mount({ ...MSG, surface: 'desktop', props: { text: SAMPLE, isFirstOfReply: true } })
  expect(await ui.find({ type: 'Markdown' })).toBeDefined()
  expect(await ui.find({ type: 'Link' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /סעיף/ })).toBeDefined()
  await ui.unmount()
})

test('an English reply is left to the app', async $ => {
  const ui = await $.ui.mount({ ...MSG, surface: 'desktop', props: { text: 'Hello **world**', isFirstOfReply: true } })
  expect(await ui.find({ type: 'Text', text: /‫/ })).toBeUndefined()
  await ui.unmount()
})

test('the terminal is left alone', async $ => {
  const ui = await $.ui.mount({ ...MSG, surface: 'terminal', props: { text: 'שלום עולם', isFirstOfReply: true } })
  expect(await ui.find({ type: 'Text', text: /‫/ })).toBeUndefined()
  await ui.unmount()
})

test('the clean copy button copies the selection as it reads, and nothing without one', async ($, on) => {
  const copied: string[] = []
  let selected: { text: string } | undefined = { text: 'שלום' + String.fromCharCode(0xa0) + '\nל-\nReact' }
  on('ui.copy', (_, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  on('ui.selection', () => ({ value: selected }))
  on('ui.toast', () => ({ value: {} }))
  const ui = await $.ui.mount({ ...MSG, surface: 'desktop', requestId: 'r1', props: { text: 'שלום ל-React ולכולם.', isFirstOfReply: true } })
  const band = await $.ui.mount({ plugin: 'hebrew-rtl-replies', component: 'AbovePrompt', surface: 'desktop', props: {} })
  await band.press({ key: 'clean-copy' })
  await band.press({ key: 'clean-copy' })
  selected = undefined
  await band.press({ key: 'clean-copy' })
  expect(copied).toEqual(['שלום ל-React', 'שלום ל-React'])
  await band.unmount()
  await ui.unmount()
})
