import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

export class FieldEncryption {
  constructor(private readonly key: Buffer) {
    if (key.length !== 32) throw new Error('Invalid local encryption key')
  }
  encrypt(value: unknown, context: string): Buffer {
    const nonce = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.key, nonce)
    cipher.setAAD(Buffer.from(context))
    const content = Buffer.concat([
      cipher.update(JSON.stringify(value), 'utf8'),
      cipher.final(),
    ])
    return Buffer.concat([nonce, cipher.getAuthTag(), content])
  }
  decrypt(value: Buffer, context: string): unknown {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      value.subarray(0, 12),
    )
    decipher.setAAD(Buffer.from(context))
    decipher.setAuthTag(value.subarray(12, 28))
    return JSON.parse(
      Buffer.concat([
        decipher.update(value.subarray(28)),
        decipher.final(),
      ]).toString('utf8'),
    )
  }
}
