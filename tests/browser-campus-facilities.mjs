import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openDb } from '../backend/db.mjs';
import { seed } from '../backend/seed.mjs';
import { setupDemoIntake, setupDemoRoomRentals } from '../backend/public-loans.mjs';
import { makeServer } from '../backend/server.mjs';
import { browserHarness } from './helpers/browser-harness.mjs';

const db = openDb(':memory:');
mkdirSync(join(process.env.LOCALAPPDATA, 'Temp', 'opencode'), { recursive: true });
seed(db, { student: 'StudentDemo12345', admin: 'AdminDemo12345', warehouse: 'GudangDemo12345' });
const demoIntakeOwner = setupDemoIntake(db);
const demoRooms = setupDemoRoomRentals(db);
const server = makeServer(db, 'http://127.0.0.1:3000', { demoIntakeOwner, demoRooms });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await browserHarness(`http://127.0.0.1:${server.address().port}`);
  await browser.until('!!document.querySelector("[data-nav=rooms]")', 'navigasi');
  await browser.navigate('rooms');
  await browser.until('!!document.querySelector("[data-venue-option=sport]")', 'Sport Center');
  assert.equal(await browser.evaluate('!!document.querySelector("#terras-directory-title")'), false);
  for (const [venue, names] of [
    ['sport', ['Lapangan Futsal', 'Lapangan Basket', 'Lapangan Volley']],
    ['studentcenter', ['Lapangan Bulutangkis A', 'Lapangan Bulutangkis B']],
    ['tennis', ['Lapangan Tennis A', 'Lapangan Tennis B']],
  ]) {
    await browser.evaluate(`document.querySelector('[data-venue-option=${venue}]').click()`);
    await browser.until(`!!document.querySelector('[data-venue-detail=${venue}]')`, venue);
    const details = await browser.evaluate(`document.querySelector('[data-venue-detail=${venue}]').innerText`);
    for (const name of names) assert.ok(details.includes(name), `${venue}: ${name}`);
    assert.ok(details.includes('TERRAS'));
    assert.equal(await browser.evaluate(`!!document.querySelector('[data-venue-pin=${venue}]')`), true);
  }
  console.log('Sport Center, Student Center, dan Tennis Hall tampil dengan fasilitas yang tepat.');
} finally {
  browser?.close();
  await new Promise(resolve => server.close(resolve));
  db.close();
}
