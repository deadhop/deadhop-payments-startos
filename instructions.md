# deadhop payments

> **Beta.** deadhop is beta software, and there could be bugs. It has only been tested with
> small amounts: start small, with sums you can afford to lose. Known problems are in the open
> issues: https://github.com/deadhop/server/issues

deadhop issues invoices and reports payments. It never listens on a port. Customers and you
reach it only through Nostr relays. Payments go to your own wallet.

## Before you start

Have your wallet's **account public key** ready (xpub or zpub, from Sparrow or your hardware
wallet's app). deadhop uses it to make a fresh address for every invoice. Nothing on this
server can spend what you receive.

## Set it up

1. Run **Choose indexer** and pick Fulcrum or Electrs on this server. It must be installed and
   synced.
2. Start the service and open the **Dashboard** interface over HTTPS (passkey sign-in needs
   it). The setup page asks a few questions and makes your operator key with a passkey.
3. In **Actions & Config → Configure**, enter the values the setup page lists (the account key and the
   operators), and save. The service restarts and starts serving.
4. Reload the dashboard and sign in.

Check the first receive address the setup page shows against your wallet before taking a real
payment.

## Backups

The backup holds the service's database, its Nostr keys and your settings. Your funds are in
your own wallet, outside this server.

The full guide is at https://deadhop.run/docs/deploy-startos.html.
