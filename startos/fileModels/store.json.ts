import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/**
 * StartOS state: the Electrum server chosen (an indexer on this server, or an
 * external one with its own address and network), and the values entered in
 * Configure (setting name → value).
 */
export const shape = z.looseObject({
  indexer: z
    .enum(['electrs', 'fulcrum', 'external'])
    .optional()
    .catch(undefined),
  external: z
    .object({
      host: z.string(),
      port: z.number(),
      tls: z.boolean(),
      fingerprint: z.string().optional(),
      network: z.enum(['bitcoin', 'testnet', 'signet', 'regtest']),
    })
    .optional()
    .catch(undefined),
  settings: z.record(z.string(), z.string()).catch({}),
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: '/store.json',
  },
  shape,
)
