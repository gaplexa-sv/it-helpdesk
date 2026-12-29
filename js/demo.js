/* Mode demo: logika yang sama dengan server, data di localStorage. Aktif hanya bila GAS_API_URL kosong. */
var Demo = (function () {
  if (!DEMO) return null;
  var db, L, KUNCI = 'helpdesk_demo_v1', cache = {}, nq = 0;
  var b64 = function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  function h(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { a = (a * 33) ^ s.charCodeAt(i); b = (b * 31) ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function waktu(mundurMenit) { var d = new Date(Date.now() - (mundurMenit || 0) * 60000), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
  function simpan() { simpanLokal(localStorage, KUNCI, db); }
  var env = {
    db: {
      all: function (t) { return (db[t] = db[t] || []).slice(); },
      get: function (t, id) { return (db[t] || []).filter(function (r) { return r.id === id; })[0] || null; },
      insert: function (t, rows) { db[t] = (db[t] || []).concat(rows); },
      update: function (t, id, patch) { var r = this.get(t, id); for (var k in patch) r[k] = patch[k]; }
    },
    kunci: function (fn) { var r = fn(); simpan(); return r; },
    now: function () { return waktu(0); }, nowMs: function () { return Date.now(); },
    uuid: function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); },
    enc: b64, dec: function (s) { return decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))); },
    sign: function (s) { return h('demo|' + s); }, hash: function (p, s) { return h(p + '|' + s); },
    cacheGet: function (k) { return cache[k]; }, cachePut: function (k, v) { cache[k] = v; },
    online: function (id) { return !!cache['on_' + id]; }, tandaiOnline: function (id) { cache['on_' + id] = 1; },
    simpanFile: function (data) { return data; },
    rahasiaSamar: function () { return db.token ? '••••••' : ''; }, setRahasia: function (k, v) { db.token = v ? 1 : 0; },
    antrean: function (n) { nq += n; },
    kurasAntrean: function () { var n = 0; (db.AntrianNotif || []).forEach(function (r) { if (r.status === 'Antri') { r.status = 'Terkirim'; r.respon = 'Simulasi (mode demo)'; n++; } }); simpan(); return n; },
    kirimWA: function () { return { ok: false, info: 'Mode demo tidak mengirim WhatsApp.' }; },
    log: function (e) { console.error(e); }
  };
  function isiContoh() {
    db = {}; Object.keys(SKEMA).forEach(function (t) { db[t] = []; });
    var akun = function (o) { o.salt = 's' + o.id; o.hash = env.hash('demo12345', o.salt); o.aktif = 'YA'; o.sesiVer = '1'; o.email = ''; return o; };
    db.Users_Teknisi = [akun({ id: 'T001', username: 'admin', nama: 'Dewi Lestari', jabatan: 'System Admin', noHp: '081100000001', role: 'Admin' }), akun({ id: 'T002', username: 'budi', nama: 'Budi Santoso', jabatan: 'Teknisi IT', noHp: '081100000002', role: 'Teknisi' }), akun({ id: 'T003', username: 'andi', nama: 'Andi Wijaya', jabatan: 'Hardware Support', noHp: '081100000003', role: 'Teknisi' })];
    db.Users_Client = [akun({ id: 'C001', username: 'rina', nama: 'Rina Kusuma', jabatan: 'Staf Keuangan', departemen: 'Finance & Accounting', noHp: '081200000001' }), akun({ id: 'C002', username: 'ahmad', nama: 'Ahmad Fauzi', jabatan: 'Staf HRD', departemen: 'Human Resources', noHp: '081200000002' })];
    db.Categories = ['WIFI','Rhapsody','Onity','Hardware'].map(function (n, i) { return { id: 'K00' + (i + 1), nama: n, aktif: 'YA' }; });
    var aset = function (id, nama, serial, kat, lok, png, st) { return { id: id, nama: nama, serial: serial, kategori: kat, lokasi: lok, pengguna: png, status: st, tglBeli: '2024-01-12', garansi: '2027-01-12', aktif: 'YA' }; };
    db.Assets = [aset('AST-001', 'MacBook Pro 14" M3', 'LPT-2024-001', 'Laptop', 'Lt. 3 Divisi Produk', 'Rina Kusuma', 'Dipinjam'), aset('AST-002', 'HP LaserJet Pro M404dn', 'PRT-2023-018', 'Printer', 'Lt. 2 Ruang HRD', 'Ruang HRD', 'Rusak'), aset('AST-003', 'Dell UltraSharp 27"', 'MON-2024-042', 'Monitor', 'Lt. 4 Desain', 'Tim Desain', 'Aktif'), aset('AST-004', 'Cisco Catalyst 2960-X', 'NET-2022-007', 'Jaringan', 'Lt. 1 Server', 'Ruang Server', 'Diperbaiki')];
    var contoh = [['Tidak bisa terhubung WIFI lantai 3, muncul "No Internet".','WIFI',0,'Open',35,'Kerusakan'], ['Printer resepsionis tidak bisa mencetak.','Hardware',1,'Open',90,'Kerusakan'], ['Sinkronisasi Rhapsody gagal sejak pagi.','Rhapsody',0,'Progress',200,'Kerusakan'], ['Kartu kunci kamar Onity tidak terbaca.','Onity',1,'Done',1500,'Kerusakan'], ['Konsultasi akses VPN untuk kerja jarak jauh.','WIFI',0,'Done',2900,'Konsultasi'], ['Layar monitor berkedip.','Hardware',1,'Done',4400,'Kerusakan'], ['Baterai laptop cepat habis.','Hardware',0,'Done',5900,'Kerusakan']];
    db.Tickets = contoh.map(function (c, i) {
      var u = db.Users_Client[c[2]], t = db.Users_Teknisi[1 + i % 2], mulai = c[4];
      return { id: 'REQ-' + waktu(mulai).slice(0, 7).replace('-', '') + '-' + ('00' + (contoh.length - i)).slice(-3), creatorRole: 'Client', creatorId: u.id, clientId: u.id, namaClient: u.nama, departemen: u.departemen, jabatan: u.jabatan, noHp: u.noHp, tipe: c[5], lokasi: 'Gedung Utama Lt. ' + (1 + i % 3), keterangan: c[0], kategori: c[3] === 'Open' ? '' : c[1], prioritas: ['High','Medium','Low'][i % 3], metode: c[3] === 'Open' ? '' : ['On Site','Remote','Call'][i % 3], lokasiKerja: '', penanganan: c[3] === 'Done' ? 'Sudah diperiksa dan diperbaiki, berfungsi normal.' : '', jenis: i === 6 ? 'Aset' : 'Non-Aset', asetId: i === 6 ? 'AST-001' : '', foto: '', status: c[3], tCreate: waktu(mulai), tProgress: c[3] === 'Open' ? '' : waktu(mulai - 15), tDone: c[3] === 'Done' ? waktu(mulai - 90) : '', rating: i === 3 ? 5 : i === 4 ? 4 : '', komentar: i === 3 ? 'Respon sangat cepat, terima kasih!' : i === 4 ? 'Penjelasannya jelas.' : '', tRating: i === 3 || i === 4 ? waktu(mulai - 100) : '', teknisiId: c[3] === 'Open' ? '' : t.id, teknisiNama: c[3] === 'Open' ? '' : t.nama };
    });
    var t = db.Tickets[6]; db.Asset_History = [{ id: 'H-' + t.id, asetId: 'AST-001', noTiket: t.id, tanggal: t.tDone.slice(0, 10), kerusakan: t.keterangan, penanganan: t.penanganan, teknisi: t.teknisiNama }];
    simpan();
  }
  function siap() { if (L) return; db = bacaLokal(localStorage, KUNCI); if (!db || !db.Users_Teknisi) isiContoh(); L = buatLogika(env); }
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  return {
    kirim: function (req) {
      siap(); nq = 0;
      var res;
      if (req.action === 'batch') res = { ok: true, data: req.payload.calls.map(function (c) { return L.handle({ action: c.action, token: req.token, payload: salin(c.payload) }); }) };
      else {
        var p = salin(req.payload), s = p._sesudah; delete p._sesudah;
        res = L.handle({ action: req.action, token: req.token, payload: p });
        if (res.ok && s) res.sesudah = s.map(function (c) { return L.handle({ action: c[0], token: (res.data && res.data.token) || req.token, payload: salin(c[1]) }); });
      }
      if (nq) res.nq = nq;
      res = salin(res);
      return new Promise(function (ok) { setTimeout(function () { ok(res); }, 120); });
    }
  };
})();
