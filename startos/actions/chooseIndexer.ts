import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { selectedIndexer } from '../utils'

const { InputSpec, Value, Variants } = sdk

const inputSpec = InputSpec.of({
  indexer: Value.union({
    name: 'Electrum server',
    description:
      'The Electrum server deadhop asks about your addresses. Fulcrum or Electrs on this server must be installed and synced. An external server is for one you run elsewhere: use your own, since it learns which addresses are yours.',
    default: 'fulcrum',
    variants: Variants.of({
      fulcrum: { name: 'Fulcrum on this server', spec: InputSpec.of({}) },
      electrs: { name: 'Electrs on this server', spec: InputSpec.of({}) },
      external: {
        name: 'External Electrum server (advanced)',
        spec: InputSpec.of({
          host: Value.text({
            name: 'Host',
            description:
              'Its address as this server reaches it: an IP address or a hostname.',
            default: null,
            required: true,
            placeholder: '192.168.1.10',
          }),
          port: Value.number({
            name: 'Port',
            description: 'By convention 50001 plain, 50002 with TLS.',
            default: 50002,
            required: true,
            min: 1,
            max: 65535,
            integer: true,
          }),
          tls: Value.toggle({
            name: 'TLS',
            description:
              'Connect with TLS. Plain TCP to another machine shows your addresses to anyone on the way.',
            default: true,
          }),
          fingerprint: Value.text({
            name: 'Certificate fingerprint (TLS)',
            description:
              'The SHA-256 fingerprint of its certificate, as deadhop fingerprint prints it, for a self-signed one. Leave empty for a certificate from a public authority.',
            default: null,
            required: false,
            placeholder: '64 hex characters',
            patterns: [
              {
                regex: '^([0-9a-fA-F]{2}:?){31}[0-9a-fA-F]{2}$',
                description: '64 hex characters, colons allowed',
              },
            ],
          }),
          network: Value.select({
            name: 'Bitcoin network',
            description: 'The chain that server indexes.',
            default: 'bitcoin',
            values: {
              bitcoin: 'Mainnet',
              testnet: 'Testnet',
              signet: 'Signet',
              regtest: 'Regtest',
            },
          }),
        }),
      },
    }),
  }),
})

export const chooseIndexer = sdk.Action.withInput(
  'choose-indexer',
  {
    name: 'Choose indexer',
    description:
      'Choose the Electrum server deadhop watches the chain through: Fulcrum or Electrs on this server, or an external one.',
    warning: null,
    allowedStatuses: 'any',
    group: 'Configuration',
    visibility: 'enabled',
  },
  inputSpec,
  async ({ effects }) => {
    const store = await storeJson.read().const(effects)
    const indexer = await selectedIndexer(effects)
    if (!indexer) return {}
    if (indexer !== 'external' || !store?.external)
      return {
        indexer: { selection: indexer === 'external' ? 'fulcrum' : indexer },
      }
    return {
      indexer: { selection: 'external' as const, value: store.external },
    }
  },
  async ({ effects, input }) => {
    const choice = input.indexer
    if (choice.selection === 'external') {
      const { host, port, tls, network, fingerprint } = choice.value
      const pin = fingerprint?.replace(/:/g, '').toLowerCase() || undefined
      await storeJson.merge(effects, {
        indexer: 'external',
        external: { host: host.trim(), port, tls, network, fingerprint: pin },
      })
    } else {
      await storeJson.merge(effects, { indexer: choice.selection })
    }
  },
)
