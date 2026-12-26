import { safeStorage } from 'electron'
import { randomBytes } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { FieldEncryption } from './encryption'

export async function openEncryption(
  directory: string,
): Promise<FieldEncryption> {
  if (!(await safeStorage.isAsyncEncryptionAvailable()))
    throw new Error('OS encryption is unavailable')
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const path = join(directory, 'local-key.bin')
  let key: string
  try {
    const result = await safeStorage.decryptStringAsync(await readFile(path))
    key = result.result
    if (result.shouldReEncrypt)
      await writeFile(path, await safeStorage.encryptStringAsync(key), {
        mode: 0o600,
      })
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== 'ENOENT'
    )
      throw error
    key = randomBytes(32).toString('base64')
    await writeFile(path, await safeStorage.encryptStringAsync(key), {
      flag: 'wx',
      mode: 0o600,
    })
  }
  return new FieldEncryption(Buffer.from(key, 'base64'))
}
