import { T } from '@start9labs/start-sdk'
import profile from '../profile.json'
import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'

export const uiPort = 8080
export const serverUser = 'deadhop'

/** The settings offered in Configure: profile.json, the same file the Umbrel app is checked against. */
export type Setting = {
  name: string
  label: string
  required: boolean
  services: string[]
  note: string
  options?: string[]
  default?: string
}
export const settings: Setting[] = profile.settings

export type Indexer = 'electrs' | 'fulcrum'
export type IndexerChoice = Indexer | 'external'

// electrs and fulcrum are optional dependencies this package does not
// depend on at the npm level, so their host ids are literals. Both serve
// plain Electrum on 50001 over the bridge, reachable only from this server.
const INDEXER_HOSTS: Record<Indexer, { packageId: string; hostId: string }> = {
  electrs: { packageId: 'electrs', hostId: 'electrum' },
  fulcrum: { packageId: 'fulcrum', hostId: 'main' },
}

export async function selectedIndexer(
  effects: T.Effects,
): Promise<IndexerChoice | undefined> {
  return (await storeJson.read((s) => s.indexer).const(effects)) ?? undefined
}

/**
 * The Tor service's SOCKS proxy (`<ip>:9050` on the bridge), or null while
 * it is not installed: the host id and port tor-startos publishes for
 * dependents.
 */
export const torSocks = (effects: T.Effects) =>
  sdk.host
    .getBridgeAddress(effects, {
      packageId: 'tor',
      hostId: 'socks',
      internalPort: 9050,
      ssl: false,
    })
    .const()

/** Relays through Tor is on in Configure. */
export async function usesTor(effects: T.Effects): Promise<boolean> {
  const on = await storeJson
    .read((s) => s.settings?.DEADHOP_USE_TOR)
    .const(effects)
  return on === 'true'
}

/** The indexer's bridge address (`<ip>:50001`), or null while it is not running. */
export const electrumBridge = (effects: T.Effects, indexer: Indexer) =>
  sdk.host
    .getBridgeAddress(effects, {
      ...INDEXER_HOSTS[indexer],
      internalPort: 50001,
      ssl: false,
    })
    .const()
