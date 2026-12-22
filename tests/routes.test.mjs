import assert from 'node:assert/strict'
import test from 'node:test'

import { readFileSync } from 'node:fs'
import { transformWithOxc } from 'vite'
import { createMemoryHistory, createRouter } from 'vue-router'

// Compile the real TypeScript route table, leaving the page components lazy.
const source = readFileSync(new URL('../src/router/routes.ts', import.meta.url), 'utf8')
const { code } = await transformWithOxc(source, 'routes.ts')
const { default: routes } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const router = createRouter({ history: createMemoryHistory(), routes })

test('public pages and diary entries resolve inside the main layout', () => {
  for (const url of ['/', '/MyBlog', '/MyDiary', '/diaryDetail/42']) {
    const { matched } = router.resolve(url)
    assert.equal(matched.length, 2, url)
    assert.equal(matched[0].path, '/')
  }
  const detail = router.resolve('/diaryDetail/42?from=list')
  assert.equal(detail.params.id, '42')
  assert.equal(detail.query.from, 'list')
})

test('missing ids and unknown URLs resolve to the fallback page', () => {
  for (const url of ['/diaryDetail', '/unknown/path']) {
    assert.equal(router.resolve(url).matched.at(-1).path, '/:catchAll(.*)*')
  }
})
