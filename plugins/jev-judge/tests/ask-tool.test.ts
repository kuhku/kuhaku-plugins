import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const TOOL = 'mcp__jev-judge__ask'

const STATE = { goal: 'Pick a license for a small CLI.' }
const QUESTIONS = {
  license: {
    type: 'choice',
    instructions: 'Given `goal`, which license fits better?',
    criteria: { mit: 'MIT license.', apache: 'Apache 2.0 license.' },
  },
}
const ANSWERS = {
  license: { type: 'choice', choice: 'mit', confidence: 0.6, probabilities: { mit: 0.8, apache: 0.2 } },
}

/** エンジンの代わり: tool の登録を受け、Jev API への送信を記録する。 */
const standIn = (on: On, response: { status: number; body: unknown }) => {
  const sent: { jev?: any; auth?: string; url?: string } = {}
  on('tool.register', ($, e) => ({ value: { tool: `mcp__jev-judge__${e.name}` } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('http.fetch', ($, e) => {
    sent.url = e.url
    sent.jev = JSON.parse((e.init?.body as string | undefined) ?? '{}')
    sent.auth = e.init?.headers?.Authorization
    const ok = response.status >= 200 && response.status < 300
    return { value: { status: response.status, ok, headers: {}, text: JSON.stringify(response.body) } }
  })
  return sent
}

const start = ($: any) => $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

test('ask tool: 固定した版で Jev に送り、model と answers を返す', async ($, on) => {
  mock.env(on, { TYPESAFE_API_KEY: 'k' })
  const sent = standIn(on, { status: 200, body: { model: 'jev-1.14.0', answers: ANSWERS, usage: {} } })
  await start($)

  const res = await $.tool.call({ tool: TOOL, state: STATE, questions: QUESTIONS } as never)

  expect(sent.url).toBe('https://api.typesafe.ai/v1/systemone')
  expect(sent.jev).toEqual({ model: 'jev-1.14.0', state: STATE, questions: QUESTIONS })
  // セッションは tool の結果に文字列（か content ブロック）しか受け付けないので、JSON 文字列で返す
  expect(typeof res.result).toBe('string')
  expect(JSON.parse(res.result as string)).toEqual({ model: 'jev-1.14.0', answers: ANSWERS })
})

test('ask tool: 設定の api_key を環境変数より優先する', { options: { api_key: 'from-config' } }, async ($, on) => {
  mock.env(on, { TYPESAFE_API_KEY: 'from-env' })
  const sent = standIn(on, { status: 200, body: { model: 'jev-1.14.0', answers: ANSWERS } })
  await start($)

  await $.tool.call({ tool: TOOL, state: STATE, questions: QUESTIONS } as never)

  expect(sent.auth).toBe('Bearer from-config')
})

test('ask tool: 設定が無ければ環境変数のキーを使う', async ($, on) => {
  mock.env(on, { TYPESAFE_API_KEY: 'from-env' })
  const sent = standIn(on, { status: 200, body: { model: 'jev-1.14.0', answers: ANSWERS } })
  await start($)

  await $.tool.call({ tool: TOOL, state: STATE, questions: QUESTIONS } as never)

  expect(sent.auth).toBe('Bearer from-env')
})

test('ask tool: キーが無ければ設定のしかたを添えてエラーにする', async ($, on) => {
  mock.env(on, {})
  const sent = standIn(on, { status: 200, body: {} })
  await start($)

  const res = await $.tool.call({ tool: TOOL, state: STATE, questions: QUESTIONS } as never)

  // tool.run の { deny } は、呼んだ側には isError と text で届く
  expect(res.isError).toBe(true)
  expect(res.text).toBe('API キーがありません（/plugin configure jev-judge@kuhaku-plugins で設定）')
  expect(sent.jev).toBeUndefined()
})

test('ask tool: API のエラーは状態コードと本文を添えてエラーにする', async ($, on) => {
  mock.env(on, { TYPESAFE_API_KEY: 'k' })
  standIn(on, { status: 422, body: { error: 'bad question' } })
  await start($)

  const res = await $.tool.call({ tool: TOOL, state: STATE, questions: QUESTIONS } as never)

  expect(res.isError).toBe(true)
  expect(res.text).toBe('Jev API が 422 を返しました: {"error":"bad question"}')
})
