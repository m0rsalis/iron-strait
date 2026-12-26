// Runs the account service; see deploy/server/iron-strait-accounts.service.
//   node accounts/main.mjs https://play.example.com /run/iron-strait-accounts /var/lib/iron-strait/accounts.sqlite
// It listens at web.sock in the second argument, for the proxy, and at game.sock, for the match servers: only the group of this process may open that
// one. The number and the secret of the application at Discord are two lines in the file "discord" in $CREDENTIALS_DIRECTORY.
import fs from 'node:fs'; import path from 'node:path'; import { once } from 'node:events'; import { Store } from './store.mjs'; import { Accounts } from './service.mjs';
const [site, run, file] = process.argv.slice(2); if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(site || '') || !path.isAbsolute(run || '') || !path.isAbsolute(file || '')) { console.error('usage: node accounts/main.mjs https://<name> <folder for the sockets> <database>'); process.exit(1); }
const [id, secret] = fs.readFileSync(path.join(process.env.CREDENTIALS_DIRECTORY || '.', 'discord'), 'utf8').split('\n').map((l) => l.trim()); if (!/^\d{5,25}$/.test(id) || !/^[\w-]{10,100}$/.test(secret || '')) { console.error('The file "discord" needs the Client ID in its first line and the Client Secret in its second.'); process.exit(1); }
process.umask(0o077); const store = await Store.open(file), a = new Accounts(store, { site, id, secret, ...(process.env.DISCORD_URL && { discord: process.env.DISCORD_URL }) });
for (const [s, name, mode] of [[a.web, 'web', 0o666], [a.game, 'game', 0o660]]) { const f = path.join(run, name + '.sock'); fs.rmSync(f, { force: true }); s.listen(f); await once(s, 'listening'); fs.chmodSync(f, mode); }
console.log('Accounts are open for ' + site);
process.on('SIGTERM', () => { for (const s of [a.web, a.game]) { s.close(); s.closeIdleConnections(); } setTimeout(() => store.close().finally(() => process.exit(0)), 300); });
