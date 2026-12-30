/* Inti: utilitas, API, lapisan data (SWR + batch), sesi, router, kerangka. */
var CFG = window.CONFIG || {}, DEMO = !CFG.GAS_API_URL, Halaman = {};
function esc(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var IKON = {
  dash: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z', tiket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM15 7v10', kanban: 'M4 4h16v16H4zM9 8v8M15 8v4', aset: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
  report: 'M5 20V10M12 20V4M19 20v-7', darurat: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', cari: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M21 21l-5-5', lonceng: 'M6 9a6 6 0 0 1 12 0c0 6 2 8 2 8H4s2-2 2-8M10 21h4',
  menu: 'M4 6h16M4 12h16M4 18h16', cek: 'M5 12l5 5 9-10', jam: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2', putar: 'M20 8a8 8 0 0 0-15-1M4 3v4h4M4 16a8 8 0 0 0 15 1M20 21v-4h-4', tambah: 'M12 5v14M5 12h14',
  balik: 'M19 12H5M11 6l-6 6 6 6', unggah: 'M12 16V4M7 9l5-5 5 5M4 20h16', unduh: 'M12 4v12M7 11l5 5 5-5M4 20h16', edit: 'M4 20h4L19 9l-4-4L4 16z', hapus: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', kunci: 'M8 11a4 4 0 1 0 0 8a4 4 0 1 0 0-8M11 12l9-9M16 7l3 3',
  awas: 'M12 3l10 18H2zM12 10v5M12 18v.1', chat: 'M4 5h16v12H9l-5 4z', pin: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12M12 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4', bintang: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.7l6.2-.9z', keluar: 'M10 4H4v16h6M14 8l4 4-4 4M8 12h10'
};
function ik(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IKON[n] + '"/></svg>'; }
var BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function tgl(v, jam) { v = String(v || ''); if (!v) return '—'; var t = +v.slice(8, 10) + ' ' + BLN[+v.slice(5, 7) - 1] + ' ' + v.slice(0, 4); return jam && v.length > 10 ? t + ', ' + v.slice(11, 16) : t; }
function inisial(n) { return esc(String(n || '?').split(/\s+/).map(function (x) { return x[0]; }).slice(0, 2).join('').toUpperCase()); }
function pil(v, label) { return '<span class="pil ' + esc(v) + '">' + esc(label || v) + '</span>'; }
function bintang(n) { n = Math.round(n || 0); return n ? '<span class="bintang" aria-label="' + n + ' dari 5 bintang">' + '★★★★★'.slice(0, n) + '<span style="color:#CBD5E1">' + '★★★★★'.slice(n) + '</span></span>' : '<span class="mut kecil">Belum dinilai</span>'; }
function kosong(judul, teks, tombol) { return '<div class="kosong"><div class="bul">' + ik('tiket') + '</div><h3>' + esc(judul) + '</h3><p>' + esc(teks || '') + '</p>' + (tombol || '') + '</div>'; }
function toast(t, j) { var d = document.createElement('div'); d.className = j || ''; d.textContent = t; document.getElementById('toast').appendChild(d); setTimeout(function () { d.remove(); }, j === 'e' ? 6000 : 3500); }
function hash(s) { s = JSON.stringify(s) || ''; var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function simpanLokal(store, k, v) { try { if (v === null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); } catch (e) { } }
function bacaLokal(store, k) { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } }

var bilah = { n: 0, mulai: function () { var b = document.getElementById('bilah'); if (!this.n++) { b.style.opacity = 1; b.style.width = '70%'; } }, selesai: function () { var b = document.getElementById('bilah'); if (--this.n <= 0) { this.n = 0; b.style.width = '100%'; setTimeout(function () { b.style.opacity = 0; b.style.width = 0; }, 250); } } };

/* ---------- API */
var API = {
  token: '',
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, p = {}; for (var k in payload) p[k] = payload[k];
    if (o.sesudah) p._sesudah = o.sesudah;
    if (!o.diam) bilah.mulai();
    return this.kirim({ action: action, token: this.token, payload: p }, 0).then(function (res) {
      if (!o.diam) bilah.selesai();
      if (res.nq > 0) kurasNotif();
      if (!res.ok) { var e = new Error((res.error || {}).message || 'Gagal.'); e.code = (res.error || {}).code; if (e.code === 'AUTH_REQUIRED') Sesi.keluar(e.message); throw e; }
      return o.lengkap ? res : res.data;
    }, function (e) { if (!o.diam) bilah.selesai(); throw e; });
  },
  kirim: function (req, coba) {
    var self = this;
    if (DEMO) return Demo.kirim(req);
    var ulang = BACA[req.action] || req.action === 'batch', ctrl = new AbortController(), batas = setTimeout(function () { ctrl.abort(); }, 60000);
    var lagi = function () { return new Promise(function (ok) { setTimeout(ok, 700 * (coba + 1)); }).then(function () { return self.kirim(req, coba + 1); }); };
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: ctrl.signal })
      .then(function (r) { return r.text(); }).then(function (t) { return JSON.parse(t); })
      .then(function (res) { clearTimeout(batas); if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return lagi(); return res; },
        function () { clearTimeout(batas); if (ulang && coba < 2) return lagi(); throw new Error('Tidak dapat terhubung ke server. Periksa koneksi lalu muat ulang sebelum mengulang.'); });
  }
};
var BACA = { 'publik.data': 1, 'auth.boot': 1, 'dash.data': 1, 'tiket.saya': 1, 'tiket.list': 1, 'tiket.detail': 1, 'ref.data': 1, 'aset.list': 1, 'aset.riwayat': 1, 'report.data': 1, 'admin.data': 1, 'rating.data': 1 };
var tmrNotif; function kurasNotif() { clearTimeout(tmrNotif); tmrNotif = setTimeout(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600); }

/* ---------- data: cache SWR, dedupe, batch per tik */
var Data = {
  c: {}, jalan: {}, antre: null, gen: 0,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p) {
    var k = this.kunci(a, p), e = this.c[k];
    if (!e) return this.jaringan(a, p, k, false);
    if (Date.now() - e.t > 30000) this.jaringan(a, p, k, true);
    return Promise.resolve(e.d);
  },
  jaringan: function (a, p, k, latar) {
    var self = this, gen = this.gen;
    if (this.jalan[k]) return this.jalan[k];
    var pr = this.masuk(a, p, latar).then(function (d) {
      if (gen !== self.gen) return d;                                  // ada tulis di tengah jalan: jangan simpan hasil lama
      delete self.jalan[k]; var lama = self.c[k], h = hash(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpan();
      if (latar && lama && lama.h !== h) Router.segarkan(k);
      return d;
    }, function (e) { if (gen === self.gen) delete self.jalan[k]; if (latar) return self.c[k] && self.c[k].d; throw e; });
    this.jalan[k] = pr; return pr;
  },
  masuk: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self.kirim(); }, 0); }
      self.antre.push({ a: a, p: p || {}, ok: ok, gagal: gagal, diam: diam });
    });
  },
  kirim: function () {
    var q = this.antre; this.antre = null;
    if (q.length === 1) { API.panggil(q[0].a, q[0].p, { diam: q[0].diam }).then(q[0].ok, q[0].gagal); return; }
    API.panggil('batch', { calls: q.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: q.every(function (j) { return j.diam; }) }).then(function (h) {
      q.forEach(function (j, i) { var r = h[i] || {}; if (r.ok) j.ok(r.data); else { var e = new Error((r.error || {}).message || 'Gagal.'); e.code = (r.error || {}).code; if (e.code === 'AUTH_REQUIRED') Sesi.keluar(e.message); j.gagal(e); } });
    }, function (e) { q.forEach(function (j) { j.gagal(e); }); });
  },
  /* TULIS: 1 perjalanan. Cache lama dibuang, hasil baca-ulang (_sesudah) langsung mengisi cache. */
  tulis: function (a, p, sesudah) {
    var self = this;
    return API.panggil(a, p, { sesudah: sesudah, lengkap: true }).then(function (res) {
      self.gen++; self.c = {}; self.jalan = {};
      (res.sesudah || []).forEach(function (r, i) { if (r && r.ok) self.c[self.kunci(sesudah[i][0], sesudah[i][1])] = { d: r.data, t: Date.now(), h: hash(r.data) }; });
      self.simpan(); return res.data;
    });
  },
  prefetch: function (daftar) { var self = this; daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k]) self.jaringan(x[0], x[1] || {}, k, true); }); },
  tmr: 0,
  simpan: function () { clearTimeout(this.tmr); this.tmr = setTimeout(function () { if (Sesi.me) simpanLokal(sessionStorage, 'swr_' + Sesi.me.id, Data.c); }, 800); },
  pulihkan: function () { var o = bacaLokal(sessionStorage, 'swr_' + Sesi.me.id) || {}; for (var k in o) { o[k].t = 0; this.c[k] = o[k]; } },
  bersih: function () { clearTimeout(this.tmr); this.gen++; this.c = {}; this.jalan = {}; if (Sesi.me) simpanLokal(sessionStorage, 'swr_' + Sesi.me.id, null); }
};

/* ---------- sesi */
var Sesi = {
  me: null, boot: null,
  muat: function () { var s = bacaLokal(sessionStorage, 'sesi'); if (s) { API.token = s.token; this.boot = s.boot; this.me = s.boot.me; Data.pulihkan(); } },
  terapkan: function (token, boot) { if (token) API.token = token; this.boot = boot; this.me = boot.me; simpanLokal(sessionStorage, 'sesi', { token: API.token, boot: boot }); },
  staf: function () { return this.me && this.me.role !== 'Client'; },
  awal: function () { return this.staf() ? 'dashboard' : 'saya'; },
  keluar: function (pesan) {
    if (!this.me) return;
    Data.bersih(); this.me = this.boot = null; API.token = ''; simpanLokal(sessionStorage, 'sesi', null);
    if (pesan) toast(pesan, 'n'); location.hash = '#/'; Router.jalan();
  },
  segarkanBoot: function () {
    if (!this.me || document.hidden) return;
    API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hash(b) !== hash(Sesi.boot)) { Sesi.terapkan(null, b); Shell.perbarui(); } }).catch(function () { });
  }
};

/* ---------- kerangka aplikasi */
var MENU = [['dashboard','Dashboard','dash'],['tiket','Tiket','tiket'],['kanban','Kanban Board','kanban','Kanban'],['aset','Aset','aset'],['report','Report','report']];
var MENU_CLIENT = [['saya','Tiket Saya','tiket','Tiket'],['buat','Buat Tiket','tambah','Buat']];
var Shell = {
  pasang: function () {
    if (document.querySelector('.shell')) return;
    document.getElementById('app').innerHTML = '<div class="shell"><aside class="side" id="side"></aside><div style="min-width:0">' +
      '<header class="top"><button class="menu-hp" data-menu aria-label="Buka menu">' + ik('menu') + '</button>' +
      '<form class="cari" id="fcari" role="search">' + ik('cari') + '<input name="q" placeholder="' + (Sesi.staf() ? 'Cari tiket atau klien…' : 'Cari tiket saya…') + '" aria-label="Cari"></form>' +
      '<button class="lonceng" id="lonceng" aria-label="Notifikasi">' + ik('lonceng') + '</button><button class="saya" data-akun></button></header>' +
      '<main class="isi" id="isi"></main></div></div><nav class="bawah" id="bawah"></nav>';
    document.getElementById('fcari').onsubmit = function (e) { e.preventDefault(); location.hash = '#/' + (Sesi.staf() ? 'tiket?f=Semua&q=' : 'saya?q=') + encodeURIComponent(this.q.value.trim()); };
    document.getElementById('lonceng').onclick = function () { location.hash = Sesi.staf() ? '#/tiket?f=Open' : '#/saya'; };
    this.perbarui();
  },
  perbarui: function () {
    var side = document.getElementById('side'); if (!side) return;
    var me = Sesi.me, b = Sesi.boot, menu = Sesi.staf() ? MENU : MENU_CLIENT, akt = Router.nama;
    var a = function (m, hp) { var n = m[0] === 'tiket' && b.badge ? '<span class="badge">' + b.badge + '</span>' : ''; return '<a href="#/' + m[0] + '" class="' + (hp ? '' : 'nav ') + (akt === m[0] ? 'on' : '') + '">' + ik(m[2]) + '<span>' + (hp ? m[3] || m[1] : m[1]) + '</span>' + n + '</a>'; };
    var buka = b.set.statusOps === 'OPEN';
    side.innerHTML = '<a class="logo" href="#/' + Sesi.awal() + '"><img src="ikon.svg" alt=""><span><b>IT Helpdesk</b><small>' + esc(b.set.namaAplikasi) + '</small></span></a>' + menu.map(function (m) { return a(m); }).join('') +
      (me.role === 'Admin' ? '<div class="sec">ADMIN</div>' + a(['admin','Page Darurat','darurat']) : '') +
      '<button class="nav" data-keluar style="border:0;background:none;text-align:left">' + ik('keluar') + 'Keluar</button>' +
      '<div class="ops"><b><span class="dot ' + (buka ? '' : 'c') + '"></span>STATUS PELAYANAN: ' + esc(b.set.statusOps) + '</b><div class="kecil">Jam ' + esc(b.set.jamBuka) + '–' + esc(b.set.jamTutup) + ' ' + esc(b.set.zona) + '</div>' + (me.role === 'Admin' ? '<a class="btn sm" href="#/admin">Ubah Status</a>' : '') + '</div>';
    document.getElementById('bawah').innerHTML = menu.slice(0, 4).map(function (m) { return a(m, 1); }).join('') + '<button data-menu>' + ik('menu') + '<span>Menu</span></button>';
    document.querySelector('[data-akun]').innerHTML = '<span class="av">' + inisial(me.nama) + '</span><div><b>' + esc(me.nama) + '</b><div class="mut kecil">' + esc(me.jabatan || me.role) + '</div></div>';
    document.querySelector('#lonceng').innerHTML = ik('lonceng') + (b.badge ? '<i></i>' : '');
  }
};
document.addEventListener('click', function (e) {
  var side = document.getElementById('side'); if (!side) return;
  if (e.target.closest('[data-menu]')) side.classList.toggle('buka');
  else if (e.target.closest('.side a, [data-keluar]') || !e.target.closest('.side')) side.classList.remove('buka');
  if (e.target.closest('[data-keluar]')) Sesi.keluar('Anda sudah keluar.');
  if (e.target.closest('[data-akun]')) dialogSandi();
});
function dialog(judul, isi, saatKirim, labelKirim) {
  var d = document.createElement('dialog');
  d.innerHTML = '<form class="dl form"><h2>' + esc(judul) + '</h2>' + isi + '<div class="baris kanan"><button type="button" class="btn" data-tutup>' + (saatKirim ? 'Batal' : 'Tutup') + '</button>' + (saatKirim ? '<button class="btn p">' + esc(labelKirim || 'Simpan') + '</button>' : '') + '</div></form>';
  document.body.appendChild(d); d.showModal();
  d.addEventListener('close', function () { d.remove(); });
  d.querySelector('[data-tutup]').onclick = function () { d.close(); };
  d.querySelector('form').onsubmit = function (e) { e.preventDefault(); if (saatKirim) sibuk(e.submitter, saatKirim(isian(this), this)).then(function () { d.close(); }, function () { }); };
  return d;
}
function isian(f) { var o = {}; new FormData(f).forEach(function (v, k) { o[k] = v; }); return o; }
/* tombol nonaktif selama menunggu; galat ditampilkan */
function sibuk(tombol, pr) {
  if (tombol) tombol.disabled = true;
  return Promise.resolve(pr).then(function (x) { if (tombol) tombol.disabled = false; return x; }, function (e) { if (tombol) tombol.disabled = false; toast(e.message, 'e'); throw e; });
}
function dialogSandi() {
  dialog('Akun: ' + Sesi.me.nama, '<p class="mut">Ganti kata sandi (minimal 8 karakter).</p><label class="f">Sandi lama<input type="password" name="lama" required autocomplete="current-password"></label><label class="f">Sandi baru<input type="password" name="baru" minlength="8" required autocomplete="new-password"></label><button type="button" class="btn r" data-keluar onclick="this.closest(\'dialog\').close();Sesi.keluar(\'Anda sudah keluar.\')">Keluar dari aplikasi</button>', function (v) {
    return API.panggil('akun.sandi', v).then(function (r) { Sesi.terapkan(r.token, Sesi.boot); toast('Kata sandi diganti.'); });
  });
}

/* ---------- router: cache → tampil seketika; skeleton hanya bila > 90 ms */
var Router = {
  seq: 0, nama: '', q: {}, kunci: [], state: {},
  urai: function () {
    var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), q = {};
    (i < 0 ? '' : h.slice(i + 1)).split('&').forEach(function (x) { if (x) { var p = x.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); } });
    return { nama: i < 0 ? h : h.slice(0, i), q: q };
  },
  jalan: function (diam) {
    var r = Router.urai(), nama = r.nama, H = Halaman[nama];
    if (!H || (!H.publik && !Sesi.me)) { nama = Sesi.me ? Sesi.awal() : 'publik'; H = Halaman[nama]; r.q = {}; }
    if (!H.publik && H.peran && H.peran.indexOf(Sesi.me.role) < 0) { nama = Sesi.awal(); H = Halaman[nama]; r.q = {}; }
    if (nama === 'publik' && Sesi.me) { nama = Sesi.awal(); H = Halaman[nama]; }
    var seq = ++Router.seq, sama = Router.nama === nama && JSON.stringify(Router.q) === JSON.stringify(r.q);
    Router.nama = nama; Router.q = r.q;
    var el;
    if (H.publik) el = document.getElementById('app'); else { Shell.pasang(); Shell.perbarui(); el = document.getElementById('isi'); }
    var muat = H.muat ? H.muat(r.q) : [];
    Router.kunci = muat.map(function (x) { return Data.kunci(x[0], x[1]); });
    var t = diam ? 0 : setTimeout(function () { if (seq !== Router.seq) return; if (el.dataset.hal === nama) el.classList.add('muat-ulang'); else el.innerHTML = '<div style="padding:' + (H.publik ? '16px' : '0') + '"><div class="sk"></div><div class="sk" style="height:260px"></div></div>'; }, 90);
    Promise.all(muat.map(function (x) { return Data.ambil(x[0], x[1]); })).then(function (d) {
      clearTimeout(t); if (seq !== Router.seq) return;
      var y = window.scrollY;
      el.classList.remove('muat-ulang'); el.dataset.hal = nama; delete el.dataset.kotor;
      el.innerHTML = H.gambar(d, r.q);
      if (H.pasang) H.pasang(el, d, r.q);
      window.scrollTo(0, sama ? y : 0);
    }).catch(function (e) {
      clearTimeout(t); if (seq !== Router.seq || e.code === 'AUTH_REQUIRED') return;
      el.classList.remove('muat-ulang');
      el.innerHTML = '<div class="card">' + kosong('Data tidak bisa dimuat', e.message, '<button class="btn p" onclick="Router.jalan()">Coba lagi</button>') + '</div>';
    });
  },
  segarkan: function (k) {                                    // data baru dari latar: gambar ulang tanpa merusak isian pengguna
    var el = document.getElementById('isi') || document.getElementById('app');
    if (this.kunci.indexOf(k) < 0 || el.dataset.kotor || document.querySelector('dialog[open]') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) return;
    this.jalan(true);
  }
};
document.addEventListener('input', function (e) { var el = e.target.closest('[data-hal]'); if (el && e.target.closest('form[data-isian]')) el.dataset.kotor = 1; });
/* prefetch berdasarkan niat: kursor/jari mendekati menu */
['pointerover','touchstart','focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.me) return;
    var h = a.getAttribute('href').slice(2).split('?'), H = Halaman[h[0]];
    if (H && H.muat && !h[1] && (!H.peran || H.peran.indexOf(Sesi.me.role) >= 0)) Data.prefetch(H.muat({}));
  }, { passive: true });
});
function idleMuat() {
  if (!Sesi.me) return;
  setTimeout(function () { var d = []; (Sesi.staf() ? ['dashboard','tiket','aset'] : ['saya','buat']).forEach(function (n) { d = d.concat(Halaman[n].muat({})); }); Data.prefetch(d); }, 700);
}
window.addEventListener('DOMContentLoaded', function () {
  Sesi.muat();
  window.addEventListener('hashchange', function () { Router.jalan(); });
  Router.jalan(); Sesi.segarkanBoot(); idleMuat();
  setInterval(function () { Sesi.segarkanBoot(); if (Sesi.staf() && !document.hidden && ['dashboard','tiket','kanban'].indexOf(Router.nama) >= 0) Router.jalan(true); }, 60000);
  if (!DEMO) fetch(CFG.GAS_API_URL + '?w=buka', { mode: 'no-cors' }).catch(function () { });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
});
