# Security

## Reporting a vulnerability

Please don't open a public issue for a vulnerability. Report it privately instead.

- For this StartOS package (the manifest, the daemons, the actions, how it mounts volumes or
  reaches Tor and the Electrum server), email bitcoin@ruxal.de. It is read, and you get an
  answer within a few days.
- For deadhop itself (the service, the dashboard, the client libraries), report privately to
  the maintainer, [dskvr](https://github.com/dskvr). Until a dedicated channel is listed here,
  send it to the package contact above and it is passed on to the maintainer.

Not sure which one it is? Send it to the package contact, and it gets passed on.

Only the latest release is supported. A fix ships as a new revision of the package.

## Security analysis

The threat model, the findings and their status, the open risks and a deployment checklist
live with the service: [deadhop/server SECURITY.md](https://github.com/deadhop/server/blob/main/SECURITY.md).
The public summary is at [deadhop.run/docs/security](https://deadhop.run/docs/security.html).
