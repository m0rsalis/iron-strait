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

5. For accounts. Without this step everybody plays as a guest.

   - At [discord.com/developers/applications](https://discord.com/developers/applications) make an application with the name players should see. On its page OAuth2 add the redirect `https://play.example.com/account/back` and note the Client ID and the Client Secret.
   - Put both on the server. The script asks for them; the secret goes nowhere else.

     ```bash
     deploy/discord.sh root@203.0.113.5
     ```

   - Read `public/privacy.html` and make it fit: who runs the game, where the server stands.

## Every release

Merge a pull request to `main`. GitHub then runs the tests, builds the game, puts it on the server, asks the site whether it shows the new version, and marks the commit as a release, `v1.` and a running number. If a test fails, nothing is deployed. If the new release does not start, the one before goes on as if nothing had happened and there is no release.

- What has changed: every pull request that players will notice brings a file in `notes/`, see [notes/README.md](../notes/README.md). The game shows it to whoever clicks the version, and it stands on the page of the release. The check only reminds of it.
- What is running: the environment `production` on the repository's page, the release marked Latest, or `/version.json` on the site.
- Back to an older version, which then becomes Latest again:

  ```bash
  gh workflow run deploy.yml --ref v1.12
  ```

- By hand, without GitHub. Only what is committed goes out:

  ```bash
  deploy/deploy.sh root@203.0.113.5
  ```

### What players notice

As a rule, nothing. A release that changes the rules or the server brings a match server of its own, which starts next to the old one. New games run on the new one. Matches that are running go on, on the old one and with the old pages, also for a player who loses the connection or reloads the page. When its last match is over, the old one stops, after three hours at the latest. A room whose match has not begun is closed with a message.

After a serious mistake you may not want to wait. This deploys `main` again and ends the matches on older versions at once:

```bash
gh workflow run deploy.yml -f now=true
```

At most three older match servers run at a time. The last three releases stay in `/srv/iron-strait/releases`, and those that are still in use. Of the forty before them only `src/sim` stays: the referee needs the rules a match was played by. Releases whose match server cannot run next to another one, v1.3 and before, cannot be put into use any more.

After a change to `deploy/server`, run `deploy/setup.sh` again: GitHub cannot change the server itself. If Caddy's file has changed, every connection is cut for a moment and the game finds its way back by itself.

## Accounts

Signing in is optional and works with Discord. The game stores the number of the Discord account, the name in the game and the matches, no e-mail address and no password. `accounts/` holds the service: one for all versions, it restarts only when it has changed itself, which takes a second and disturbs no match. When it is down, everybody plays as a guest.

Players earn experience and ranks (`accounts/ranks.mjs`). The match server reports matches between players. A single-player match runs in the browser, so its orders are sent in and `iron-strait-referee.service` plays it again: one match at a time, without network and only with processor time nobody else needs. A match can be played again as long as the release it was played with is still on the server. What the referee did not accept, and why: `journalctl -u iron-strait-referee`.

Players can choose a picture, and everybody can see the pictures, names, ranks and totals of the others. The browser sends 128 by 128 bare dots and the server makes the file itself (`accounts/face.mjs`), so no file from a player is ever opened or passed on. Players can report a name or a picture. When three accounts have reported a picture, others do not see it until you have looked at it. Nobody sends you a message, so have a look now and then:

```bash
deploy/players.sh root@203.0.113.5
```

The game also counts how much it is played: matches, hours, maps and armies, as sums without names. `deploy/players.sh root@203.0.113.5 numbers` prints them. After `deploy/players.sh root@203.0.113.5 owner <name>` that player finds them in the menu under "Numbers", next to the profile; the same command once more takes them away.

It lists what has been reported; `picture`, `fine`, `remove`, `block` and `rename` with a name after it do the rest, see the top of the file.

Players can become friends if both agree, and friends see where the other one is: online, in the lobby, in a match. The game of a signed-in player reports that every 45 seconds. It is kept in the memory of the account service only (`accounts/here.mjs`), so after a restart everybody seems to be away for up to 45 seconds.

Its database, `/var/lib/iron-strait/accounts.sqlite`, is the only thing on the server that cannot be made again. The server makes a copy every night and keeps fourteen. Fetch them to your own computer now and then:

```bash
deploy/backup.sh root@203.0.113.5
```

To go back to a copy, here one that is still on the server. This replaces everything since then:

```bash
ssh root@203.0.113.5 "systemctl stop iron-strait-accounts && cd /var/lib/iron-strait && rm -f accounts.sqlite-wal accounts.sqlite-shm && install -m 600 -o ironstrait-accounts -g ironstrait backup/accounts-2027-01-31.sqlite accounts.sqlite && systemctl start iron-strait-accounts"
```

A change to the tables may only add to them (`STEPS` in `accounts/store.mjs`), so that an older version still works with the file after going back.

## Other projects on the same server

Everything here carries the name of the game and leaves the rest alone. Another project needs its own:

- file in `/etc/caddy/sites`, such as `other.caddy`, with its own domain name
- port on 127.0.0.1, or a file as this game has, `/run/iron-strait/<release>.sock`
- systemd service and users, one to run it and one to deploy it

A match server may use 1 GB of memory at most (`MemoryMax` in `server/iron-strait@.service`); a full one takes about 300 MB.

## Looking after it

```bash
ssh root@203.0.113.5 "journalctl -u 'iron-strait@*' -n 50"
```

```bash
ssh root@203.0.113.5 journalctl -u caddy -n 50
```

```bash
ssh root@203.0.113.5 journalctl -u iron-strait-accounts -u iron-strait-backup -n 50
```

## Limits

- At most 12 games and 64 connections at a time (`ROOMS` and `CONNS` in `server/play.mjs`), of which one visitor
  gets at most 3 games and 12 connections (`EACH`). Everybody behind the same internet address counts as one visitor.
- No private games: whoever knows the address can join an open game or host one, with or without an account.
- Matches live in memory and end when the server is restarted.
- These limits hold for each match server; after an update there may be an older one besides.
- Of a very long match only the last 6 MB of commands are kept (`LOG`). It goes on as usual, but a player who reloads the
  page then cannot come back and the computer takes the seat. A short break in the connection does no harm.
