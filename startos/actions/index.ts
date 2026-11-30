import { sdk } from '../sdk'
import { chooseIndexer } from './chooseIndexer'
import { configure } from './configure'

export const actions = sdk.Actions.of()
  .addAction(chooseIndexer)
  .addAction(configure)
