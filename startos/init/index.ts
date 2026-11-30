import { configure } from '../actions/configure'
import { chooseIndexer } from '../actions/chooseIndexer'
import { actions } from '../actions'
import { restoreInit } from '../backups'
import { dependencies } from '../dependencies'
import { storeJson } from '../fileModels/store.json'
import { setInterfaces } from '../interfaces'
import { sdk } from '../sdk'
import { versionGraph } from '../versions'

// Ask for the indexer before the first start (nothing to watch without one);
// Configure can wait: the dashboard's setup page leads to it.
const tasks = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()
  if (!store?.indexer)
    await sdk.action.createOwnTask(effects, chooseIndexer, 'critical', {
      reason: 'Choose the Electrum server deadhop watches the chain through',
    })
  if (!store?.settings?.DEADHOP_XPUB)
    await sdk.action.createOwnTask(effects, configure, 'important', {
      reason:
        'Open the dashboard for the setup page, then enter its values here',
    })
})

export const init = sdk.setupInit(
  restoreInit,
  versionGraph,
  setInterfaces,
  actions,
  dependencies,
  tasks,
)

export const uninit = sdk.setupUninit(versionGraph)
