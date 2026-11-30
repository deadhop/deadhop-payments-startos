import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/** StartOS state: the indexer chosen, and the values entered in Configure (setting name → value). */
export const shape = z.looseObject({
  indexer: z.enum(['electrs', 'fulcrum']).optional().catch(undefined),
  settings: z.record(z.string(), z.string()).catch({}),
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: '/store.json',
  },
  shape,
)
