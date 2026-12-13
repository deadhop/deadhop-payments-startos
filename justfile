# deadhop payments for StartOS. The gate is `just check` (CI runs it, and
# builds the .s9pk for both architectures). RELEASING.md says when to run each
# recipe.

set shell := ["bash", "-euo", "pipefail", "-c"]

# release.json, the version history, the images on the registry, the setting
# names in the released code, and the TypeScript.
check: deps
    node scripts/startos.mjs check

# The same without the network: no registry or released-source checks.
check-offline: deps
    node scripts/startos.mjs check --offline

# Follow the newest server and dashboard releases. Options: --server TAG,
# --dashboard TAG, --pre (take pre-releases), or a packaging-only fix:
# --revision --notes "what changed".
bump *args: deps
    node scripts/startos.mjs bump {{args}}

# Compare with the Umbrel app: version, revision, images, the settings
# offered, and scripts/release-lib.mjs. --report only warns.
parity *args: deps
    node scripts/startos.mjs parity {{args}}

# Build deadhop-payments_x86_64.s9pk and deadhop-payments_aarch64.s9pk (needs
# start-cli and Docker; CI does this on every pull request).
pack: deps
    make

deps:
    @[ -d node_modules ] || npm ci --silent --no-audit --no-fund

# The prose gate CI runs (needs qc: cargo install --locked --git https://github.com/deadhop/qc --tag v0.1.0)
prose:
    qc prose
