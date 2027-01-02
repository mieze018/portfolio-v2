type ContactEnv = {
  ASSETS: { fetch(request: Request): Promise<Response> }
  CONTACT_EMAIL?: {
    send(message: {
      from: string
      to: string
      replyTo: string
      subject: string
      text: string
    }): Promise<unknown>
  }
  CONTACT_FROM?: string
  CONTACT_TO?: string
  TURNSTILE_SECRET_KEY?: string
}

const maxBodyBytes = 32_768

export default {
  async fetch(request: Request, env: ContactEnv) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/contact') return env.ASSETS.fetch(request)
    if (request.method !== 'POST')
      return new Response(null, { status: 405, headers: { Allow: 'POST' } })
    if (request.headers.get('Origin') !== url.origin) return new Response(null, { status: 403 })
    const { CONTACT_EMAIL, CONTACT_FROM, CONTACT_TO, TURNSTILE_SECRET_KEY } = env
    if (!CONTACT_EMAIL || !CONTACT_FROM || !CONTACT_TO || !TURNSTILE_SECRET_KEY)
      return new Response(null, { status: 503 })

    try {
      const reader = request.body?.getReader()
      if (!reader) return new Response(null, { status: 400 })
      const decoder = new TextDecoder()
      let size = 0
      let body = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > maxBodyBytes) {
          await reader.cancel()
          return new Response(null, { status: 413 })
        }
        body += decoder.decode(value, { stream: true })
      }
      body += decoder.decode()
      let fields: unknown
      try {
        fields = JSON.parse(body)
      } catch {
        return new Response(null, { status: 400 })
      }
      if (!fields || typeof fields !== 'object') return new Response(null, { status: 400 })
      const { name, email, message, token } = fields as Record<string, unknown>
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        /[\r\n\u2028\u2029]/.test(name) ||
        typeof email !== 'string' ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof message !== 'string' ||
        !message.trim() ||
        message.length > 5000 ||
        typeof token !== 'string' ||
        !token ||
        token.length > 2048
      )
        return new Response(null, { status: 400 })

      const verification = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token }),
          signal: AbortSignal.timeout(8000),
        }
      )
      if (!verification.ok) return new Response(null, { status: 502 })
      const result = (await verification.json()) as {
        success: boolean
        hostname: string
        action: string
      }
      if (!result.success || result.hostname !== url.hostname || result.action !== 'contact')
        return new Response(null, { status: 403 })

      await CONTACT_EMAIL.send({
        from: CONTACT_FROM,
        to: CONTACT_TO,
        replyTo: email,
        subject: 'mieze illustration お問い合わせ',
        text: `お名前：${name.trim()}\n返信先メールアドレス：${email}\n\nお問い合わせ内容\n${message.trim()}`,
      })
      return new Response(null, { status: 204 })
    } catch {
      return new Response(null, { status: 502 })
    }
  },
}
