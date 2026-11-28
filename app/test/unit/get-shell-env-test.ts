import { describe, it } from 'node:test'
import assert from 'node:assert'
import { getShellEnv } from '../../src/lib/hooks/get-shell-env'
import { SupportedHooksEnvShell } from '../../src/lib/hooks/config'
import { getPrintenvzPath } from 'printenvz'

describe('getShellEnv', () => {
  const shellKinds: ReadonlyArray<SupportedHooksEnvShell | undefined> =
    __WIN32__ ? ['git-bash', 'pwsh', 'powershell', 'cmd'] : [undefined]

  for (const shellKind of shellKinds) {
    const label = shellKind ?? 'default shell'
    it(`returns an env containing PATH (${label})`, async () => {
      const result = await getShellEnv(undefined, shellKind, getPrintenvzPath())

      assert.equal(result.kind, 'success')

      if (result.kind !== 'success') {
        return
      }

      const pathKey = Object.keys(result.env).find(
        k => k.toLowerCase() === 'path'
      )

      assert.notEqual(
        pathKey,
        undefined,
        `Expected env to contain a PATH key but got keys: ${Object.keys(
          result.env
        ).join(', ')}`
      )
    })

    if (shellKind === 'powershell' || shellKind === 'pwsh') {
      it(`passes PATHEXT to the shell (${label})`, async t => {
        const pathext = process.env.PATHEXT
        t.after(() => {
          if (pathext === undefined) {
            delete process.env.PATHEXT
          } else {
            process.env.PATHEXT = pathext
          }
        })
        process.env.PATHEXT = '.COM;.EXE;.CMD'
        const result = await getShellEnv(
          undefined,
          shellKind,
          getPrintenvzPath()
        )
        const env = result.kind === 'success' ? result.env : {}
        const key = Object.keys(env).find(k => k.toUpperCase() === 'PATHEXT')
        const exts = (key && env[key]?.toUpperCase().split(';')) || []
        assert.ok(exts.includes('.EXE'), `${exts}`)
        assert.ok(exts.includes('.CMD'), `${exts}`)
      })
    }
  }
})
