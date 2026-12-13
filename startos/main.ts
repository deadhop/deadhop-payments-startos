import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'
import {
  electrumBridge,
  selectedIndexer,
  serverUser,
  settings,
  uiPort,
} from './utils'

const defaultRelays =
  settings.find((s) => s.name === 'DEADHOP_RELAYS')?.default ?? ''

export const main = sdk.setupMain(async ({ effects }) => {
  const store = await storeJson.read().const(effects)
  const { DEADHOP_DASHBOARD_RELAYS, ...entered } = store?.settings ?? {}
  const dashboardRelays =
    DEADHOP_DASHBOARD_RELAYS ??
    settings.find((s) => s.name === 'DEADHOP_DASHBOARD_RELAYS')?.default ??
    ''
  const indexer = await selectedIndexer(effects)
  // An indexer on this server: its bridge address, on mainnet (the only
  // chain StartOS's Bitcoin runs). An external one: the address and network
  // entered in Choose indexer.
  const external = indexer === 'external' ? store?.external : undefined
  const electrum = external
    ? `${external.tls ? 'tls://' : ''}${external.host}:${external.port}`
    : indexer && indexer !== 'external'
      ? await electrumBridge(effects, indexer)
      : null

  // The service: only outbound connections, to the relays and to the chosen
  // Electrum server. Without operators yet it waits in setup mode, and the
  // dashboard's setup page says what to enter in Configure.
  const env: Record<string, string> = {
    DEADHOP_NETWORK: external?.network ?? 'bitcoin',
    DEADHOP_DATA_DIR: '/data',
    DEADHOP_PUBLIC_DIR: '/public',
    DEADHOP_RELAYS: defaultRelays,
    ...entered,
  }
  if (electrum) env.DEADHOP_ELECTRUM = electrum
  if (external?.tls && external.fingerprint)
    env.DEADHOP_ELECTRUM_CERT_SHA256 = external.fingerprint

  const server = sdk.SubContainer.of(
    effects,
    { imageId: 'server' },
    sdk.Mounts.of()
      .mountVolume({
        volumeId: 'main',
        subpath: 'server',
        mountpoint: '/data',
        readonly: false,
      })
      .mountVolume({
        volumeId: 'public',
        subpath: null,
        mountpoint: '/public',
        readonly: false,
      }),
    'server',
  )
  const dashboard = sdk.SubContainer.of(
    effects,
    { imageId: 'dashboard' },
    sdk.Mounts.of().mountVolume({
      volumeId: 'public',
      subpath: null,
      mountpoint: '/public',
      readonly: true,
    }),
    'dashboard',
  )

  return sdk.Daemons.of(effects)
    .addOneshot('volumes', {
      // The image runs the service as its own user; StartOS creates volumes
      // as root.
      subcontainer: server,
      exec: {
        command: [
          'sh',
          '-c',
          `mkdir -p /data && chown -R ${serverUser}: /data /public`,
        ],
        user: 'root',
      },
      requires: [],
    })
    .addDaemon('server', {
      subcontainer: server,
      exec: { command: sdk.useEntrypoint(), env, user: serverUser },
      ready: {
        display: 'Payment service',
        gracePeriod: 120_000,
        fn: async () => {
          const serving = await server.exec([
            'test',
            '-s',
            '/data/server.pubkey',
          ])
          if (serving.exitCode === 0)
            return { result: 'success', message: 'Serving through its relays' }
          const waiting = await server.exec([
            'test',
            '-e',
            '/public/setup.json',
          ])
          if (waiting.exitCode === 0)
            return {
              result: 'loading',
              message:
                'Waiting for its settings: open the dashboard, then Configure',
            }
          return {
            result: 'starting',
            message: indexer ? null : 'Choose an indexer first',
          }
        },
      },
      requires: ['volumes'],
    })
    .addDaemon('dashboard', {
      subcontainer: dashboard,
      exec: {
        command: sdk.useEntrypoint(),
        env: {
          DEADHOP_DASHBOARD_RELAYS: dashboardRelays,
          DEADHOP_DASHBOARD_PLATFORM: 'startos',
        },
      },
      ready: {
        display: 'Dashboard',
        gracePeriod: 150_000,
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: 'The dashboard is ready',
            errorMessage: 'The dashboard is not ready',
          }),
      },
      requires: ['volumes'],
    })
})
