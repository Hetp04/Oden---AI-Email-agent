import { describe, expect, it } from 'vitest'
import { rendererAssetPath } from '../../src/main/app/content-policy'

describe('renderer asset boundary', () => {
  it('serves the index and bundled assets from the renderer directory', () => {
    expect(rendererAssetPath('loop://app/', '/bundle/renderer')).toBe(
      '/bundle/renderer/index.html',
    )
    expect(
      rendererAssetPath('loop://app/assets/main.js', '/bundle/renderer'),
    ).toBe('/bundle/renderer/assets/main.js')
  })

  it.each([
    'https://app/index.html',
    'loop://other/index.html',
    'loop://user@app/index.html',
    'loop://app/%2e%2e%2fsecret',
    'loop://app/%5c..%5csecret',
    'loop://app/%00',
    'loop://app/%zz',
    'not a url',
  ])('rejects access outside the app: %s', (url) => {
    expect(rendererAssetPath(url, '/bundle/renderer')).toBeNull()
  })
})
