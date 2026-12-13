import { setupManifest } from '@start9labs/start-sdk'
import release from '../../release.json'

// The image references come from release.json, which only `just bump` writes.
export const manifest = setupManifest({
  id: 'deadhop-payments',
  title: 'deadhop payments',
  license: 'MIT',
  packageRepo: 'https://github.com/deadhop/deadhop-payments-startos',
  upstreamRepo: 'https://github.com/deadhop/server',
  marketingUrl: 'https://deadhop.run',
  donationUrl: null,
  description: {
    short: {
      en_US: 'On-chain bitcoin payments from a service with no open port.',
    },
    long: {
      en_US:
        'Beta: deadhop is beta software, and there could be bugs. It has only been tested with small amounts, so start small, with sums you can afford to lose. Known problems are in the open issues at https://github.com/deadhop/server/issues. deadhop issues invoices, watches the chain through your Electrum server (electrs or Fulcrum) and reports payments, much as BTCPay Server does for simple invoicing. It never listens on a port: customers and you reach it only through Nostr relays, encrypted end to end, using ContextVM (MCP over Nostr). Payments go to your own wallet: you give it your account public key, and nothing on this server can spend what you receive.',
    },
  },
  volumes: ['main', 'public'],
  images: {
    server: {
      source: { dockerTag: release.images.server },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
    dashboard: {
      source: { dockerTag: release.images.dashboard },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})
