/* Logika bisnis murni. Dipakai server (GAS) dan mode demo (browser). Jangan memanggil layanan Google di sini. */
var SKEMA = {
  Users_Client: ['id','username','email','hash','salt','nama','jabatan','departemen','noHp','aktif','sesiVer'],
  Users_Teknisi: ['id','username','email','hash','salt','nama','jabatan','noHp','role','aktif','sesiVer'],
  Tickets: ['id','creatorRole','creatorId','clientId','namaClient','departemen','jabatan','noHp','tipe','lokasi','keterangan','kategori','prioritas','metode','lokasiKerja','penanganan','jenis','asetId','foto','status','tCreate','tProgress','tDone','rating','komentar','tRating','teknisiId','teknisiNama'],
  Assets: ['id','nama','serial','kategori','lokasi','pengguna','status','tglBeli','garansi','aktif'],
  Asset_History: ['id','asetId','noTiket','tanggal','kerusakan','penanganan','teknisi'],
  Categories: ['id','nama','aktif'],
  Settings: ['id','value'],
  AntrianNotif: ['id','tujuan','nama','pesan','event','ref','status','percobaan','respon','dibuat','dikirim']
};
var SETELAN_AWAL = {
  namaAplikasi: 'IT Peduli Lindungi', headerJudul: 'Welcome IT Patra Bali Peduli Lindungi',
  headerTeks: 'Layanan dukungan IT cepat, terpercaya, dan responsif untuk seluruh kebutuhan teknis Anda.',
  headerGambar: '', statusOps: 'OPEN', jamBuka: '08:00', jamTutup: '17:00', zona: 'WITA', appUrl: '',
  waAktif: 'YA', waProvider: 'fonnte', waDomain: '', waBaru: 'YA', waProgress: 'YA', waDone: 'YA', waBypass: 'YA',
  tplBaruBuka: 'Halo {nama},\nTiket Anda *{tiket}* sudah kami terima.\n— {aplikasi}',
  tplBaruTutup: 'Halo {nama},\nTiket Anda *{tiket}* sudah kami terima.\nSaat ini status pelayanan CLOSE. Tiket akan ditangani pada jam operasional {jamBuka}–{jamTutup} {zona}.\n— {aplikasi}',
  tplBaruTeknisi: '🔔 Tiket baru *{tiket}*\n{nama} ({departemen})\n{tipe} · {lokasi}\n{keterangan}',
  tplProgressBuka: 'Halo {nama},\nRequest *{tiket}* sudah ditanggapi oleh {teknisi} dan sedang dikerjakan.\n— {aplikasi}',
  tplProgressTutup: 'Halo {nama},\nRequest *{tiket}* sudah ditanggapi oleh {teknisi}. Status pelayanan saat ini CLOSE, pengerjaan dilanjutkan pada jam operasional {jamBuka}–{jamTutup} {zona}.\n— {aplikasi}',
  tplDone: 'Halo {nama},\nPekerjaan untuk tiket *{tiket}* sudah selesai.\nBeri penilaian: {link}\n— {aplikasi}',
  tplTes: 'Tes koneksi {aplikasi} berhasil ✅'
};
var STATUS_ASET = ['Aktif','Dipinjam','Rusak','Diperbaiki'];

function buatLogika(env) {
  var A = {}, db = env.db;
  function aksi(nama, peran, tulis, fn, opsi) { A[nama] = { roles: peran, tulis: tulis, publik: !peran, fn: fn, lepas: opsi === 'lepas' }; }
  function galat(code, message) { var e = new Error(message); e.code = code; return e; }
  function wajib(v, label, maks) {
    v = String(v === undefined || v === null ? '' : v).trim();
    if (!v) throw galat('VALIDATION', label + ' wajib diisi.');
    return v.slice(0, maks || 200);
  }
  function teks(v, maks) { return String(v === undefined || v === null ? '' : v).trim().slice(0, maks || 200); }
  function pilih(v, daftar, label) { if (daftar.indexOf(v) < 0) throw galat('VALIDATION', label + ' tidak valid.'); return v; }
  function setelan() {
    var s = {}; Object.keys(SETELAN_AWAL).forEach(function (k) { s[k] = SETELAN_AWAL[k]; });
    db.all('Settings').forEach(function (r) { s[r.id] = String(r.value); });
    return s;
  }
  function setSetelan(k, v) { if (db.get('Settings', k)) db.update('Settings', k, { value: v }); else db.insert('Settings', [{ id: k, value: v }]); }
  function hari() { return env.now().slice(0, 10); }
  function geserHari(n) { var d = new Date(hari() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function menit(a, b) { return (Date.parse(b.replace(' ', 'T') + 'Z') - Date.parse(a.replace(' ', 'T') + 'Z')) / 60000; }

  /* ---------- akun & sesi */
  function semuaAkun() {
    return db.all('Users_Teknisi').concat(db.all('Users_Client').map(function (u) { var o = {}; for (var k in u) o[k] = u[k]; o.role = 'Client'; return o; }));
  }
  function akunById(id) { var t = String(id).charAt(0) === 'C' ? 'Users_Client' : 'Users_Teknisi'; var u = db.get(t, id); if (!u) return null; return { u: u, t: t }; }
  function profil(u, role) { return { id: u.id, username: u.username, nama: u.nama, jabatan: u.jabatan || '', departemen: u.departemen || '', noHp: u.noHp || '', role: role }; }
  function buatToken(u, role) {
    var body = env.enc(JSON.stringify({ i: u.id, r: role, v: String(u.sesiVer || '1'), x: env.nowMs() + 12 * 3600e3 }));
    return body + '.' + env.sign(body);
  }
  function verifikasi(token) {
    try {
      var p = String(token || '').split('.'); if (p.length !== 2 || env.sign(p[0]) !== p[1]) return null;
      var s = JSON.parse(env.dec(p[0])); if (s.x < env.nowMs()) return null;
      var a = akunById(s.i); if (!a || a.u.aktif === 'TIDAK' || String(a.u.sesiVer || '1') !== s.v) return null;
      var role = a.t === 'Users_Client' ? 'Client' : a.u.role;
      var me = profil(a.u, role); me.exp = s.x; me.raw = a.u; return me;
    } catch (e) { return null; }
  }
  aksi('auth.login', null, false, function (c, p) {
    var un = wajib(p.username, 'Username').toLowerCase(), pw = wajib(p.password, 'Kata sandi');
    var kunci = 'gagal_' + un, n = +(env.cacheGet(kunci) || 0);
    if (n >= 5) throw galat('TERKUNCI', 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.');
    var u = semuaAkun().filter(function (x) { return x.aktif !== 'TIDAK' && (String(x.username).toLowerCase() === un || (x.email && String(x.email).toLowerCase() === un)); })[0];
    if (!u || env.hash(pw, u.salt) !== u.hash) { env.cachePut(kunci, String(n + 1), 900); throw galat('LOGIN', 'Username atau kata sandi salah.'); }
    env.cachePut(kunci, '0', 1);
    var role = u.role; return { token: buatToken(u, role), me: profil(u, role) };
  });
  var SEMUA = ['Client','Teknisi','Admin'], STAF = ['Teknisi','Admin'], ADMIN = ['Admin'];
  aksi('auth.boot', SEMUA, false, function (c) {
    var s = setelan(), open = 0;
    if (c.me.role !== 'Client') open = db.all('Tickets').filter(function (t) { return t.status === 'Open'; }).length;
    var me = profil(c.me.raw, c.me.role);
    return { me: me, badge: open, set: { namaAplikasi: s.namaAplikasi, statusOps: s.statusOps, jamBuka: s.jamBuka, jamTutup: s.jamTutup, zona: s.zona } };
  });
  aksi('akun.sandi', SEMUA, true, function (c, p) {
    var u = c.me.raw; if (env.hash(wajib(p.lama, 'Sandi lama'), u.salt) !== u.hash) throw galat('VALIDATION', 'Sandi lama salah.');
    var baru = sandiBaru(p.baru), salt = env.uuid(), ver = String(env.nowMs()), t = c.me.role === 'Client' ? 'Users_Client' : 'Users_Teknisi';
    db.update(t, c.me.id, { salt: salt, hash: env.hash(baru, salt), sesiVer: ver });
    return { token: buatToken(db.get(t, c.me.id), c.me.role) };
  });
  function sandiBaru(v) { v = String(v || ''); if (v.length < 8) throw galat('VALIDATION', 'Kata sandi minimal 8 karakter.'); return v; }

  /* ---------- halaman publik (tanpa data pribadi keterangan tiket) */
  aksi('publik.data', null, false, function (c, p) {
    var s = setelan(), all = db.all('Tickets'), batas = Math.min(Math.max(+p.batas || 4, 4), 50);
    var urut = all.slice().sort(function (a, b) { return b.tCreate < a.tCreate ? -1 : 1; });
    var nilai = all.filter(function (t) { return +t.rating > 0; }).sort(function (a, b) { return b.tRating < a.tRating ? -1 : 1; });
    return {
      set: { namaAplikasi: s.namaAplikasi, headerJudul: s.headerJudul, headerTeks: s.headerTeks, headerGambar: s.headerGambar, statusOps: s.statusOps, jamBuka: s.jamBuka, jamTutup: s.jamTutup, zona: s.zona },
      antrean: urut.slice(0, batas).map(function (t) { return { no: t.id, judul: t.kategori || t.tipe, departemen: t.departemen, status: t.status, waktu: t.tCreate }; }),
      total: urut.length,
      rating: { rata: nilai.length ? nilai.reduce(function (a, t) { return a + +t.rating; }, 0) / nilai.length : 0, jumlah: nilai.length },
      ulasan: nilai.slice(0, 6).map(function (t) { return { nama: t.namaClient, departemen: t.departemen, rating: +t.rating, komentar: t.komentar }; })
    };
  });

  /* ---------- tiket */
  function ringkas(t) { return { id: t.id, namaClient: t.namaClient, departemen: t.departemen, tipe: t.tipe, lokasi: t.lokasi, keterangan: String(t.keterangan).slice(0, 140), kategori: t.kategori, prioritas: t.prioritas, metode: t.metode, status: t.status, tCreate: t.tCreate, tDone: t.tDone, rating: +t.rating || 0, komentar: t.komentar, teknisiNama: t.teknisiNama }; }
  function terbaru(a, b) { return a.tCreate === b.tCreate ? (b.id < a.id ? -1 : 1) : (b.tCreate < a.tCreate ? -1 : 1); }
  function tiket(c, no) {
    var t = db.get('Tickets', no);
    if (!t || (c.me.role === 'Client' && t.clientId !== c.me.id)) throw galat('NOT_FOUND', 'Tiket tidak ditemukan.');
    return t;
  }
  aksi('tiket.saya', ['Client'], false, function (c) {
    return db.all('Tickets').filter(function (t) { return t.clientId === c.me.id; }).sort(terbaru).map(function (t) {
      var o = ringkas(t); if (t.status === 'Done' && !+t.rating) o.sig = sigRating(t.id); return o;
    });
  });
  aksi('tiket.list', STAF, false, function () { return db.all('Tickets').sort(terbaru).slice(0, 500).map(ringkas); });
  aksi('tiket.detail', SEMUA, false, function (c, p) {
    var t = tiket(c, p.no), o = {}; SKEMA.Tickets.forEach(function (k) { o[k] = t[k] === undefined ? '' : t[k]; });
    o.foto = String(o.foto || '').split(',').filter(Boolean);
    var a = o.asetId && db.get('Assets', o.asetId); o.aset = a ? { id: a.id, nama: a.nama, serial: a.serial } : null;
    if (c.me.role === 'Client' && t.status === 'Done' && !+t.rating) o.sig = sigRating(t.id);
    if (c.me.role === 'Client') delete o.creatorId;
    return o;
  });
  function nomorBaru() {
    var pre = 'REQ-' + env.now().slice(0, 4) + env.now().slice(5, 7) + '-', maks = 0;
    db.all('Tickets').forEach(function (t) { if (t.id.indexOf(pre) === 0) maks = Math.max(maks, +t.id.slice(pre.length) || 0); });
    return pre + ('00' + (maks + 1)).slice(-Math.max(3, String(maks + 1).length));
  }
  aksi('tiket.buat', SEMUA, true, function (c, p) {
    var cl = null, staf = c.me.role !== 'Client';
    if (!staf) cl = c.me.raw; else if (p.clientId) { cl = db.get('Users_Client', p.clientId); if (!cl) throw galat('VALIDATION', 'Client tidak ditemukan.'); }
    var pemilik = cl || c.me.raw;
    var t = {
      id: nomorBaru(), creatorRole: staf ? 'Teknisi' : 'Client', creatorId: c.me.id, clientId: cl ? cl.id : '',
      namaClient: pemilik.nama, departemen: pemilik.departemen || 'IT', jabatan: pemilik.jabatan || '', noHp: pemilik.noHp || '',
      tipe: pilih(p.tipe, ['Kerusakan','Konsultasi'], 'Tipe request'), lokasi: wajib(p.lokasi, 'Lokasi', 120), keterangan: wajib(p.keterangan, 'Keterangan masalah', 500),
      kategori: '', prioritas: 'Medium', metode: '', lokasiKerja: '', penanganan: '', jenis: 'Non-Aset', asetId: '', foto: '',
      status: 'Open', tCreate: env.now(), tProgress: '', tDone: '', rating: '', komentar: '', tRating: '', teknisiId: '', teknisiNama: ''
    };
    db.insert('Tickets', [t]);
    notif('baru', t);
    return { no: t.id };
  });
  function isiForm(t, p) {
    var u = {};
    if (p.kategori !== undefined) u.kategori = teks(p.kategori, 60);
    if (p.prioritas !== undefined) u.prioritas = pilih(p.prioritas, ['High','Medium','Low'], 'Prioritas');
    if (p.metode !== undefined) u.metode = p.metode ? pilih(p.metode, ['Remote','Call','On Site'], 'Metode') : '';
    if (p.lokasiKerja !== undefined) u.lokasiKerja = teks(p.lokasiKerja, 120);
    if (p.penanganan !== undefined) u.penanganan = teks(p.penanganan, 1500);
    if (p.jenis !== undefined) u.jenis = pilih(p.jenis, ['Aset','Non-Aset'], 'Jenis');
    if (p.asetId !== undefined) u.asetId = teks(p.asetId, 40);
    if ((u.jenis || t.jenis) === 'Non-Aset') u.asetId = '';
    else if (u.asetId && !db.get('Assets', u.asetId)) throw galat('VALIDATION', 'Aset tidak ditemukan.');
    return u;
  }
  function catatRiwayat(t) {
    var id = 'H-' + t.id, ada = db.get('Asset_History', id);
    var isi = { asetId: t.jenis === 'Aset' ? t.asetId : '', noTiket: t.id, tanggal: env.now().slice(0, 10), kerusakan: t.keterangan, penanganan: t.penanganan, teknisi: t.teknisiNama };
    if (ada) db.update('Asset_History', id, isi); else if (isi.asetId) { isi.id = id; db.insert('Asset_History', [isi]); }
  }
  aksi('tiket.progress', STAF, true, function (c, p) {
    var t = tiket(c, p.no); if (t.status !== 'Open') throw galat('VALIDATION', 'Tiket ini sudah berstatus ' + t.status + '.');
    var u = isiForm(t, p); u.status = 'Progress'; u.tProgress = env.now(); u.teknisiId = c.me.id; u.teknisiNama = c.me.nama;
    db.update('Tickets', t.id, u); notif('progress', db.get('Tickets', t.id)); return { ok: true };
  });
  aksi('tiket.simpan', STAF, true, function (c, p) {
    var t = tiket(c, p.no), u = isiForm(t, p); db.update('Tickets', t.id, u);
    if (t.status !== 'Open') catatRiwayat(db.get('Tickets', t.id));
    return { ok: true };
  });
  aksi('tiket.selesai', STAF, true, function (c, p) {
    var t = tiket(c, p.no); if (t.status !== 'Progress') throw galat('VALIDATION', 'Tiket harus berstatus Progress sebelum diselesaikan.');
    var u = isiForm(t, p), g = function (k) { return u[k] !== undefined ? u[k] : t[k]; };
    wajib(g('kategori'), 'Kategori masalah'); wajib(g('metode'), 'Metode pengerjaan'); wajib(g('penanganan'), 'Keterangan penanganan', 1500);
    if (g('jenis') === 'Aset') wajib(g('asetId'), 'Aset');
    u.status = 'Done'; u.tDone = env.now(); if (!t.teknisiId) { u.teknisiId = c.me.id; u.teknisiNama = c.me.nama; }
    db.update('Tickets', t.id, u); var baru = db.get('Tickets', t.id);
    catatRiwayat(baru); notif('done', baru, p.situs); return { ok: true };
  });
  aksi('foto.tambah', STAF, true, function (c, p) {
    var t = tiket(c, p.no);
    if (String(t.foto || '').split(',').filter(Boolean).length >= 6) throw galat('VALIDATION', 'Maksimal 6 foto per tiket.');
    var url = env.simpanFile(p.data, t.id);                        // unggah di LUAR kunci
    env.kunci(function () {
      var f = String(db.get('Tickets', p.no).foto || '').split(',').filter(Boolean); f.push(url);
      db.update('Tickets', p.no, { foto: f.join(',') });
    });
    return { url: url };
  }, 'lepas');
  aksi('foto.hapus', STAF, true, function (c, p) {
    var t = tiket(c, p.no);
    db.update('Tickets', t.id, { foto: String(t.foto || '').split(',').filter(function (u) { return u && u !== p.url; }).join(',') });
    return { ok: true };
  });

  /* ---------- rating via tautan WhatsApp (tanpa login, bertanda tangan) */
  function sigRating(no) { return env.sign('rating|' + no).slice(0, 20); }
  function tiketRating(p) {
    var t = db.get('Tickets', String(p.no || ''));
    if (!t || sigRating(t.id) !== p.sig) throw galat('NOT_FOUND', 'Tautan ulasan tidak valid.');
    return t;
  }
  aksi('rating.data', null, false, function (c, p) {
    var t = tiketRating(p); return { no: t.id, nama: t.namaClient, kategori: t.kategori || t.tipe, status: t.status, rating: +t.rating || 0, komentar: t.komentar };
  });
  aksi('rating.kirim', null, true, function (c, p) {
    var t = tiketRating(p); if (t.status !== 'Done') throw galat('VALIDATION', 'Tiket belum selesai.');
    if (+t.rating) throw galat('VALIDATION', 'Ulasan untuk tiket ini sudah terkirim.');
    var r = Math.round(+p.rating); if (!(r >= 1 && r <= 5)) throw galat('VALIDATION', 'Pilih rating 1–5 bintang.');
    db.update('Tickets', t.id, { rating: r, komentar: teks(p.komentar, 500), tRating: env.now() }); return { ok: true };
  });

  /* ---------- dashboard & referensi */
  aksi('ref.data', SEMUA, false, function (c) {
    var r = { kategori: db.all('Categories').filter(function (k) { return k.aktif !== 'TIDAK'; }).map(function (k) { return { id: k.id, nama: k.nama }; }) };
    if (c.me.role !== 'Client') {
      r.aset = db.all('Assets').filter(function (a) { return a.aktif !== 'TIDAK'; }).map(function (a) { return { id: a.id, nama: a.nama, serial: a.serial, pengguna: a.pengguna }; });
      r.client = db.all('Users_Client').filter(function (u) { return u.aktif !== 'TIDAK'; }).map(function (u) { return { id: u.id, nama: u.nama, departemen: u.departemen }; });
    }
    return r;
  });
  aksi('dash.data', STAF, false, function () {
    var all = db.all('Tickets').sort(terbaru), h = hari(), n = { hariIni: 0, Open: 0, Progress: 0, Done: 0 }, aktivitas = [];
    all.forEach(function (t) { n[t.status]++; if (t.tCreate.slice(0, 10) === h) n.hariIni++; });
    for (var i = -6; i <= 0; i++) {
      var d = geserHari(i);
      aktivitas.push({ tgl: d, dibuat: all.filter(function (t) { return t.tCreate.slice(0, 10) === d; }).length,
        progress: all.filter(function (t) { return t.tProgress.slice(0, 10) === d; }).length,
        done: all.filter(function (t) { return t.tDone.slice(0, 10) === d; }).length });
    }
    var sibuk = {}; all.forEach(function (t) { if (t.status === 'Progress') sibuk[t.teknisiId] = 1; });
    return {
      n: n, total: all.length, aktivitas: aktivitas,
      hariIni: all.filter(function (t) { return t.tCreate.slice(0, 10) === h || t.status !== 'Done'; }).slice(0, 30).map(ringkas),
      selesai: all.filter(function (t) { return t.status === 'Done'; }).slice(0, 12).map(ringkas),
      teknisi: db.all('Users_Teknisi').filter(function (u) { return u.aktif !== 'TIDAK'; }).map(function (u) {
        return { id: u.id, nama: u.nama, jabatan: u.jabatan || u.role, status: env.online(u.id) ? (sibuk[u.id] ? 'Sedang Tugas' : 'Online') : 'Away' };
      })
    };
  });

  /* ---------- aset */
  aksi('aset.list', STAF, false, function () {
    var hist = {}; db.all('Asset_History').forEach(function (r) { if (r.asetId) hist[r.asetId] = (hist[r.asetId] || 0) + 1; });
    return db.all('Assets').filter(function (a) { return a.aktif !== 'TIDAK'; }).map(function (a) { var o = {}; SKEMA.Assets.forEach(function (k) { o[k] = a[k] || ''; }); o.riwayat = hist[a.id] || 0; return o; });
  });
  aksi('aset.riwayat', STAF, false, function (c, p) {
    return db.all('Asset_History').filter(function (r) { return r.asetId === p.id; }).sort(function (a, b) { return b.tanggal < a.tanggal ? -1 : 1; });
  });
  function idBaru(tabel, pre) { var m = 0; db.all(tabel).forEach(function (r) { m = Math.max(m, +String(r.id).replace(pre, '') || 0); }); return pre + ('00' + (m + 1)).slice(-Math.max(3, String(m + 1).length)); }
  aksi('aset.simpan', STAF, true, function (c, p) {
    var d = { nama: wajib(p.nama, 'Nama barang'), serial: wajib(p.serial, 'Serial/Kode', 80), kategori: teks(p.kategori, 60), lokasi: teks(p.lokasi, 120), pengguna: teks(p.pengguna, 120),
      status: pilih(p.status, STATUS_ASET, 'Status aset'), tglBeli: teks(p.tglBeli, 10), garansi: teks(p.garansi, 10), aktif: 'YA' };
    if (db.all('Assets').some(function (a) { return a.aktif !== 'TIDAK' && a.id !== p.id && String(a.serial).toLowerCase() === d.serial.toLowerCase(); })) throw galat('VALIDATION', 'Serial/kode sudah dipakai aset lain.');
    if (p.id) { if (!db.get('Assets', p.id)) throw galat('NOT_FOUND', 'Aset tidak ditemukan.'); db.update('Assets', p.id, d); return { id: p.id }; }
    d.id = wajib(p.noAset, 'No Aset', 40);
    if (!/^[A-Za-z0-9][A-Za-z0-9._\/-]{0,29}$/.test(d.id)) throw galat('VALIDATION', 'No Aset maksimal 30 karakter: huruf, angka, titik, garis (tanpa spasi).');
    if (db.all('Assets').some(function (a) { return String(a.id).toLowerCase() === d.id.toLowerCase(); })) throw galat('VALIDATION', 'No Aset sudah dipakai (termasuk aset yang pernah dihapus).');
    db.insert('Assets', [d]); return { id: d.id };
  });
  aksi('aset.hapus', ADMIN, true, function (c, p) { if (!db.get('Assets', p.id)) throw galat('NOT_FOUND', 'Aset tidak ditemukan.'); db.update('Assets', p.id, { aktif: 'TIDAK' }); return { ok: true }; });

  /* ---------- laporan */
  aksi('report.data', STAF, false, function (c, p) {
    var dari = teks(p.dari, 10) || geserHari(-29), sampai = teks(p.sampai, 10) || hari();
    var rows = db.all('Tickets').filter(function (t) { var d = t.tCreate.slice(0, 10); return d >= dari && d <= sampai; }).sort(terbaru);
    var st = { Open: 0, Progress: 0, Done: 0 }, kat = {}, rn = 0, rt = 0, mn = 0, mt = 0, tren = {};
    rows.forEach(function (t) {
      st[t.status]++; var k = t.kategori || 'Belum dikategorikan'; kat[k] = (kat[k] || 0) + 1;
      if (+t.rating) { rn++; rt += +t.rating; var b = t.tCreate.slice(0, 7); tren[b] = tren[b] || [0, 0]; tren[b][0] += +t.rating; tren[b][1]++; }
      if (t.tDone) { mn++; mt += menit(t.tCreate, t.tDone); }
    });
    return { dari: dari, sampai: sampai, total: rows.length, status: st,
      kategori: Object.keys(kat).map(function (k) { return { nama: k, n: kat[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8),
      rating: rn ? rt / rn : 0, menit: mn ? Math.round(mt / mn) : 0,
      tren: Object.keys(tren).sort().slice(-6).map(function (b) { return { bulan: b, rata: tren[b][0] / tren[b][1] }; }),
      rows: rows.slice(0, 2000).map(function (t) { var o = ringkas(t); o.keterangan = t.keterangan; o.penanganan = t.penanganan; o.lokasi = t.lokasi; return o; }) };
  });

  /* ---------- admin */
  aksi('admin.data', ADMIN, false, function () {
    var bersih = function (u) { var o = profil(u, u.role || 'Client'); o.email = u.email || ''; return o; };
    var hidup = function (u) { return u.aktif !== 'TIDAK'; };
    var s = setelan();
    return { set: s, teknisi: db.all('Users_Teknisi').filter(hidup).map(bersih), client: db.all('Users_Client').filter(hidup).map(bersih),
      kategori: db.all('Categories').filter(hidup).map(function (k) { return { id: k.id, nama: k.nama }; }),
      tokenWa: env.rahasiaSamar('WA_TOKEN'),
      log: db.all('AntrianNotif').slice(-15).reverse().map(function (r) { return { tujuan: String(r.tujuan).replace(/(\d{4})\d+(\d{3})/, '$1••••$2'), event: r.event, ref: r.ref, status: r.status, respon: String(r.respon).slice(0, 80), dibuat: r.dibuat }; }) };
  });
  aksi('admin.user.simpan', ADMIN, true, function (c, p) {
    var client = p.jenis === 'client', t = client ? 'Users_Client' : 'Users_Teknisi';
    var un = wajib(p.username, 'Username', 40).toLowerCase();
    if (!/^[a-z0-9._@-]{3,}$/.test(un)) throw galat('VALIDATION', 'Username minimal 3 karakter: huruf, angka, titik, garis.');
    if (semuaAkun().some(function (u) { return u.aktif !== 'TIDAK' && u.id !== p.id && String(u.username).toLowerCase() === un; })) throw galat('VALIDATION', 'Username sudah dipakai.');
    var d = { username: un, email: teks(p.email, 120), nama: wajib(p.nama, 'Nama', 80), jabatan: teks(p.jabatan, 80), noHp: teks(p.noHp, 20).replace(/[^\d+]/g, ''), aktif: 'YA' };
    if (client) d.departemen = wajib(p.departemen, 'Departemen', 80); else d.role = pilih(p.role, ['Teknisi','Admin'], 'Role');
    if (p.id) {
      if (!db.get(t, p.id)) throw galat('NOT_FOUND', 'Akun tidak ditemukan.');
      if (p.id === c.me.id && d.role !== 'Admin') throw galat('VALIDATION', 'Anda tidak bisa menurunkan peran akun sendiri.');
      db.update(t, p.id, d);
    } else {
      var salt = env.uuid(); d.salt = salt; d.hash = env.hash(sandiBaru(p.password), salt); d.sesiVer = '1'; d.id = idBaru(t, client ? 'C' : 'T'); db.insert(t, [d]);
    }
    return { ok: true };
  });
  aksi('admin.user.sandi', ADMIN, true, function (c, p) {
    var a = akunById(p.id); if (!a) throw galat('NOT_FOUND', 'Akun tidak ditemukan.');
    var salt = env.uuid(); db.update(a.t, p.id, { salt: salt, hash: env.hash(sandiBaru(p.password), salt), sesiVer: String(env.nowMs()) }); return { ok: true };
  });
  aksi('admin.user.hapus', ADMIN, true, function (c, p) {
    if (p.id === c.me.id) throw galat('VALIDATION', 'Tidak bisa menghapus akun sendiri.');
    var a = akunById(p.id); if (!a) throw galat('NOT_FOUND', 'Akun tidak ditemukan.');
    db.update(a.t, p.id, { aktif: 'TIDAK' }); return { ok: true };
  });
  aksi('admin.set', ADMIN, true, function (c, p) {
    var boleh = ['namaAplikasi','headerJudul','headerTeks','statusOps','jamBuka','jamTutup','zona','appUrl','waAktif','waProvider','waDomain','waBaru','waProgress','waDone','waBypass'].concat(Object.keys(SETELAN_AWAL).filter(function (k) { return k.indexOf('tpl') === 0; }));
    boleh.forEach(function (k) {
      if (p[k] === undefined) return;
      if (k.indexOf('tpl') === 0) { setSetelan(k, teks(String(p[k]).replace(/\r\n/g, '\n'), 1000) || SETELAN_AWAL[k]); return; }   // kosong = teks bawaan
      var v = teks(p[k], 400);
      if (k === 'statusOps') pilih(v, ['OPEN','CLOSE'], 'Status');
      if (k === 'waProvider') pilih(v, ['fonnte','wablas'], 'Provider');
      if ((k === 'appUrl' || k === 'waDomain') && v && !/^https:\/\/[^\s"'<>]+$/.test(v)) throw galat('VALIDATION', 'Alamat harus diawali https://');
      setSetelan(k, v.replace(/\/+$/, ''));
    });
    if (p.token) env.setRahasia('WA_TOKEN', p.token === '__HAPUS__' ? '' : String(p.token).trim());
    return { ok: true };
  });
  aksi('admin.header', ADMIN, true, function (c, p) {
    var url = env.simpanFile(p.data, 'header'); env.kunci(function () { setSetelan('headerGambar', url); }); return { url: url };
  }, 'lepas');
  aksi('admin.kategori.simpan', ADMIN, true, function (c, p) {
    var nama = wajib(p.nama, 'Nama kategori', 40);
    if (db.all('Categories').some(function (k) { return k.aktif !== 'TIDAK' && k.id !== p.id && k.nama.toLowerCase() === nama.toLowerCase(); })) throw galat('VALIDATION', 'Kategori sudah ada.');
    if (p.id) db.update('Categories', p.id, { nama: nama }); else db.insert('Categories', [{ id: idBaru('Categories', 'K'), nama: nama, aktif: 'YA' }]);
    return { ok: true };
  });
  aksi('admin.kategori.hapus', ADMIN, true, function (c, p) { db.update('Categories', p.id, { aktif: 'TIDAK' }); return { ok: true }; });
  aksi('admin.wa.tes', ADMIN, false, function (c, p) {
    var hp = hp62(p.noHp || c.me.noHp); if (!hp) throw galat('VALIDATION', 'Isi nomor tujuan yang valid.');
    var s = setelan(); return env.kirimWA(s, hp, isiPesan(s, 'tplTes', {}));
  });

  /* ---------- WhatsApp: hanya MENGANTRE di sini; pengiriman di luar kunci */
  function hp62(v) { var s = String(v || '').replace(/\D/g, ''); if (s.indexOf('0') === 0) s = '62' + s.slice(1); else if (s.indexOf('8') === 0) s = '62' + s; return /^62\d{8,13}$/.test(s) ? s : ''; }
  function isiPesan(s, kunci, nilai) {
    var v = { aplikasi: s.namaAplikasi, jamBuka: s.jamBuka, jamTutup: s.jamTutup, zona: s.zona }; for (var k in nilai) v[k] = nilai[k];
    var pola = s[kunci] || SETELAN_AWAL[kunci];
    if (v.link === '') pola = pola.split('\n').filter(function (b) { return b.indexOf('{link}') < 0; }).join('\n');
    return pola.replace(/\{(\w+)\}/g, function (m, n) { return Object.prototype.hasOwnProperty.call(v, n) ? String(v[n]) : m; });
  }
  function notif(event, t, situs) {
    var s = setelan();
    if (s.waAktif !== 'YA') return;
    if (t.creatorRole === 'Teknisi' && s.waBypass === 'YA') return;
    if (s[{ baru: 'waBaru', progress: 'waProgress', done: 'waDone' }[event]] !== 'YA') return;
    var rows = [], tambah = function (hp, nama, pesan) {
      var no = hp62(hp); if (!no) return;
      rows.push({ id: env.uuid(), tujuan: no, nama: nama, pesan: pesan, event: event, ref: t.id, status: 'Antri', percobaan: 0, respon: '', dibuat: env.now(), dikirim: '' });
    };
    var data = { nama: t.namaClient, tiket: t.id, teknisi: t.teknisiNama, departemen: t.departemen, tipe: t.tipe, lokasi: t.lokasi, keterangan: t.keterangan, kategori: t.kategori || t.tipe };
    var saatIni = s.statusOps === 'CLOSE' ? 'Tutup' : 'Buka';
    if (event === 'baru') {
      tambah(t.noHp, t.namaClient, isiPesan(s, 'tplBaru' + saatIni, data));
      db.all('Users_Teknisi').forEach(function (u) { if (u.aktif !== 'TIDAK') tambah(u.noHp, u.nama, isiPesan(s, 'tplBaruTeknisi', data)); });
    } else if (event === 'progress') {
      tambah(t.noHp, t.namaClient, isiPesan(s, 'tplProgress' + saatIni, data));
    } else {
      // Alamat situs dari pengaturan; bila kosong, pakai alamat aplikasi yang sedang dibuka teknisi
      var basis = s.appUrl || (/^https:\/\/[^\s"'<>#?]+$/.test(String(situs || '')) ? String(situs).replace(/(\/index\.html)?\/*$/, '') : '');
      data.link = basis ? basis + '/#/rating?no=' + t.id + '&sig=' + sigRating(t.id) : '';
      var pesan = isiPesan(s, 'tplDone', data);
      if (data.link && pesan.indexOf(data.link) < 0) pesan += '\nBeri penilaian: ' + data.link;
      tambah(t.noHp, t.namaClient, pesan);
    }
    if (rows.length) { db.insert('AntrianNotif', rows); env.antrean(rows.length); }
  }
  aksi('notif.kuras', SEMUA, false, function () { return { n: env.kurasAntrean() }; }, 'lepas');
  A['rating.kirim'].publik = true;

  function handle(req) {
    try {
      var a = Object.prototype.hasOwnProperty.call(A, req.action) ? A[req.action] : null;
      if (!a) throw galat('NOT_FOUND', 'Aksi tidak dikenal.');
      var p = req.payload || {};
      var jalan = function () {
        var c = { me: null };
        if (!a.publik) {
          c.me = verifikasi(req.token);
          if (!c.me) throw galat('AUTH_REQUIRED', 'Sesi berakhir, silakan masuk lagi.');
          if (a.roles.indexOf(c.me.role) < 0) throw galat('FORBIDDEN', 'Anda tidak punya akses untuk tindakan ini.');
          env.tandaiOnline(c.me.id);
        }
        return a.fn(c, p);
      };
      return { ok: true, data: a.tulis && !a.lepas ? env.kunci(jalan) : jalan() };
    } catch (e) {
      if (!e.code && env.log) env.log(e);
      return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan di server.' } };
    }
  }
  return { A: A, handle: handle, verifikasi: verifikasi };
}
