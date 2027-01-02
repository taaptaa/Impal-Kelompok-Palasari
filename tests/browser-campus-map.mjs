import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { openDb } from '../backend/db.mjs';
import { makeServer } from '../backend/server.mjs';
import { seed } from '../backend/seed.mjs';
import { migrateLoanSchema } from '../backend/loan-schema.mjs';
import { setupDemoIntake, setupDemoRoomRentals } from '../backend/public-loans.mjs';
import { ItemLoanWorkflow } from '../backend/item-loan-workflow.mjs';
import { demoStaff } from '../src/app/data/demo-staff.mjs';
import { browserHarness } from './helpers/browser-harness.mjs';

mkdirSync(join(process.env.LOCALAPPDATA, 'Temp', 'opencode'), { recursive: true });
const db = openDb(':memory:');
const probe = createServer().listen(0, '127.0.0.1');
await once(probe, 'listening');
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const origin = 'http://127.0.0.1:' + port;
seed(db, { student: 'StudentDemo12345', ...Object.fromEntries(demoStaff.map(account => [account.role, account.password])) });
migrateLoanSchema(db);
db.exec(readFileSync(new URL('../database/migrations/003-loan-form.sql', import.meta.url), 'utf8'));
const server = makeServer(db, origin, { demoIntakeOwner: setupDemoIntake(db), demoRooms: setupDemoRoomRentals(db), itemWorkflow: new ItemLoanWorkflow(db) });
db.prepare("INSERT INTO barang VALUES (9210,'FAC-UJI','Fasilitas tetap uji','tetap','unit',1)").run();
db.prepare('INSERT INTO fasilitas_ruangan VALUES (9103,9210,1)').run();
const writes = [];
server.on('request', request => {
  if (request.method !== 'GET') writes.push(request.url);
});
let browser;

try {
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  browser = await browserHarness('http://127.0.0.1:' + server.address().port);
  const { click, evaluate, fill, navigate, noOverflow, send, until } = browser;

  const rentalsPath = '/api/warehouse/room-rentals';
  const address = 'peminjam@example.test';
  const reason = 'Simulasi rapat kampus';
  const phone = '081234567890';
  const activity = 'Rapat koordinasi kampus';
  const created = [];
  const identity = join(process.env.LOCALAPPDATA, 'test-ktm.png');
  const proposal = join(process.env.LOCALAPPDATA, 'test-proposal.pdf');
  writeFileSync(identity, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aon0AAAAASUVORK5CYII=', 'base64'));
  writeFileSync(proposal, '%PDF-1.4\n% SmartLend synthetic test\n%%EOF\n');
  await until("!!document.querySelector('#catalog-search')", 'katalog publik siap');
  assert.equal(await evaluate(`fetch('${rentalsPath}').then(response => response.status)`), 401);

  async function enterRoomRental(building, width, student, invalidTime = false, actionName = building) {
    const action = (student ? 'Ajukan pinjam ' : 'Ajukan sewa ') + actionName;
    const submit = student ? 'Kirim pengajuan peminjaman' : 'Kirim pengajuan sewa';
    await until(`[...document.querySelectorAll('button')].some(button => button.textContent.trim()===${JSON.stringify(action)})`, 'fitur pengajuan aktif');
    await click(action);
    await until("!!document.querySelector('[role=dialog]')", 'dialog pengajuan');
    const pickerCount = await evaluate("document.querySelectorAll('[role=dialog] input[name=\"room-selection\"]').length");
    let requestedRoom = '', requestedRoomCode = '';
    if (pickerCount > 1) {
      assert.equal(await evaluate("document.querySelector('[role=dialog] input[name=\"room-selection\"]:checked')"), null, 'pilihan ruang TULT tidak dipilih otomatis');
      await evaluate("document.querySelector('[role=dialog] input[name=\"room-selection\"][value=\"TULT-07-09\"]').click()");
      requestedRoom = 'TULT-07-09 · Lantai 7';
      requestedRoomCode = 'TULT-07-09';
      await click('Lanjutkan pengajuan');
    } else if (pickerCount === 1) {
      requestedRoomCode = await evaluate("document.querySelector('[role=dialog] input[name=\"room-selection\"]').value");
      if (building === 'TULT') {
        assert.equal(requestedRoomCode, 'TULT-AULA-16', 'sewa umum TULT hanya menargetkan Aula Lantai 16');
        requestedRoom = 'Aula TULT Lantai 16';
      } else {
        assert.equal(requestedRoomCode, 'GSG-AULA-BESAR-LT1', 'sewa umum GSG hanya menargetkan Aula Besar Lantai 1');
        requestedRoom = 'Aula Besar Lt 1 (Auditorium)';
      }
    }
    await until("!!document.querySelector('[role=dialog] [name=check-in]')", 'form demo');
    assert.equal(await evaluate("!!document.querySelector('[name=identity]')"), true);
    if (requestedRoomCode && building === 'TULT') assert.equal(await evaluate("document.querySelector('[role=dialog] [name=roomCode]')?.value"), requestedRoomCode);
    assert.equal(await evaluate("/demo/i.test(document.querySelector('[role=dialog]').innerText)"), false);
    await fill('[name=name]', 'Peminjam ' + width);
    await fill('[name=email]', address);
    await fill('[name=phone]', phone);
    await fill('[name=activityName]', activity);
    await fill('[name=activityDescription]', 'Pembahasan jadwal kegiatan.');
    await evaluate("document.querySelector('[name=acknowledgement]').click()");
    await fill('[name=participants]', '24');
    await fill('[name=reason]', reason);
    if (student) await fill('[name=borrowerIdentifier]', 'NIM-UJI');
    const { root } = await send('DOM.getDocument');
    for (const [field,path] of [['identity',identity],['proposal',proposal]]) {
      const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: `input[name="${field}"]` });
      await send('DOM.setFileInputFiles', { nodeId, files: [path] });
    }
    await fill('[name=check-in]', '2030-02-05T10:00');
    if (invalidTime) {
      await fill('[name=check-out]', '2030-02-05T09:00');
      await click(submit);
      await until("document.querySelector('[role=dialog] [role=alert]')?.textContent.includes('setelah waktu mulai')", 'validasi urutan waktu');
    }
    await fill('[name=check-out]', '2030-02-05T12:00');
    await click(submit);
    await until("document.querySelector('[role=dialog] [role=status]')?.textContent.includes('Menunggu Persetujuan')", 'bukti pengajuan demo');
    created.push({ number: await evaluate("document.querySelector('[role=dialog] [role=status] strong').textContent"), building, width, student, requestedRoom });
    await noOverflow();
    await click('Close');
    await until("!document.querySelector('[role=dialog]')", 'tutup demo');
  }

  async function signIn(role) {
    const account = demoStaff.find(account => account.role === role);
    await click('Masuk Pengelola');
    await click(account.label);
    await fill('input[type=email]', account.email);
    await click('Lanjutkan');
    await fill('input[type=password]', account.password);
    await click('Masuk');
  }

  for (const width of [1366, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 850, deviceScaleFactor: 2, mobile: width < 500 });
    await evaluate('location.reload()');
    await until("!!document.querySelector('[data-nav=rooms]')", 'menu Ruangan');
    await navigate('rooms');
    await until("document.querySelector('[data-venue-pin=tuch]')?.style.visibility === 'visible'", 'TUCH dimuat');
    await evaluate("document.querySelector('[data-venue-option=tuch]').click()");
    await until("!!document.querySelector('[data-venue-detail=tuch]')", 'panel TUCH');
    assert.equal(await evaluate("document.querySelectorAll('.sl-campus-map-switch button').length"), 0);
    assert.equal(await evaluate("document.querySelectorAll('.sl-campus-map-switch a.sl-campus-open-maps').length"), 1);
    assert.equal(await evaluate("[...document.querySelectorAll('#main-content button')].some(button => button.textContent.includes('Kembali ke Katalog'))"), false);

    await click('Seluruh kampus');
    await until("document.querySelector('[data-venue-pin=tult]')?.style.visibility === 'visible' && !document.querySelector('[data-venue-detail]')", 'kedua gedung pada peta kampus');
    if (width > 500) {
      await evaluate("new Promise(resolve => setTimeout(resolve, 600))");
      const tower = await evaluate(`(() => {
        const bounds = document.querySelector('canvas').getBoundingClientRect();
        const pin = document.querySelector('[data-venue-pin=tult]');
        return { x: bounds.left + parseFloat(pin.style.left), y: bounds.top + parseFloat(pin.style.top) + 9 };
      })()`);
      await send('Input.dispatchMouseEvent', { ...tower, type: 'mousePressed', button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { ...tower, type: 'mouseReleased', button: 'left', clickCount: 1 });
      await until("!!document.querySelector('[data-venue-detail=tult]')", 'klik langsung badan TULT');
      await click('Seluruh kampus');
      await until("document.querySelector('[data-venue-pin=tult]')?.style.visibility === 'visible' && !document.querySelector('[data-venue-detail]')", 'reset setelah klik model');
    }
    await evaluate("document.querySelector('[data-venue-option=tult]').click()");
    await until("!!document.querySelector('[data-venue-detail=tult]')", 'pin memilih TULT');
    await until("document.querySelector('[data-venue-pin=tult]')?.style.visibility === 'visible'", 'kamera mencapai TULT');

    const mapSignature = "document.querySelector('.sl-map-scene canvas').toDataURL()";
    // Match each completed zoom by waiting for the image to settle.
    await until("Math.abs(parseFloat(document.querySelector('[data-venue-pin=tult]').style.left) - document.querySelector('canvas').clientWidth / 2) < 30", 'kamera berpusat pada TULT');
    await evaluate("new Promise(resolve => setTimeout(resolve, 600))");
    for (const label of ['Perbesar peta', 'Perkecil peta', 'Putar ke kanan']) {
      const before = await evaluate(mapSignature);
      await click(label);
      await until(mapSignature + ' !== ' + JSON.stringify(before), label);
      await evaluate("new Promise(resolve => setTimeout(resolve, 350))");
    }

    await click('Pinjam Mahasiswa');
    await until("document.querySelector('[data-venue-option=tult]')?.textContent.includes('TULT')", 'kategori mahasiswa untuk TULT');
    await enterRoomRental('TULT', width, true, true);
    await click('Sewa Umum');
    await evaluate("document.querySelector('[data-venue-option=tult]').click()");
    await until("!!document.querySelector('[data-venue-detail=tult]')", 'pilih kembali TULT untuk sewa umum');
    await enterRoomRental('TULT', width, false, false, 'Auditorium TULT');
    await evaluate("document.querySelector('[data-venue-option=tuch]').click()");
    await until("!!document.querySelector('[data-venue-detail=tuch]')", 'pindah ke TUCH');
    if (width === 1366) {
      await enterRoomRental('TUCH', width, false);
      await evaluate("document.querySelector('[data-venue-option=damar]').click()");
      await until("document.querySelector('[data-venue-detail=damar]')?.textContent.includes('Fasilitas tetap uji')", 'fasilitas tetap terkait Damar');
      await enterRoomRental('Damar', width, false);
      await evaluate("document.querySelector('[data-venue-option=gsg]').click()");
      await enterRoomRental('GSG', width, false, false, 'Auditorium GSG');
    }
    await evaluate("document.querySelector('[data-venue-option=btp]').click()");
    await until("document.querySelector('[data-venue-detail=btp]')?.textContent.includes('Rp2.700.000')", 'tarif paket BTP');
      await enterRoomRental('Bandung Techno Park', width, false, false, 'BTP');
    await click('Pinjam Mahasiswa');
    await until("!!document.querySelector('[data-venue-detail=damar]')", 'model dan pengajuan Gedung Damar');
    await evaluate("document.querySelector('[data-venue-option=gsg]').click()");
    await until("!!document.querySelector('[data-venue-detail=gsg]')", 'model dan pengajuan GSG');
    if (width === 390) await enterRoomRental('GSG', width, true);
    await fill('#room-search', 'TULT');
    await until("!!document.querySelector('[data-venue-option=tult]') && !document.querySelector('[data-venue-option=tuch]')", 'cari TULT');
    await evaluate("document.querySelector('[data-venue-option=tult]').click()");
    await until("!!document.querySelector('[data-venue-detail=tult]')", 'pindah kembali ke TULT dari pencarian');
    await noOverflow();
    console.log('PASS peta dua gedung dan simulasi sewa pada lebar ' + width + 'px');
  }
  await navigate('catalog');
  await evaluate('HTMLCanvasElement.prototype.getContext = () => null');
  await navigate('rooms');
  await until("document.querySelector('.sl-map-message')?.textContent.includes('belum dapat ditampilkan')", 'cadangan saat peta gagal');
  await click('Pinjam Mahasiswa');
  await evaluate("document.querySelector('[data-venue-option=tult]').click()");
  await until("!!document.querySelector('[data-venue-detail=tult]')", 'panel TULT tetap berfungsi');
  assert.deepEqual(writes, created.map(() => '/api/public-room-rentals'), 'validasi mencegah submit dengan periode salah');
  await navigate('catalog');
  await signIn('admin');
  await until("!!document.querySelector('[data-workspace=admin]')", 'area Admin');
  assert.equal(await evaluate("!!document.querySelector('[data-nav=catalog], [data-nav=rooms], [data-nav=plan], .sl-site-footer')"), false);
  for (const { number, building, width, student, requestedRoom } of created) {
    await until(`[...document.querySelectorAll('[data-admin-detail]')].some(button => button.textContent.trim()==='Detail ${number}')`, 'pengajuan muncul untuk Admin');
    await click('Detail ' + number);
    await until("!!document.querySelector('[data-admin-receipt]')", 'detail Admin');
    const text = await evaluate("document.querySelector('[data-admin-receipt]').innerText");
    for (const value of [number, building, ...(requestedRoom ? [requestedRoom] : []), '24 peserta', reason, address, phone, activity, 'Peminjam ' + width, 'Menunggu Persetujuan', student ? 'Pinjam Mahasiswa' : 'Sewa Umum']) assert.ok(text.includes(value), value);
    assert.equal(await evaluate("!!document.querySelector('[role=dialog] a[href^=\"https://wa.me/\"]')"), false);
    assert.equal(await evaluate("document.querySelectorAll('[role=dialog] a[download]').length"), 2);
    await click('Tutup Detail Admin');
    await until("!document.querySelector('[role=dialog]')", 'tutup detail Admin');
  }
  assert.equal(await evaluate(`fetch('${rentalsPath}').then(response => response.status)`), 403);
  const statuses = new Map();
  const openDetail = async request => {
    await click('Detail ' + request.number);
    await until("!!document.querySelector('[aria-label=\"Keputusan pengajuan ruangan\"]')", 'panel keputusan ruangan');
  };
  const closeDetail = async () => {
    await click('Tutup Detail Admin');
    await until("!document.querySelector('[role=dialog]')", 'tutup keputusan');
    await until("!!document.querySelector('[data-admin-detail]')", 'antrean dimuat ulang');
  };
  const whatsappDraft = async () => {
    const selector = '[role=dialog] a[href^="https://wa.me/"]';
    await until(`!!document.querySelector(${JSON.stringify(selector)})`, 'draf WhatsApp tersedia setelah keputusan');
    const link = new URL(await evaluate(`document.querySelector(${JSON.stringify(selector)}).href`));
    assert.equal(link.pathname, '/6281234567890');
    return link.searchParams.get('text');
  };

  const publicGsg=created.find(request=>request.building==='GSG'&&!request.student);
  await openDetail(publicGsg);
  await click('Setujui');
  assert.equal(await evaluate("!!document.querySelector('#room-decision-tariff')"),false,'tarif publik memakai katalog dan tidak dapat diubah saat persetujuan');
  assert.ok((await evaluate("document.querySelector('[aria-label=\"Keputusan pengajuan ruangan\"]')?.innerText" )).includes('Rp18.000.000'));
  const approvalWithoutClientTariff=await evaluate(`(async()=>{
    const list=await fetch('/api/admin/loans?kind=ruangan&limit=100').then(response=>response.json());
    const loan=list.loans.find(row=>row.number===${JSON.stringify(publicGsg.number)});
    const session=await fetch('/api/me').then(response=>response.json());
    const response=await fetch('/api/admin/loans/'+loan.id+'/approve',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':session.csrf},body:'{}'});
    return {status:response.status,body:await response.json()};
  })()`);
  assert.equal(approvalWithoutClientTariff.status,200,'backend menyimpan tarif katalog saat klien tidak mengirim nominal');
  await click('Konfirmasi Persetujuan');
  const rentalMessage=await whatsappDraft();
  assert.ok(rentalMessage.includes('pengajuan sewa ruangan'));
  assert.ok(rentalMessage.includes('Rp18.000.000'));
  assert.ok(rentalMessage.includes('082110048363'));
  assert.ok(rentalMessage.includes('901816141837'));
  statuses.set(publicGsg.number, 'Disetujui');
  await closeDetail();

  const studentGsg=created.find(request=>request.building==='GSG'&&request.student);
  await openDetail(studentGsg);
  await click('Setujui');
  assert.equal(await evaluate("!!document.querySelector('#room-decision-tariff')"),false);
  await click('Konfirmasi Persetujuan');
  await until("document.querySelector('[role=dialog] [role=alert]')?.textContent.includes('bertumpang tindih')",'blokir persetujuan dengan ruangan dan jadwal yang sama');
  assert.equal(await evaluate("!!document.querySelector('[role=dialog] a[href^=\"https://wa.me/\"]')"),false);
  await click('Batal');
  await click('Tolak');
  const rejection='Ruangan sudah dialokasikan pada jadwal ini.';
  await fill('#room-decision-reason',rejection);
  await click('Konfirmasi Penolakan');
  const rejectedMessage=await whatsappDraft();
  assert.ok(rejectedMessage.includes(rejection));
  assert.doesNotMatch(rejectedMessage,/pembayaran|Rp750/);
  statuses.set(studentGsg.number, 'Ditolak');
  await closeDetail();

  const studentTult=created.find(request=>request.building==='TULT'&&request.student);
  await openDetail(studentTult);
  await click('Setujui');
  await click('Konfirmasi Persetujuan');
  const studentMessage=await whatsappDraft();
  assert.ok(studentMessage.includes('peminjaman ruangan mahasiswa'));
  assert.match(studentMessage,/disetujui/);
  assert.doesNotMatch(studentMessage,/tarif|pembayaran/);
  statuses.set(studentTult.number, 'Disetujui');
  await closeDetail();

  const publicTuch=created.find(request=>request.building==='TUCH');
  await openDetail(publicTuch);
  await click('Setujui');
  await click('Konfirmasi Persetujuan');
  const pendingTariffMessage=await whatsappDraft();
  assert.match(pendingTariffMessage,/Rp35\.000\.000/);
  assert.ok(pendingTariffMessage.includes('082110048363'));
  assert.ok(pendingTariffMessage.includes('901816141837'));
  statuses.set(publicTuch.number, 'Disetujui');
  await closeDetail();

  const schedule = await evaluate("fetch('/api/schedule?roomId=9104&startsAt=2030-02-05T00:00:00.000Z&endsAt=2030-02-06T00:00:00.000Z').then(response=>response.json())");
  assert.deepEqual(schedule.segments,[{startsAt:'2030-02-05T03:00:00.000Z',endsAt:'2030-02-05T05:00:00.000Z',recordedQuantity:1}]);
  await click('Logout');
  await until("!!document.querySelector('#catalog-search')", 'kembali setelah logout Admin');
  await signIn('warehouse');
  await until("!!document.querySelector('[data-workspace=warehouse]')", 'area Petugas');
  assert.equal(await evaluate("!!document.querySelector('[data-nav=catalog], [data-nav=rooms], [data-nav=plan], .sl-site-footer')"), false);
  for (const { number, building, width, student } of created) {
    const row = `[data-warehouse-room-rental="${number}"]`;
    await until(`!!document.querySelector('${row}')`, 'pengajuan muncul untuk Petugas');
    const text = await evaluate(`document.querySelector('${row}').innerText`);
    for (const value of [number, building, '24 peserta', reason, 'Peminjam ' + width, statuses.get(number) ?? 'Menunggu Persetujuan', 'WIB', student ? 'Pinjam Mahasiswa' : 'Sewa Umum']) assert.ok(text.includes(value), value);
    assert.ok(!text.includes(address));
  }
  assert.equal(await evaluate("fetch('/api/admin/loans').then(response => response.status)"), 403);
  const deniedDecision=await evaluate(`(async () => {
    const {csrf}=await fetch('/api/me').then(response=>response.json());
    const response=await fetch('/api/admin/loans/${publicTuch.number.split('-')[1]}/approve',{
      method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:'{}'
    });
    return response.status;
  })()`);
  assert.equal(deniedDecision,403);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM detail_barang').get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM peminjaman WHERE status='menunggu'").get().n, created.length - statuses.size);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM keputusan_pengajuan_ruang').get().n,statuses.size);
  await noOverflow();
  console.log('PASS keputusan ruangan oleh Admin, penolakan jadwal bentrok, draf WhatsApp, dan status yang dibaca Petugas.');
} finally {
  browser?.close();
  server.close();
  db.close();
}
