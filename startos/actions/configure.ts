import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { settings } from '../utils'

const { InputSpec, Value } = sdk

// One field per setting in profile.json, the file the Umbrel app is checked
// against too: both platforms offer the same settings with the same notes.
const fields = Object.fromEntries(
  settings.map((s) => [
    s.name,
    s.options
      ? Value.select({
          name: s.label,
          description: s.note,
          default: s.default ?? s.options[0],
          values: Object.fromEntries(s.options.map((o) => [o, o])),
        })
      : Value.text({
          name: s.label,
          description: s.note,
          default: s.default ?? null,
          required: s.required,
        }),
  ]),
)

const inputSpec = InputSpec.of(fields)

export const configure = sdk.Action.withInput(
  'configure',
  {
    name: 'Configure',
    description:
      'The account key payments go to, who may operate the service, and its relays. The setup page in the dashboard says what to enter.',
    warning: null,
    allowedStatuses: 'any',
    group: 'Configuration',
    visibility: 'enabled',
  },
  inputSpec,
  async ({ effects }) =>
    (await storeJson.read((s) => s.settings).const(effects)) ?? {},
  async ({ effects, input }) => {
    // Keep only what was entered: an empty field leaves the setting unset,
    // and so does "false" (a select always has a value). That matches Umbrel,
    // where an untouched setting is absent, and keeps a service with no
    // operator yet in setup mode.
    const values: Record<string, string> = {}
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim() !== '' && v !== 'false')
        values[k] = v.trim()
    }
    // Replace, not merge: a field emptied here must disappear from the service.
    const store = await storeJson.read().once()
    await storeJson.write(effects, { ...store, settings: values })
  },
)
