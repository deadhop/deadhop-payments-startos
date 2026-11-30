import { sdk } from './sdk'

// main holds the database, the service's own Nostr keys and the settings.
// public is rewritten from them at every start.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main'),
)
