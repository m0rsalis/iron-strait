# Putting the game on a server

You need a server with Debian 13 and a domain name. Everything here runs on your own computer; the scripts do the rest over ssh.

## Once

1. Let your ssh key in. This asks for the server's root password one last time. Before you answer `yes`, compare the fingerprint it shows with the one from the provider.

   ```bash
   ssh-copy-id -i ~/.ssh/id_ed25519.pub root@203.0.113.5
   ```

2. At your domain provider, point the name at the server: an `A` record with the IPv4 address and an `AAAA` record with the IPv6 address.

3. Set the server up. Caddy gets the certificate by itself as soon as the name points to the server.

   ```bash
   deploy/setup.sh root@203.0.113.5 play.example.com
   ```

   This installs Node.js and Caddy, opens only ssh and the web, turns off ssh passwords and switches on automatic security updates.

4. Let GitHub deploy. This needs [gh](https://cli.github.com), signed in as the owner of the repository.

   ```bash
   deploy/github.sh root@203.0.113.5
   ```

   It makes a key that only GitHub has and creates the environment `production` with it. The key opens a user on the server that can add releases of this game and put them into use, nothing else. Run it again to replace the key.

## Every release

Merge a pull request to `main`. GitHub then runs the tests, builds the game, puts it on the server, asks the site whether it shows the new version, and marks the commit as a release, `v1.` and a running number. If a test fails, nothing is deployed. If the new release does not start, the server goes back to the one before and there is no release.

- What is running: the environment `production` on the repository's page, the release marked Latest, or `/version.json` on the site.
- Back to an older version, which then becomes Latest again:

  ```bash
  gh workflow run deploy.yml --ref v1.12
  ```

- By hand, without GitHub. Only what is committed goes out:

  ```bash
  deploy/deploy.sh root@203.0.113.5
  ```

A release that changes the rules or the server restarts the match server, and running matches end. When only graphics or sound changed, they go on. The last three releases stay in `/srv/iron-strait/releases`.

After a change to `deploy/server`, run `deploy/setup.sh` again: GitHub cannot change the server itself.

## Other projects on the same server

Everything here carries the name of the game and leaves the rest alone. Another project needs its own:

- file in `/etc/caddy/sites`, such as `other.caddy`, with its own domain name
- port on 127.0.0.1; this game has 5190
- systemd service and users, one to run it and one to deploy it

The match server may use 1 GB of memory at most (`MemoryMax` in `server/iron-strait.service`).

## Looking after it

```bash
ssh root@203.0.113.5 journalctl -u iron-strait -n 50
```

```bash
ssh root@203.0.113.5 journalctl -u caddy -n 50
```

## Limits

- At most 12 games and 64 connections at a time (`ROOMS` and `CONNS` in `server/play.mjs`), of which one visitor
  gets at most 3 games and 12 connections (`EACH`). Everybody behind the same internet address counts as one visitor.
- No accounts and no private games: whoever knows the address can join an open game or host one.
- Matches live in memory and end when the match server restarts.
- Of a very long match only the last 6 MB of commands are kept (`LOG`). It goes on as usual, but a player who reloads the
  page then cannot come back and the computer takes the seat. A short break in the connection does no harm.
