import { sdk } from './sdk'
import { selectedIndexer, usesTor } from './utils'

// One Electrum server, chosen in "Choose indexer": either is optional until
// chosen, then required to be running.
const electrs = sdk.Dependency.optional('electrs', {
  description: {
    en_US: 'The Electrum server deadhop asks about your addresses.',
  },
  metadata: {
    title: 'Electrs',
    icon: 'https://raw.githubusercontent.com/Start9Labs/electrs-startos/refs/heads/master/icon.svg',
  },
  versionRange: '>=0.11.1:11',
  kind: 'running',
  healthChecks: ['electrs', 'sync'],
  enabled: async ({ effects }) =>
    (await selectedIndexer(effects)) === 'electrs',
})

const fulcrum = sdk.Dependency.optional('fulcrum', {
  description: {
    en_US: 'The Electrum server deadhop asks about your addresses.',
  },
  metadata: {
    title: 'Fulcrum',
    icon: 'https://raw.githubusercontent.com/Start9Labs/fulcrum-startos/master/icon.png',
  },
  versionRange: '>=2.1.1:8',
  kind: 'running',
  healthChecks: ['primary', 'sync-progress'],
  enabled: async ({ effects }) =>
    (await selectedIndexer(effects)) === 'fulcrum',
})

// The Tor service, for Relays through Tor: required to run while it is on.
const tor = sdk.Dependency.optional('tor', {
  description: {
    en_US:
      'The Tor proxy deadhop sends relay connections through when Relays through Tor is on.',
  },
  metadata: {
    title: 'Tor',
    icon: 'https://raw.githubusercontent.com/Start9Labs/tor-startos/master/icon.svg',
  },
  versionRange: '>=0.4.9.12:2',
  kind: 'running',
  healthChecks: [],
  enabled: async ({ effects }) => usesTor(effects),
})

export const dependencies = sdk.Dependencies.of()
  .addDependency(electrs)
  .addDependency(fulcrum)
  .addDependency(tor)
