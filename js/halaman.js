/* Halaman publik, rating, dashboard, tiket, kanban, eksekusi. */
var STAF = ['Teknisi','Admin'];
function tombolKirim(form, fn) { form.onsubmit = function (e) { e.preventDefault(); sibuk(e.submitter, fn(isian(form))).catch(function () { }); }; }
function kompres(file, maks) {
  return new Promise(function (ok, gagal) {
    if (!/^image\//.test(file.type)) return gagal(new Error('Berkas harus berupa gambar.'));
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = function () { gagal(new Error('Gambar tidak bisa dibaca.')); };
    img.src = url;
  });
}
function donat(bagian, total, label) {
  var mulai = 25, arc = bagian.map(function (b) {
    var p = total ? b[1] / total * 100 : 0, s = '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="' + b[2] + '" stroke-width="6" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + mulai + '"/>';
    mulai -= p; return s;
  }).join('');
  return '<div class="donat"><svg viewBox="0 0 42 42" role="img" aria-label="Distribusi status"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="#EEF1FB" stroke-width="6"/>' + arc +
    '<text x="21" y="22" text-anchor="middle" font-size="8" font-weight="700" fill="#1E2330">' + total + '</text><text x="21" y="27" text-anchor="middle" font-size="3" fill="#6B748A">' + label + '</text></svg><div class="legenda">' +
    bagian.map(function (b) { return '<div><i style="background:' + b[2] + '"></i>' + b[0] + '<b>' + b[1] + '</b></div>'; }).join('') + '</div></div>';
}
function statKartu(ikon, warna, label, nilai, ket, ke) { return '<' + (ke ? 'a href="' + ke + '" style="color:inherit"' : 'div') + ' class="card c3 stat"><div class="bul ' + warna + '">' + ik(ikon) + '</div><div><span class="mut">' + label + '</span><b>' + nilai + '</b>' + (ket ? '<span class="mut kecil">' + ket + '</span>' : '') + '</div></' + (ke ? 'a' : 'div') + '>'; }

/* ---------- publik & login */
Halaman.publik = {
  publik: true,
  muat: function (q) { return [['publik.data', { batas: +q.n || 4 }]]; },
  gambar: function (d, q) {
    var x = d[0], s = x.set, buka = s.statusOps === 'OPEN';
    var bg = /^(https:|data:image)/.test(s.headerGambar) ? ' style="background-image:linear-gradient(135deg,rgba(30,45,110,.82),rgba(80,60,170,.55)),url(\'' + esc(s.headerGambar) + '\')"' : '';
    return '<div class="pub"><div class="pubtop"><span class="baris"><img src="ikon.svg" width="36" height="36" alt="">' + esc(s.namaAplikasi) + '</span>' + pil(s.statusOps) + '</div>' +
      (DEMO ? '<p class="demo" style="margin-bottom:16px"><b>Mode demo</b> — data contoh, hanya di browser ini. Sandi semua akun: <b>demo12345</b> · admin · budi (teknisi) · rina (client)</p>' : '') +
      '<div class="pubgrid"><div style="min-width:0"><section class="hero"' + bg + '><div class="baris"><span class="pil ' + s.statusOps + '">● ' + (buka ? 'OPEN' : 'CLOSE') + '</span><span class="kecil"><b>STATUS PELAYANAN</b> · Jam operasional: ' + esc(s.jamBuka) + ' – ' + esc(s.jamTutup) + ' ' + esc(s.zona) + '</span></div><h1>' + esc(s.headerJudul) + '</h1><p>' + esc(s.headerTeks) + '</p></section>' +
      '<section class="card" style="margin-bottom:20px"><div class="jd"><h2>Live Queue Tiket Terbaru</h2><span class="kecil" style="color:var(--pd);font-weight:700">● Live</span></div>' +
      (x.antrean.length ? x.antrean.map(function (t) { return '<div class="item"><div class="ikonkotak">' + ik('tiket') + '</div><div class="tumbuh"><b class="potong" style="display:block">' + esc(t.no) + ' · ' + esc(t.judul) + '</b><span class="mut kecil">' + esc(t.departemen) + ' · ' + tgl(t.waktu, 1) + '</span></div>' + pil(t.status) + '</div>'; }).join('') : kosong('Belum ada tiket', 'Antrean masih kosong.')) +
      (x.total > x.antrean.length && x.antrean.length < 50 ? '<div style="text-align:center;margin-top:12px"><a class="btn sm" href="#/publik?n=' + (x.antrean.length + 10) + '">Lihat Selengkapnya</a></div>' : '') + '</section>' +
      '<section class="card"><div class="jd"><h2>Ulasan &amp; Rating Klien</h2><span class="pil">★ ' + (x.rating.rata ? x.rating.rata.toFixed(1) : '–') + ' (' + x.rating.jumlah + ')</span></div>' +
      (x.ulasan.length ? x.ulasan.map(function (u) { return '<div class="item"><span class="av">' + inisial(u.nama) + '</span><div class="tumbuh"><div class="baris"><b>' + esc(u.nama) + '</b><span class="mut kecil">' + esc(u.departemen) + '</span>' + bintang(u.rating) + '</div><p>' + esc(u.komentar) + '</p></div></div>'; }).join('') : kosong('Belum ada ulasan')) + '</section></div>' +
      '<form class="card form" id="fmasuk" data-isian><h2>Masuk ke Portal IT</h2><p class="mut">Gunakan akun perusahaan Anda untuk membuat atau memantau tiket.</p><label class="f">Username atau email<input name="username" required autocomplete="username"></label><label class="f">Kata sandi<input type="password" name="password" required autocomplete="current-password"></label><button class="btn p">Masuk Sekarang</button><p class="mut kecil">Lupa sandi? Hubungi Administrator IT untuk disetel ulang.</p></form></div></div>';
  },
  pasang: function (el) {
    tombolKirim(el.querySelector('#fmasuk'), function (v) {
      Data.bersih();
      var awal = [['auth.boot', {}], ['dash.data', {}], ['tiket.saya', {}]];      // server menolak yang bukan haknya
      return API.panggil('auth.login', v, { lengkap: true, sesudah: awal }).then(function (res) {
        API.token = res.data.token;
        var b = res.sesudah && res.sesudah[0];
        (res.sesudah || []).forEach(function (r, i) { if (i && r && r.ok) Data.c[Data.kunci(awal[i][0], awal[i][1])] = { d: r.data, t: Date.now(), h: hash(r.data) }; });
        return (b && b.ok ? Promise.resolve(b.data) : API.panggil('auth.boot', {})).then(function (boot) {
          Sesi.terapkan(res.data.token, boot); location.hash = '#/' + Sesi.awal(); idleMuat();
        });
      });
    });
    el.addEventListener('focusin', function () { if (!DEMO && !Halaman.publik.hangat) { Halaman.publik.hangat = 1; fetch(CFG.GAS_API_URL + '?w=login', { mode: 'no-cors' }).catch(function () { }); } }, { once: true });
  }
};
Halaman.rating = {
  publik: true,
  muat: function (q) { return [['rating.data', { no: q.no, sig: q.sig }]]; },
  gambar: function (d) {
    var t = d[0];
    var isi = t.rating ? '<div class="bul g" style="margin:0 auto">' + ik('cek') + '</div><h2>Terima kasih atas penilaian Anda!</h2><div style="font-size:28px">' + bintang(t.rating) + '</div><p class="mut">' + esc(t.komentar) + '</p>'
      : t.status !== 'Done' ? '<h2>Tiket belum selesai</h2><p class="mut">Penilaian bisa diberikan setelah pekerjaan selesai.</p>'
        : '<div class="bul g" style="margin:0 auto">' + ik('cek') + '</div><h2>Pekerjaan Anda sudah selesai</h2><p class="mut">Halo ' + esc(t.nama) + ', bagaimana pelayanan kami untuk “' + esc(t.kategori) + '”?</p><fieldset class="pilih-bintang" style="border:0;padding:0;margin:0">' +
          [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" name="rating" id="b' + n + '" value="' + n + '" required><label for="b' + n + '" title="' + n + ' bintang">★</label>'; }).join('') +
          '</fieldset><textarea name="komentar" maxlength="500" placeholder="Komentar atau saran (opsional)" aria-label="Komentar"></textarea><button class="btn p">Kirim Ulasan</button>';
    return '<div class="tengah"><form class="card form" id="frating" data-isian><span class="pil Dipinjam" style="justify-self:center">' + esc(t.no) + '</span>' + isi + '<a href="#/">Kembali ke beranda</a></form></div>';
  },
  pasang: function (el, d, q) {
    tombolKirim(el.querySelector('#frating'), function (v) {
      v.no = q.no; v.sig = q.sig;
      return Data.tulis('rating.kirim', v, [['rating.data', { no: q.no, sig: q.sig }]]).then(function () { Router.jalan(); });
    });
  }
};

/* ---------- dashboard teknisi */
var IKON_STATUS = { Open: ['awas','r'], Progress: ['putar','w'], Done: ['cek','g'] };
function kartuKanban(t) { return '<a class="tk" href="#/eksekusi?no=' + esc(t.id) + '"><div class="baris" style="justify-content:space-between">' + pil('Teknisi', t.kategori || t.tipe) + pil(t.prioritas) + '</div><b>' + esc(t.keterangan) + '</b><div class="baris kecil mut" style="justify-content:space-between"><span>' + esc(t.id) + '<br>' + tgl(t.tCreate) + ' · ' + esc(t.departemen) + '</span><span class="av" title="' + esc(t.teknisiNama || 'Belum ditugaskan') + '">' + (t.teknisiNama ? inisial(t.teknisiNama) : '–') + '</span></div></a>'; }
function papan(aktif, selesai) {
  var kol = [['To Do', '', aktif.filter(function (t) { return t.status === 'Open'; })], ['In Progress', 'pr', aktif.filter(function (t) { return t.status === 'Progress'; })],
    ['Menunggu Ulasan', 'rv', selesai.filter(function (t) { return !t.rating; })], ['Done', 'dn', selesai.filter(function (t) { return t.rating; })]];
  return '<div class="kanban">' + kol.map(function (k) { return '<div class="lajur ' + k[1] + '"><div class="baris" style="justify-content:space-between"><b>' + k[0] + '</b><span class="pil">' + k[2].length + '</span></div>' + k[2].slice(0, 20).map(kartuKanban).join('') + (k[0] === 'To Do' ? '<a class="btn sm o" href="#/buat">+ Tambah Tiket</a>' : '') + '</div>'; }).join('') + '</div>';
}
Halaman.dashboard = {
  peran: STAF,
  muat: function () { return [['dash.data', {}]]; },
  gambar: function (d) {
    var x = d[0], n = x.n, maks = Math.max.apply(null, x.aktivitas.map(function (a) { return a.done + a.progress + a.dibuat; }).concat([1]));
    var jam = new Date().getHours(), salam = jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 19 ? 'sore' : 'malam';
    var hr = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
    return '<div class="kepala"><div><h1>Selamat ' + salam + ', ' + esc(Sesi.me.nama.split(' ')[0]) + '!</h1><p class="mut">Ringkasan tiket dan aset operasional hari ini.</p></div><a class="btn p" href="#/buat">' + ik('tambah') + 'Buat Tiket</a></div>' +
      '<div class="grid">' + statKartu('tiket', '', 'Tiket Hari Ini', n.hariIni, '', '#/tiket') + statKartu('jam', 'w', 'Open', n.Open, '', '#/tiket?f=Open') + statKartu('putar', '', 'In Progress', n.Progress, '', '#/tiket?f=Progress') + statKartu('cek', 'g', 'Done', n.Done, '', '#/tiket?f=Done') +
      '<section class="card c4"><div class="jd"><h3>Progress Tiket</h3><a href="#/tiket">Lihat Semua →</a></div>' + (x.hariIni.length ? x.hariIni.slice(0, 5).map(function (t) {
        var p = { Open: 0, Progress: 50, Done: 100 }[t.status];
        return '<a class="item" href="#/eksekusi?no=' + esc(t.id) + '"><div class="bul ' + IKON_STATUS[t.status][1] + '" style="width:40px;height:40px">' + ik(IKON_STATUS[t.status][0]) + '</div><div class="tumbuh"><div class="baris" style="justify-content:space-between;flex-wrap:nowrap"><span class="potong"><span class="mono kecil mut">' + esc(t.id) + '</span><br>' + esc(t.kategori || t.tipe) + '</span><span class="kecil">' + p + '%</span></div><div class="bar"><i style="width:' + p + '%;background:' + (p === 100 ? 'var(--ok)' : 'var(--p)') + '"></i></div></div></a>';
      }).join('') : kosong('Tidak ada tiket aktif')) + '</section>' +
      '<section class="card c4"><div class="jd"><h3>Ringkasan Status</h3></div>' + donat([['Done', n.Done, '#22C55E'], ['Progress', n.Progress, '#F59E0B'], ['Open', n.Open, '#EF4444']], x.total, 'Total Tiket') + '</section>' +
      '<section class="card c4"><div class="jd"><h3>Jadwal Hari Ini</h3></div><div class="sumbu" style="margin-bottom:12px">' + x.aktivitas.map(function (a, i) { var t = new Date(a.tgl + 'T00:00:00Z'); return '<span>' + hr[t.getUTCDay()] + '<br><b style="' + (i === 6 ? 'background:var(--p);color:#fff;border-radius:99px;padding:3px 7px' : 'color:var(--ink)') + '">' + t.getUTCDate() + '</b></span>'; }).join('') + '</div>' +
      (x.hariIni.slice(0, 4).map(function (t) { return '<a class="item" href="#/eksekusi?no=' + esc(t.id) + '"><span class="dot" style="background:' + { Open: 'var(--d)', Progress: 'var(--w)', Done: 'var(--ok)' }[t.status] + '"></span><div class="tumbuh"><b class="potong" style="display:block">' + esc(t.keterangan) + '</b><span class="mut kecil">' + tgl(t.tCreate, 1) + ' · ' + esc(t.lokasi) + '</span></div></a>'; }).join('') || kosong('Jadwal kosong')) + '</section>' +
      '<section class="card c4"><div class="jd"><h3>Teknisi Online</h3></div>' + x.teknisi.map(function (u) { return '<div class="item"><span class="av">' + inisial(u.nama) + '</span><div class="tumbuh"><b>' + esc(u.nama) + '</b><div class="mut kecil">' + esc(u.jabatan) + '</div></div>' + pil({ Online: 'Aktif', 'Sedang Tugas': 'Progress', Away: '' }[u.status], '● ' + u.status) + '</div>'; }).join('') + '</section>' +
      '<section class="card c8"><div class="jd"><h3>Aktivitas Tiket 7 Hari</h3></div><div class="grafik">' + x.aktivitas.map(function (a) { var h = function (v, w) { return '<i style="height:' + (v / maks * 170) + 'px;background:' + w + '"></i>'; }; return '<div class="kol" title="' + tgl(a.tgl) + ': dibuat ' + a.dibuat + ', progress ' + a.progress + ', selesai ' + a.done + '"><div class="tumpuk">' + h(a.dibuat, '#DCE1FF') + h(a.progress, '#3B6BF5') + h(a.done, '#1350DB') + '</div></div>'; }).join('') + '</div><div class="sumbu">' + x.aktivitas.map(function (a) { return '<span>' + hr[new Date(a.tgl + 'T00:00:00Z').getUTCDay()] + '</span>'; }).join('') + '</div><div class="baris kecil" style="justify-content:center;margin-top:10px"><span><span class="dot" style="background:#1350DB"></span>Done</span><span><span class="dot" style="background:#3B6BF5"></span>Progress</span><span><span class="dot" style="background:#DCE1FF"></span>Created</span></div></section>' +
      '<section class="card c12"><div class="jd"><h3>Kanban Board</h3><a href="#/kanban">Lihat Board Penuh →</a></div>' + papan(x.hariIni, x.selesai) + '</section></div>';
  }
};
Halaman.kanban = {
  peran: STAF,
  muat: function () { return [['dash.data', {}]]; },
  gambar: function (d) { return '<div class="kepala"><div><h1>Kanban Board</h1><p class="mut">Klik kartu untuk mengeksekusi. “Menunggu Ulasan” = selesai tetapi belum dinilai client.</p></div></div>' + papan(d[0].hariIni, d[0].selesai); }
};

/* ---------- daftar tiket */
function cocok(t, q) { return !q || (t.id + ' ' + t.namaClient + ' ' + t.departemen + ' ' + t.keterangan + ' ' + t.kategori + ' ' + t.lokasi).toLowerCase().indexOf(q.toLowerCase()) >= 0; }
function tabelTiket(rows, staf) {
  if (!rows.length) return kosong('Tidak ada tiket', 'Coba ubah filter.', staf ? '' : '<a class="btn p" href="#/buat">Buat Tiket Baru</a>');
  return '<div class="tbl"><table class="susun"><thead><tr><th>No. Tiket</th>' + (staf ? '<th>Client</th>' : '') + '<th>Masalah</th><th>Tanggal</th><th>Prioritas</th><th>Status</th></tr></thead><tbody>' +
    rows.map(function (t) { return '<tr data-buka="' + esc(t.id) + '"><td><a class="mono" href="#/eksekusi?no=' + esc(t.id) + '"><b>' + esc(t.id) + '</b></a></td>' + (staf ? '<td class="lebar">' + esc(t.namaClient) + '<div class="mut kecil">' + esc(t.departemen) + '</div></td>' : '') + '<td class="lebar">' + esc(t.kategori || t.tipe) + ' — ' + esc(t.keterangan) + '</td><td class="mut kecil">' + tgl(t.tCreate, 1) + '</td><td>' + pil(t.prioritas) + '</td><td>' + pil(t.status) + (!staf && t.sig ? '<div><a class="btn sm p" href="#/rating?no=' + esc(t.id) + '&sig=' + esc(t.sig) + '">Beri Penilaian</a></div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
}
function onBaris(e) { var tr = e.target.closest('tr[data-buka]'); if (tr && !e.target.closest('a,button')) location.hash = '#/eksekusi?no=' + tr.dataset.buka; }
Halaman.tiket = {
  peran: STAF,
  muat: function () { return [['tiket.list', {}]]; },
  gambar: function (d, q) {
    var f = q.f || (q.q ? 'Semua' : 'Hari Ini'), now = new Date(), hari = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
    var rows = d[0].filter(function (t) { return (f === 'Semua' || (f === 'Hari Ini' ? t.tCreate.slice(0, 10) === hari : t.status === f)) && cocok(t, q.q); });
    return '<div class="kepala"><div><h1>Tiket</h1><p class="mut">' + rows.length + ' tiket' + (q.q ? ' untuk “' + esc(q.q) + '”' : '') + '</p></div><a class="btn p" href="#/buat">' + ik('tambah') + 'Buat Tiket</a></div><div class="chips" style="margin-bottom:16px">' +
      ['Hari Ini','Open','Progress','Done','Semua'].map(function (x) { return '<a class="chip ' + (x === f ? 'on' : '') + '" href="#/tiket?f=' + encodeURIComponent(x) + '">' + x + '</a>'; }).join('') + '</div><div class="card">' + tabelTiket(rows, true) + '</div>';
  },
  pasang: function (el) { el.onclick = onBaris; }
};
Halaman.saya = {
  peran: ['Client'],
  muat: function () { return [['tiket.saya', {}]]; },
  gambar: function (d, q) {
    var all = d[0], n = function (s) { return all.filter(function (t) { return t.status === s; }).length; };
    return '<div class="kepala"><div><h1>Tiket Saya</h1><p class="mut">Pantau status laporan kendala IT dan ajukan permintaan baru.</p></div><a class="btn p" href="#/buat">' + ik('tambah') + 'Buat Tiket Baru</a></div><div class="grid">' +
      statKartu('putar', '', 'Tiket Aktif', n('Open') + n('Progress')) + statKartu('cek', 'g', 'Tiket Selesai', n('Done')) + statKartu('jam', 'w', 'Menunggu Respons', n('Open')) + statKartu('tiket', 'u', 'Total Tiket', all.length) + '</div><div class="card">' + tabelTiket(all.filter(function (t) { return cocok(t, q.q); }), false) + '</div>';
  },
  pasang: function (el) { el.onclick = onBaris; }
};

/* ---------- buat tiket */
Halaman.buat = {
  muat: function () { return [['ref.data', {}]]; },
  gambar: function (d) {
    var me = Sesi.me, staf = Sesi.staf(), buka = Sesi.boot.set.statusOps === 'OPEN';
    var ro = function (l, v) { return '<label class="f">' + l + '<input readonly value="' + esc(v) + '"></label>'; };
    return '<div style="max-width:720px;margin:0 auto"><form class="card form" id="fbuat" data-isian><div><h2>Buat Request Baru</h2><p class="mut">Lengkapi detail kendala atau konsultasi IT.</p></div>' +
      (buka ? '' : '<p class="demo">Layanan sedang <b>CLOSE</b>. Tiket tetap tercatat dan akan ditangani pada jam operasional.</p>') +
      (staf ? '<label class="f">Atas nama<select name="clientId"><option value="">Saya sendiri (tanpa notifikasi WA)</option>' + d[0].client.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.nama) + ' — ' + esc(c.departemen) + '</option>'; }).join('') + '</select><span class="mut kecil">Tiket buatan teknisi tidak mengirim WhatsApp (dapat diubah Admin).</span></label>'
        : '<div class="tiga">' + ro('Nama', me.nama) + ro('Jabatan', me.jabatan) + ro('Departemen', me.departemen) + '</div>') +
      '<div class="f"><b class="kecil">Tipe Request</b><div class="seg"><label><input type="radio" name="tipe" value="Kerusakan" checked><span>' + ik('awas') + 'Kerusakan</span></label><label><input type="radio" name="tipe" value="Konsultasi"><span>' + ik('chat') + 'Konsultasi</span></label></div></div>' +
      '<label class="f">Lokasi<input name="lokasi" maxlength="120" required placeholder="Contoh: Gedung A, Lantai 3, Meja 12"></label><label class="f">Keterangan Masalah<textarea name="keterangan" maxlength="500" required placeholder="Jelaskan kronologi atau detail kendala…"></textarea></label>' +
      '<div class="baris kanan"><a class="btn" href="#/' + Sesi.awal() + '">Batal</a><button class="btn p">Kirim Tiket</button></div></form></div>';
  },
  pasang: function (el) {
    tombolKirim(el.querySelector('#fbuat'), function (v) {
      var tujuan = Sesi.awal();
      return Data.tulis('tiket.buat', v, Halaman[tujuan].muat({})).then(function (r) { toast('Tiket ' + r.no + ' terkirim.'); location.hash = '#/' + tujuan; Sesi.segarkanBoot(); });
    });
  }
};

/* ---------- detail & eksekusi */
function garisWaktu(t) {
  return '<div class="garis">' + [['Waktu Diterima', t.tCreate, 'Belum diterima'], ['Waktu Mulai Progress', t.tProgress, 'Menunggu teknisi'], ['Waktu Done', t.tDone, 'Menunggu penyelesaian']].map(function (x) { return '<div><span class="t ' + (x[1] ? 'y' : '') + '">' + (x[1] ? '✓' : '') + '</span><div><b>' + x[0] + '</b><div class="mut kecil">' + (x[1] ? tgl(x[1], 1) + ' ' + esc(Sesi.boot.set.zona) : x[2]) + '</div></div></div>'; }).join('') + '</div>';
}
Halaman.eksekusi = {
  muat: function (q) { return Sesi.staf() ? [['tiket.detail', { no: q.no }], ['ref.data', {}]] : [['tiket.detail', { no: q.no }]]; },
  gambar: function (d) {
    var t = d[0], ref = d[1], staf = Sesi.staf();
    var info = function (l, v) { return '<div><div class="mut kecil">' + l + '</div><b>' + esc(v) + '</b></div>'; };
    var kepala = '<div class="kepala"><div class="baris"><a class="btn sm" href="#/' + (staf ? 'tiket' : 'saya') + '" aria-label="Kembali">' + ik('balik') + '</a><h1>' + esc(t.id) + '</h1>' + pil(t.status) + '</div>' +
      (staf ? '<div class="baris">' + (t.status === 'Open' ? '<button class="btn o" data-aksi="progress">' + ik('putar') + 'Eksekusi (Mulai Progress)</button>' : '') + (t.status === 'Progress' ? '<button class="btn g" data-aksi="selesai">' + ik('cek') + 'Selesai</button>' : '') + '</div>' : (t.sig ? '<a class="btn p" href="#/rating?no=' + esc(t.id) + '&sig=' + esc(t.sig) + '">Beri Penilaian</a>' : '')) + '</div>';
    var kartuInfo = '<section class="card" style="margin-bottom:20px;background:#F3F4FF"><div class="jd"><h3>Informasi Tiket</h3>' + pil('Teknisi', t.tipe) + '</div><div class="dua">' + info('Nama Client', t.namaClient) + info('Departemen', t.departemen) + info('Lokasi', t.lokasi) + info('Jam Dibuat', tgl(t.tCreate, 1)) + '</div><div class="mut kecil" style="margin-top:12px">Keterangan Masalah</div><p>' + esc(t.keterangan) + '</p></section>';
    var foto = t.foto.length ? '<div class="foto">' + t.foto.map(function (u, i) { return '<figure><a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="Bukti ' + (i + 1) + '" loading="lazy" referrerpolicy="no-referrer"></a>' + (staf ? '<button type="button" data-hapus-foto="' + esc(u) + '" aria-label="Hapus foto">×</button>' : '') + '</figure>'; }).join('') + '</div>' : '';
    var utama;
    if (staf) {
      var op = function (v, sel, l) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(l || v) + '</option>'; };
      var kat = ref.kategori.map(function (k) { return k.nama; }); if (t.kategori && kat.indexOf(t.kategori) < 0) kat.push(t.kategori);
      var seg = function (n, arr, sel) { return '<div class="seg">' + arr.map(function (v) { return '<label><input type="radio" name="' + n + '" value="' + v + '"' + (v === sel ? ' checked' : '') + '><span>' + v + '</span></label>'; }).join('') + '</div>'; };
      utama = '<form class="card form" id="feks" data-isian><h3>Form Eksekusi Penanganan</h3><div class="dua"><label class="f">Kategori Masalah<select name="kategori">' + op('', t.kategori, '— pilih —') + kat.map(function (k) { return op(k, t.kategori); }).join('') + '</select></label><label class="f">Lokasi Pengerjaan<input name="lokasiKerja" maxlength="120" value="' + esc(t.lokasiKerja || t.lokasi) + '"></label></div>' +
        '<div class="f"><b class="kecil">Metode Pengerjaan</b>' + seg('metode', ['Remote','Call','On Site'], t.metode) + '</div><div class="f"><b class="kecil">Prioritas</b>' + seg('prioritas', ['Low','Medium','High'], t.prioritas) + '</div>' +
        '<div class="f"><b class="kecil">Jenis Penanganan</b>' + seg('jenis', ['Aset','Non-Aset'], t.jenis) + '</div><label class="f" id="boxAset"' + (t.jenis === 'Aset' ? '' : ' hidden') + '>Aset terkait<input name="asetCari" list="daftarAset" placeholder="Ketik nama, serial, atau pengguna…" value="' + esc(t.aset ? t.aset.id + ' - ' + t.aset.nama + ' (SN: ' + t.aset.serial + ')' : '') + '"><datalist id="daftarAset">' + ref.aset.map(function (a) { return '<option value="' + esc(a.id + ' - ' + a.nama + ' (SN: ' + a.serial + ')') + '">' + esc(a.pengguna) + '</option>'; }).join('') + '</datalist></label>' +
        '<label class="f">Keterangan Penanganan<textarea name="penanganan" maxlength="1500" placeholder="Tindakan yang dilakukan…">' + esc(t.penanganan) + '</textarea></label><div class="f"><b class="kecil">Upload Bukti Pekerjaan (maks. 6 foto)</b><label class="drop" id="drop">' + ik('unggah') + '<div>Seret foto ke sini atau klik untuk unggah, bisa lebih dari 1</div><input type="file" id="pilihFoto" accept="image/*" multiple hidden></label>' + foto + '</div><div class="baris kanan"><button class="btn o">Simpan Catatan</button></div></form>';
    } else {
      utama = '<section class="card form"><h3>Penanganan</h3><div class="dua">' + info('Teknisi', t.teknisiNama || 'Menunggu teknisi') + info('Kategori', t.kategori || '—') + info('Metode', t.metode || '—') + '</div><div><div class="mut kecil">Catatan teknisi</div><p>' + esc(t.penanganan || '—') + '</p></div>' + foto + (+t.rating ? '<div>' + bintang(t.rating) + '<p>' + esc(t.komentar) + '</p></div>' : '') + '</section>';
    }
    var wa = String(t.noHp).replace(/\D/g, '').replace(/^0/, '62');
    return kepala + '<div class="grid"><div class="c8">' + kartuInfo + utama + '</div><div class="c4"><section class="card" style="margin-bottom:20px"><div class="jd"><h3>Timestamp</h3></div>' + garisWaktu(t) + '</section>' +
      (staf ? '<section class="card"><div class="jd"><h3>Info Client</h3></div><div class="item"><span class="av">' + inisial(t.namaClient) + '</span><div><b>' + esc(t.namaClient) + '</b><div class="mut kecil">' + esc(t.jabatan) + ' · ' + esc(t.departemen) + '</div></div></div>' + (wa ? '<a class="btn" style="width:100%;color:#15803D" href="https://wa.me/' + wa + '" target="_blank" rel="noopener">' + ik('chat') + 'Hubungi via WA</a>' : '') + (+t.rating ? '<div style="margin-top:12px">' + bintang(t.rating) + '<p>' + esc(t.komentar) + '</p></div>' : '') + '</section>' : '') + '</div></div>';
  },
  pasang: function (el, d, q) {
    var form = el.querySelector('#feks'); if (!form) return;
    var baca = [['tiket.detail', { no: q.no }], ['ref.data', {}]];
    var nilai = function () {
      var v = isian(form); v.no = q.no; v.asetId = String(v.asetCari || '').split(' - ')[0].trim(); delete v.asetCari;
      if (v.jenis !== 'Aset') v.asetId = ''; if (!v.metode) v.metode = '';
      v.situs = location.origin + location.pathname;          // cadangan alamat tautan rating
      return v;
    };
    var kirim = function (aksi, tombol, pesan) {
      return sibuk(tombol, Data.tulis(aksi, nilai(), baca)).then(function () { toast(pesan); Router.jalan(); Sesi.segarkanBoot(); }, function () { });
    };
    form.onsubmit = function (e) { e.preventDefault(); kirim('tiket.simpan', e.submitter, 'Catatan disimpan.'); };
    el.querySelectorAll('[data-aksi]').forEach(function (b) { b.onclick = function () { kirim('tiket.' + b.dataset.aksi, b, b.dataset.aksi === 'progress' ? 'Tiket mulai dikerjakan.' : 'Tiket selesai.'); }; });
    form.addEventListener('change', function (e) { if (e.target.name === 'jenis') el.querySelector('#boxAset').hidden = e.target.value !== 'Aset'; });
    var drop = el.querySelector('#drop'), pilih = el.querySelector('#pilihFoto'), kotak = el.querySelector('.foto');
    if (!kotak) { kotak = document.createElement('div'); kotak.className = 'foto'; drop.after(kotak); }
    var lupakan = function () { Data.gen++; Data.c = {}; Data.jalan = {}; Data.simpan(); };
    /* foto ditambahkan langsung ke layar: isian formulir yang belum disimpan tidak tersentuh */
    var unggah = function (files) {
      files = [].slice.call(files); if (!files.length) return;
      var teks = drop.querySelector('div'), asal = teks.textContent; pilih.disabled = true;
      files.reduce(function (p, f, i) {
        return p.then(function () {
          teks.textContent = 'Mengunggah ' + (i + 1) + ' dari ' + files.length + '…';
          return kompres(f, 1280).then(function (data) { return API.panggil('foto.tambah', { no: q.no, data: data }); }).then(function (r) {
            lupakan();
            var fig = document.createElement('figure');
            fig.innerHTML = '<a href="' + esc(r.url) + '" target="_blank" rel="noopener"><img src="' + esc(r.url) + '" alt="Bukti pekerjaan" referrerpolicy="no-referrer"></a><button type="button" data-hapus-foto="' + esc(r.url) + '" aria-label="Hapus foto">×</button>';
            kotak.appendChild(fig);
          });
        });
      }, Promise.resolve()).catch(function (e) { toast(e.message, 'e'); }).then(function () { teks.textContent = asal; pilih.disabled = false; pilih.value = ''; });
    };
    pilih.onchange = function () { unggah(pilih.files); };
    drop.ondragover = function (e) { e.preventDefault(); };
    drop.ondrop = function (e) { e.preventDefault(); unggah(e.dataTransfer.files); };
    kotak.onclick = function (e) {
      var b = e.target.closest('[data-hapus-foto]'); if (!b) return;
      sibuk(b, Data.tulis('foto.hapus', { no: q.no, url: b.dataset.hapusFoto }, baca)).then(function () { b.closest('figure').remove(); }, function () { });
    };
  }
};
