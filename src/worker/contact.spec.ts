// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import worker from './contact'

afterEach(() => vi.unstubAllGlobals())

const setup = () => {
  const send = vi.fn().mockResolvedValue(undefined)
  return {
    send,
    env: {
      ASSETS: { fetch: vi.fn().mockResolvedValue(new Response('asset')) },
      CONTACT_EMAIL: { send },
      CONTACT_FROM: 'contact@example.com',
      CONTACT_TO: 'owner@example.com',
      TURNSTILE_SECRET_KEY: 'secret',
    },
  }
}

const submit = (origin = 'https://example.com', fields = {}) =>
  new Request('https://example.com/api/contact', {
    method: 'POST',
    headers: { Origin: origin },
    body: JSON.stringify({
      name: ' 山田 太郎 ',
      email: 'visitor@example.com',
      message: 'Hello',
      token: 'token',
      ...fields,
    }),
  })

it('sends verified messages with contact details', async () => {
  const { send, env } = setup()
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json({
        success: true,
        hostname: 'example.com',
        action: 'contact',
      })
    )
  )
  expect((await worker.fetch(submit(undefined, { to: 'different@example.com' }), env)).status).toBe(
    204
  )
  expect(send).toHaveBeenCalledWith({
    from: 'contact@example.com',
    to: 'owner@example.com',
    replyTo: 'visitor@example.com',
    subject: 'mieze illustration お問い合わせ',
    text: `お名前：山田 太郎\n返信先メールアドレス：visitor@example.com\n\nお問い合わせ内容\nHello`,
  })
})

it('rejects a Turnstile token for a different hostname', async () => {
  const { send, env } = setup()
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      Response.json({
        success: true,
        hostname: 'different.example.com',
        action: 'contact',
      })
    )
  )
  expect((await worker.fetch(submit(), env)).status).toBe(403)
  expect(send).not.toHaveBeenCalled()
})

it('rejects cross-origin requests and invalid input before verification', async () => {
  const { send, env } = setup()
  const verify = vi.fn()
  vi.stubGlobal('fetch', verify)
  expect((await worker.fetch(submit('https://different.example.com'), env)).status).toBe(403)
  expect((await worker.fetch(submit(undefined, { message: '' }), env)).status).toBe(400)
  expect((await worker.fetch(submit(undefined, { name: 'A\nB' }), env)).status).toBe(400)
  expect((await worker.fetch(submit(undefined, { name: 42 }), env)).status).toBe(400)
  for (const name of [undefined, '', ' 　']) {
    expect((await worker.fetch(submit(undefined, { name }), env)).status).toBe(400)
  }
  expect(verify).not.toHaveBeenCalled()
  expect(send).not.toHaveBeenCalled()
})

it('serves static assets and keeps sending disabled without configuration', async () => {
  const { env } = setup()
  expect(await (await worker.fetch(new Request('https://example.com/contact'), env)).text()).toBe(
    'asset'
  )
  expect((await worker.fetch(submit(), { ASSETS: env.ASSETS })).status).toBe(503)
})
