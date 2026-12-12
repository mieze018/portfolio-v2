import { readFileSync, writeFileSync } from 'node:fs'

const { WORKERS_CI, PUBLIC_TURNSTILE_SITE_KEY, CONTACT_FROM, CONTACT_TO } = process.env

// Only modify the disposable Workers Builds checkout, after Astro has built the site.
if (WORKERS_CI === '1' && PUBLIC_TURNSTILE_SITE_KEY) {
  if (!CONTACT_FROM || !CONTACT_TO) {
    throw new Error('Cloudflare contact requires CONTACT_FROM and CONTACT_TO')
  }

  const path = 'wrangler.jsonc'
  const config = JSON.parse(readFileSync(path, 'utf8'))
  const contact = {
    vars: { CONTACT_FROM, CONTACT_TO },
    send_email: [{ name: 'CONTACT_EMAIL', destination_address: CONTACT_TO }],
  }
  const deployment = { ...config, ...contact, previews: { ...config.previews, ...contact } }
  writeFileSync(path, JSON.stringify(deployment, null, 2))
}
