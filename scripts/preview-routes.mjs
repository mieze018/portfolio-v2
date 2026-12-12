import { readdirSync, writeFileSync } from 'node:fs'

const { WORKERS_CI, WORKERS_CI_BRANCH, WORKERS_CI_COMMIT_SHA } = process.env

if (WORKERS_CI === '1' && WORKERS_CI_BRANCH !== 'master') {
  const posts = readdirSync('dist/posts', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
  const manifest = { commit: WORKERS_CI_COMMIT_SHA, posts }
  writeFileSync('dist/preview-routes.json', JSON.stringify(manifest))
}
