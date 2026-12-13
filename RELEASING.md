# Releasing deadhop payments on StartOS

For maintainers, human or agent. The Umbrel app ([deadhop/umbrel](https://github.com/deadhop/umbrel))
has a RELEASING.md with the same headings, and the two move together.

## How a release reaches StartOS

```mermaid
flowchart LR
    T["Tag in a component<br/>deadhop/server vX.Y.Z<br/>deadhop/js dashboard-vX.Y.Z"] --> I["release workflow:<br/>multi-arch image on ghcr.io,<br/>GitHub Release naming it by digest"]
    I --> F["follow.yml, daily<br/>(here and in deadhop/umbrel)"]
    F --> P["pull request on follow/&lt;version&gt;<br/>in both repositories"]
    P --> M["merge both, then tag<br/>vX.Y.Z_N here"]
    M --> R["release.yml: signed .s9pk files<br/>on a GitHub Release"]
```

A component release never waits for the packages. The packages follow it, and both platforms
move together, with the same version, revision and images, merged the same day. `just parity`
fails while they differ.

The target is a follow pull request within a day of the release, merged and tagged within 7
days. A security fix is followed, merged and tagged the same day, so start that follow by hand
(below).

## Versions

A package's version is the server version it ships, plus a packaging revision.

| What changed | `release.json` | StartOS shows | Tag | Umbrel shows |
| --- | --- | --- | --- | --- |
| New server release 0.2.0 | `version: 0.2.0, revision: 0` | `0.2.0:0` | `v0.2.0_0` | `0.2.0` |
| Then a new dashboard image, or a packaging-only fix | `revision: 1` | `0.2.0:1` | `v0.2.0_1` | `0.2.0-patch.1` |
| Next server release 0.3.0 | `version: 0.3.0, revision: 0` | `0.3.0:0` | `v0.3.0_0` | `0.3.0` |

Only `just bump` writes `release.json` and `startos/versions/history.json` (StartOS keeps
every released version in its version graph). Never edit a digest by hand.

## Follow a release

`follow.yml` runs automatically every day at 06:17 UTC. When the newest server or
dashboard release differs from `release.json`, it runs `just bump` and `just check`, then
pushes `follow/<version>` and opens a pull request. Where the organization does not let GitHub
Actions open pull requests, it opens an issue instead, titled *Follow: … is ready on
follow/<version>*. The issue's first line opens the pull request in one click, and CI has already
run on the branch. deadhop/umbrel's job does the same on the
same branch name.

To follow a release by hand, now (a security fix, or a release you don't want to wait a day
for), run the workflow in **both** repositories.

```sh
gh workflow run follow.yml -R deadhop/deadhop-payments-startos
gh workflow run follow.yml -R deadhop/umbrel
# a given release, or a pre-release for testing:
gh workflow run follow.yml -R deadhop/deadhop-payments-startos -f server=v0.2.0 -f dashboard=dashboard-v0.3.0
```

When the workflow cannot run, do the same thing locally.

```sh
git switch -c follow/0.2.0 origin/main
just bump --server v0.2.0        # or no option: the newest releases
just check
git add -A && git commit -m "deadhop-payments 0.2.0" && git push -u origin follow/0.2.0 && gh pr create
```

## Merge a follow pull request

Because the bot opened the job's pull request, GitHub holds its `pull_request` checks until a
maintainer approves them (**Approve workflows to run** on the pull request). The
`workflow_dispatch` run the job started is already there.

On a `follow/` branch, `parity` waits up to 10 minutes for the twin branch before comparing,
since the two jobs push a little apart. If the twin never comes, it fails. Then run the other
repository's follow job.

1. Open the pull request here and its twin in deadhop/umbrel (same branch name).
2. Check that both are green: `check`, `parity` and, here, `s9pk` (both architectures built).
3. Sideload the `.s9pk` from this pull request's `s9pk` artifacts on a test StartOS (below).
   The service should start, the setup page show, and with Configure filled in the dashboard
   should sign in. For a server release with new behaviour, create and pay an invoice. Say in the pull
   request what you checked, or why you skipped it.
4. Merge the Umbrel one, then this one, then tag main here.

   ```sh
   git switch main && git pull
   git tag -a "v$(jq -r .version release.json)_$(jq -r .revision release.json)" -m "deadhop payments $(jq -r '"\(.version):\(.revision)"' release.json)"
   git push origin --tags
   ```

   `release.yml` checks the tag against `release.json`, builds both `.s9pk` files signed with
   the package key (secret `DEV_KEY`) and publishes the GitHub Release.

Stop instead of merging when a check fails twice, the twin is red, or either pull request
gained commits nobody reviewed.

## Test a release candidate

Before a final release, a pre-release (`vX.Y.Z-rc.N`, `dashboard-vX.Y.Z-rc.N`) can be packaged on a
branch, and tagged there to exercise `release.yml` (it publishes a GitHub pre-release).

```sh
git switch -c follow/X.Y.Z-rc.N origin/main
just bump --pre                 # the newest pre-releases
just check && git add -A && git commit -m "deadhop-payments X.Y.Z-rc.N:0" && git push -u origin HEAD
git tag -a vX.Y.Z-rc.N_0 -m "deadhop payments X.Y.Z-rc.N:0 (pre-release)" && git push origin vX.Y.Z-rc.N_0
```

Sideload it on the test StartOS over the current version, and check that the service key, the
settings and the invoices survive. Pre-releases never go to main as the shipped version. They stay
in `startos/versions/history.json`, so an install of one can update to the release.

## A packaging-only fix

This covers a change under `startos/`, `instructions.md` or the profile, with the same images.

1. Make the change on a branch `follow/<version>-patch.<N>`. A profile change goes into
   deadhop/umbrel too, on the same branch name.
2. `just bump --revision --notes "what changed for users"` in **both** repositories, so the
   revision matches.
3. Pull requests in both, merged and tagged as above.

## Test on a StartOS

Use a test StartOS 0.4 (an x86 VM from the release ISO, or a spare device) with Fulcrum or
Electrs. The indexer needs a synced Bitcoin node, and a test node on signet or a small chain keeps
that short.

```sh
gh run download <run-id> -R deadhop/deadhop-payments-startos   # the pull request's s9pk artifacts
start-cli --host https://<server> auth login
start-cli --host https://<server> package install --sideload deadhop-payments_x86_64.s9pk
```

Or sideload it from the UI with **Sideload** (top bar).

## The signing key

Every release is signed with the same key (repository secret `DEV_KEY`, an Ed25519 PEM; StartOS
shows it as `SHA256:JNnkNV7moc8G6sjCIecE0D/hbW7YsNqBxBq6DsaiFqM`), so
users who trust it once see every later release as signed by a known developer. Pull-request
builds use a throwaway key and show as *Unknown key*. StartOS 0.4.2.1 still offers **Update** for a
file signed by another key (tested: rc.1 from a pull request, updated to the release-signed
rc.2:1, settings and data kept), but warns that it is untrusted. Keep the key's backup with the
project's other release secrets. A lost key means every user sees an unknown signer from then on,
so say that in the release notes.

## When parity fails

`just parity` compares the version, revision, images, `profile.json` and
`scripts/release-lib.mjs` of this repository with deadhop/umbrel.

On a pull request, a failure means the twin pull request is missing or behind. Run the follow
job there, or make the same change there.

On main, `ci` warns and the daily `follow` job fails when one repository was merged without the
other. Merge the twin, or bump the lagging one to the same release.

`release-lib.mjs` is shared byte for byte. If it differs, copy the newer one across in both pull
requests.

## The Start9 community registry (later)

Once the beta has run from these releases, the package can be submitted to the Start9
community registry by email to submissions@start9.com, with this repository's URL. Start9 then
forks it into the `Start9-Community` organization, and **the fork becomes the package's
upstream**. From then on every release is a pull request to that fork (with a `model: <id>`
line for AI-written changes), which they build and publish. This repository keeps
`release.json`, the follow job and the parity check, and each follow pull request merged here is
then also opened against the fork.

## Rules for agents

Follow these steps. Never edit `release.json`, `history.json` or a digest by hand.
Never merge a pull request whose twin is red or missing, and never merge past a failing check.
Rerun once, then stop and report.
Merging and tagging are maintainer actions. Do them only when a maintainer asked for that
release. Never print or copy the signing key.
