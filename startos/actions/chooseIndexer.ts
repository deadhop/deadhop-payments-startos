import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { selectedIndexer } from '../utils'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  indexer: Value.select({
    name: 'Electrum server',
    description:
      'The Electrum server on this server that deadhop asks about your addresses. It must be installed and running.',
    default: 'fulcrum',
    values: { fulcrum: 'Fulcrum', electrs: 'Electrs' },
  }),
})

export const chooseIndexer = sdk.Action.withInput(
  'choose-indexer',
  {
    name: 'Choose indexer',
    description:
      'Choose the Electrum server deadhop watches the chain through: Fulcrum or Electrs on this server.',
    warning: null,
    allowedStatuses: 'any',
    group: 'Configuration',
    visibility: 'enabled',
  },
  inputSpec,
  async ({ effects }) => {
    const indexer = await selectedIndexer(effects)
    return indexer ? { indexer } : {}
  },
  async ({ effects, input }) => {
    await storeJson.merge(effects, { indexer: input.indexer })
  },
)
