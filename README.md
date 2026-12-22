<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://deadhop.run/docs/mark-fog.svg">
  <img alt="deadhop mark" src="https://deadhop.run/docs/mark.svg" width="72">
</picture>

# deadhop payments for StartOS

On-chain bitcoin payments from a service with no open port, packaged for
[StartOS](https://start9.com).

[![CI](https://img.shields.io/github/actions/workflow/status/deadhop/deadhop-payments-startos/ci.yml?branch=main&style=for-the-badge&label=ci)](https://github.com/deadhop/deadhop-payments-startos/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/deadhop/deadhop-payments-startos?style=for-the-badge)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-deadhop.run-e8c547?style=for-the-badge)](https://deadhop.run/docs/deploy-startos.html)

</div>

> [!WARNING]
> **Beta.** deadhop is beta software, and there could be bugs. It has only been tested with
> small amounts: start small, with sums you can afford to lose. Known problems are in the
> [open issues](https://github.com/deadhop/deadhop-payments-startos/issues); please report anything else you find.

This package runs [deadhop](https://github.com/deadhop/server) and its dashboard on StartOS
0.4. Payments go to your own wallet's account public key, and nothing on the server can spend
them. It needs Fulcrum or Electrs on the same server.

## Install

1. Download `deadhop-payments_x86_64.s9pk` (or `_aarch64`) from the
   [releases page](https://github.com/deadhop/deadhop-payments-startos/releases).
2. In StartOS, choose **Sideload** (top bar) and pick the file. Releases are signed by
   `SHA256:JNnkNV7moc8G6sjCIecE0D/hbW7YsNqBxBq6DsaiFqM`. Check that StartOS shows this signer.
3. Run the **Choose indexer** task (Fulcrum or Electrs), then start the service.
4. Open the **Dashboard** interface. Its setup page asks a few questions and lists what to
   enter in **Actions & Config → Configure**.

[Run it on StartOS](https://deadhop.run/docs/deploy-startos.html) has every step, with what to
check before your first real payment.

## Updates

The package follows deadhop's releases, usually within a day and always within 7 days of a
release (the same day for a security fix). Sideload the new release over the installed one.
[RELEASING.md](RELEASING.md) says how each one is made.

## Problems

For problems with the package itself (installing, Configure, updates on StartOS),
[open an issue here](https://github.com/deadhop/deadhop-payments-startos/issues). Problems with
deadhop's behaviour (invoices, payments, the dashboard) go to
[deadhop/server](https://github.com/deadhop/server/issues).

## This repository

| Path | What |
| --- | --- |
| `startos/` | The package: manifest, daemons, actions, interfaces, backups, versions (SDK 5.0.1) |
| `release.json` | What the package ships: the server version, the packaging revision, both images pinned by digest. Only `just bump` writes it. |
| `profile.json` | The settings Configure offers. The Umbrel app ([deadhop/umbrel](https://github.com/deadhop/umbrel)) has the same file. |
| `scripts/` | `startos.mjs` (bump, check, parity) and `release-lib.mjs`, shared byte for byte with deadhop/umbrel |

`just check` is the gate, and CI builds both `.s9pk` files on every pull request.
[RELEASING.md](RELEASING.md) has the release steps.

## License

[MIT](LICENSE)
