import type { FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'

type Turnstile = {
  render(element: HTMLElement, options: { sitekey: string; action: string }): string
  reset(id: string): void
  remove(id: string): void
}

let loading: Promise<Turnstile> | undefined

const loadTurnstile = () => {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => {
      const api = (window as Window & { turnstile?: Turnstile }).turnstile
      if (api) resolve(api)
      else reject(new Error('Turnstile unavailable'))
    }
    script.onerror = () => reject(new Error('Turnstile unavailable'))
    document.head.append(script)
  }).catch((error: unknown) => {
    loading = undefined
    throw error
  })
  return loading
}

export const useCloudflareContact = (siteKey: string) => {
  const container = useRef<HTMLDivElement>(null)
  const widget = useRef<{ api: Turnstile; id: string } | null>(null)
  const pending = useRef(false)
  const [state, setState] = useState({
    submitting: false,
    succeeded: false,
  })
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void loadTurnstile()
      .then((api) => {
        if (active && container.current)
          widget.current = {
            api,
            id: api.render(container.current, { sitekey: siteKey, action: 'contact' }),
          }
      })
      .catch(() => {
        if (active) setError('認証を読み込めませんでした。 / Could not load verification.')
      })
    return () => {
      active = false
      if (widget.current) widget.current.api.remove(widget.current.id)
      widget.current = null
    }
  }, [siteKey])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending.current) return

    const form = new FormData(event.currentTarget)
    const token = form.get('cf-turnstile-response')
    if (!token) {
      setError('認証を完了してください。 / Please complete verification.')
      return
    }

    setError('')
    pending.current = true
    setState((previous) => ({ ...previous, submitting: true }))
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          message: form.get('message'),
          token,
        }),
      })
      if (!response.ok) throw new Error('Send failed')
      setState((previous) => ({ ...previous, succeeded: true }))
    } catch {
      setError('送信できませんでした。 / Could not send your message.')
      if (widget.current) widget.current.api.reset(widget.current.id)
    } finally {
      pending.current = false
      setState((previous) => ({ ...previous, submitting: false }))
    }
  }

  return { state, error, handleSubmit, container }
}
