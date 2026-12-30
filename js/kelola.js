/* Aset & riwayat, laporan + ekspor, Page Darurat (Admin). */
Halaman.aset = {
  peran: STAF,
  muat: function () { return [['aset.list', {}]]; },
  gambar: function (d) {
    var st = Router.state.aset = Router.state.aset || { f: 'Semua', k: '', q: '', id: '' };
    var kat = d[0].map(function (a) { return a.kategori; }).filter(function (v, i, x) { return v && x.indexOf(v) === i; });
    return '<div class="kepala"><div><h1>Aset &amp; Riwayat Kerusakan</h1><p class="mut">Inventaris perangkat, status penggunaan, dan histori perbaikan.</p></div><div class="baris tanpa-cetak"><button class="btn" onclick="window.print()">Print</button><button class="btn p" data-tambah>' + ik('tambah') + 'Tambah Aset</button></div></div>' +
      '<div class="card baris tanpa-cetak" style="margin-bottom:20px"><input id="aq" style="max-width:320px" placeholder="Cari nama, serial, pengguna…" aria-label="Cari aset" value="' + esc(st.q) + '"><select id="ak" style="max-width:200px" aria-label="Kategori"><option value="">Semua Kategori</option>' + kat.map(function (k) { return '<option' + (k === st.k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select><div class="chips">' +
      ['Semua','Aktif','Dipinjam','Rusak','Diperbaiki'].map(function (x) { return '<button class="chip ' + (x === st.f ? 'on' : '') + '" data-f="' + x + '">' + x + '</button>'; }).join('') + '</div></div><div class="grid"><section class="card c8" id="atabel"></section><section class="card c4" id="adetail">' + kosong('Pilih aset', 'Klik baris untuk melihat riwayat kerusakan.') + '</section></div>';
  },
  pasang: function (el, d) {
    var st = Router.state.aset, semua = d[0];
    var tabel = function () {
      var rows = semua.filter(function (a) { return (st.f === 'Semua' || a.status === st.f) && (!st.k || a.kategori === st.k) && (a.nama + ' ' + a.serial + ' ' + a.pengguna + ' ' + a.id).toLowerCase().indexOf(st.q.toLowerCase()) >= 0; });
      el.querySelector('#atabel').innerHTML = rows.length ? '<div class="tbl"><table class="susun"><thead><tr><th>No Aset</th><th>Nama Barang</th><th>Serial/Kode</th><th>Lokasi / Pengguna</th><th>Status</th></tr></thead><tbody>' + rows.map(function (a) { return '<tr data-id="' + esc(a.id) + '" tabindex="0" style="cursor:pointer' + (a.id === st.id ? ';background:#EEF3FF' : '') + '"><td class="mono kecil">' + esc(a.id) + '</td><td class="lebar"><b>' + esc(a.nama) + '</b><div class="mut kecil">' + esc(a.kategori) + ' · ' + a.riwayat + ' riwayat</div></td><td class="mono kecil">' + esc(a.serial) + '</td><td>' + esc(a.lokasi) + '<div class="mut kecil">' + esc(a.pengguna) + '</div></td><td>' + pil(a.status) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="mut kecil" style="margin-top:12px">Menampilkan ' + rows.length + ' dari ' + semua.length + ' aset</p>' : kosong('Tidak ada aset', 'Ubah filter atau tambah aset baru.');
    };
    var detail = function () {
      var a = semua.filter(function (x) { return x.id === st.id; })[0]; if (!a) return;
      var box = el.querySelector('#adetail');
      var atas = '<div class="item"><div class="ikonkotak">' + ik('aset') + '</div><div class="tumbuh"><h3>' + esc(a.nama) + '</h3><span class="mono kecil">' + esc(a.serial) + '</span> ' + pil(a.status) + '<div class="mut kecil">' + esc(a.lokasi) + ' · ' + esc(a.pengguna) + '</div></div></div><div class="dua kecil" style="margin:12px 0"><div>Kategori<br><b>' + esc(a.kategori || '—') + '</b></div><div>Tanggal beli<br><b>' + tgl(a.tglBeli) + '</b></div><div>Garansi s.d.<br><b>' + tgl(a.garansi) + '</b></div></div><div class="baris tanpa-cetak"><button class="btn sm" data-edit>' + ik('edit') + 'Ubah</button>' + (Sesi.me.role === 'Admin' ? '<button class="btn sm r" data-hapus>Hapus</button>' : '') + '</div><h3 style="margin:16px 0 8px">Riwayat Kerusakan</h3>';
      box.innerHTML = atas + '<div class="sk" style="height:80px"></div>';
      Data.ambil('aset.riwayat', { id: a.id }).then(function (h) {
        if (st.id !== a.id) return;
        box.innerHTML = atas + (h.length ? h.map(function (r) { return '<div class="tk" style="margin-bottom:10px"><div class="baris kecil" style="justify-content:space-between"><span class="mut">' + tgl(r.tanggal) + '</span><a class="mono" href="#/eksekusi?no=' + esc(r.noTiket) + '">' + esc(r.noTiket) + '</a></div><b>' + esc(r.kerusakan) + '</b><p>' + esc(r.penanganan || 'Dalam penanganan') + '</p><span class="mut kecil">' + esc(r.teknisi) + '</span></div>'; }).join('') : '<p class="mut">Belum ada riwayat kerusakan.</p>');
      }).catch(function (e) { toast(e.message, 'e'); });
    };
    var form = function (a) {
      var f = function (n, l, t, req) { return '<label class="f">' + l + '<input name="' + n + '" type="' + (t || 'text') + '" value="' + esc(a[n]) + '"' + (req ? ' required' : '') + '></label>'; };
      dialog(a.id ? 'Ubah Aset ' + a.id : 'Tambah Aset', '<div class="dua"><label class="f">No Aset<input name="noAset" maxlength="30" required pattern="[A-Za-z0-9][A-Za-z0-9._\\/\\-]*" title="Huruf, angka, titik, garis. Tanpa spasi." value="' + esc(a.id) + '"' + (a.id ? ' readonly' : ' placeholder="Contoh: AST-001"') + '></label>' + f('nama', 'Nama barang', '', 1) + f('serial', 'Serial / Kode', '', 1) + f('kategori', 'Kategori (Laptop, Printer…)') + f('lokasi', 'Departemen / Lokasi') + f('pengguna', 'Pengguna') + '<label class="f">Status<select name="status">' + ['Aktif','Dipinjam','Rusak','Diperbaiki'].map(function (s) { return '<option' + (s === a.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' + f('tglBeli', 'Tanggal beli', 'date') + f('garansi', 'Garansi sampai', 'date') + '</div>', function (v) {
        v.id = a.id || ''; return Data.tulis('aset.simpan', v, [['aset.list', {}]]).then(function (r) { st.id = r.id; toast('Aset disimpan.'); Router.jalan(); });
      });
    };
    tabel(); if (st.id) detail();
    el.querySelector('#aq').oninput = function () { st.q = this.value; tabel(); };
    el.querySelector('#ak').onchange = function () { st.k = this.value; tabel(); };
    el.onclick = function (e) {
      var tr = e.target.closest('tr[data-id]'), f = e.target.closest('[data-f]'), a = semua.filter(function (x) { return x.id === st.id; })[0];
      if (tr) { st.id = tr.dataset.id; tabel(); detail(); if (window.innerWidth < 1100) el.querySelector('#adetail').scrollIntoView({ behavior: 'smooth' }); }
      else if (f) { st.f = f.dataset.f; el.querySelectorAll('[data-f]').forEach(function (b) { b.classList.toggle('on', b === f); }); tabel(); }
      else if (e.target.closest('[data-tambah]')) form({ status: 'Aktif' });
      else if (e.target.closest('[data-edit]')) form(a);
      else if (e.target.closest('[data-hapus]') && confirm('Hapus aset ' + a.nama + '?')) sibuk(e.target.closest('button'), Data.tulis('aset.hapus', { id: a.id }, [['aset.list', {}]])).then(function () { st.id = ''; Router.jalan(); }, function () { });
    };
  }
};

/* ---------- ekspor */
function unduh(nama, isi, tipe) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
function barisEkspor(rows) {
  return [['No Tiket','Tanggal','Client','Departemen','Tipe','Lokasi','Keterangan','Kategori','Metode','Penanganan','Teknisi','Status','Selesai','Rating','Komentar']].concat(rows.map(function (t) {
    return [t.id, t.tCreate, t.namaClient, t.departemen, t.tipe, t.lokasi, t.keterangan, t.kategori, t.metode, t.penanganan, t.teknisiNama, t.status, t.tDone, t.rating || '', t.komentar];
  }));
}
function csv(rows) { return '\ufeff' + rows.map(function (r) { return r.map(function (v) { v = String(v === undefined ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'); }
/* .xlsx minimal (ZIP tanpa kompresi) tanpa pustaka */
function crc32(b) { var c, t = crc32.t; if (!t) { t = crc32.t = []; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } } c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(files) {
  var enc = new TextEncoder(), isi = [], pusat = [], off = 0;
  var u = function (n, len) { var a = []; for (var i = 0; i < len; i++) a.push((n >>> (8 * i)) & 255); return a; };
  files.forEach(function (f) {
    var nama = enc.encode(f[0]), data = enc.encode(f[1]), c = crc32(data);
    var umum = [].concat(u(20, 2), u(0x800, 2), u(0, 2), u(0, 2), u(0x21, 2), u(c, 4), u(data.length, 4), u(data.length, 4), u(nama.length, 2), u(0, 2));
    isi.push(new Uint8Array([80, 75, 3, 4].concat(umum)), nama, data);
    pusat.push(new Uint8Array([80, 75, 1, 2, 20, 0].concat(umum, u(0, 2), u(0, 2), u(0, 2), u(0, 4), u(off, 4))), nama);
    off += 30 + nama.length + data.length;
  });
  var besar = pusat.reduce(function (a, x) { return a + x.length; }, 0);
  return new Blob(isi.concat(pusat, [new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0].concat(u(files.length, 2), u(files.length, 2), u(besar, 4), u(off, 4), u(0, 2)))]));
}
function xlsx(rows) {
  var x = function (v) { return esc(String(v === undefined ? '' : v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')); };
  var sheet = '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rows.map(function (r) { return '<row>' + r.map(function (v) { return typeof v === 'number' ? '<c><v>' + v + '</v></c>' : '<c t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
  var ns = 'http://schemas.openxmlformats.org', h = '<?xml version="1.0" encoding="UTF-8"?>';
  return zip([['[Content_Types].xml', h + '<Types xmlns="' + ns + '/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', h + '<Relationships xmlns="' + ns + '/package/2006/relationships"><Relationship Id="rId1" Type="' + ns + '/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', h + '<workbook xmlns="' + ns + '/spreadsheetml/2006/main" xmlns:r="' + ns + '/officeDocument/2006/relationships"><sheets><sheet name="Laporan" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', h + '<Relationships xmlns="' + ns + '/package/2006/relationships"><Relationship Id="rId1" Type="' + ns + '/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheet]]);
}

Halaman.report = {
  peran: STAF,
  muat: function (q) { return [['report.data', { dari: q.dari || '', sampai: q.sampai || '' }]]; },
  gambar: function (d, q) {
    var r = d[0], maks = Math.max.apply(null, r.kategori.map(function (k) { return k.n; }).concat([1])), per = 10, hal = Math.max(1, Math.min(+q.h || 1, Math.ceil(r.rows.length / per) || 1));
    var link = function (h) { return '#/report?dari=' + r.dari + '&sampai=' + r.sampai + '&h=' + h; };
    var warna = ['#3B6BF5','#7161E4','#B6C4FF','#C7BFFF'];
    return '<div class="kepala"><div><h1>Laporan &amp; Statistik</h1><p class="mut">Periode ' + tgl(r.dari) + ' – ' + tgl(r.sampai) + '</p></div></div>' +
      '<form class="card baris tanpa-cetak" id="ffilter" style="margin-bottom:20px;align-items:flex-end"><label class="f">Tanggal Mulai<input type="date" name="dari" value="' + r.dari + '" required></label><label class="f">Tanggal Selesai<input type="date" name="sampai" value="' + r.sampai + '" required></label><button class="btn p">Terapkan</button><span class="tumbuh"></span><span class="mut">Download:</span><button type="button" class="btn" data-u="csv">CSV</button><button type="button" class="btn" data-u="xlsx">Excel</button><button type="button" class="btn" data-u="pdf">PDF</button></form>' +
      '<div class="grid"><div class="card c4 stat"><div class="bul">' + ik('tiket') + '</div><div><span class="mut">Total Tiket</span><b>' + r.total + '</b></div></div><div class="card c4 stat"><div class="bul w">' + ik('bintang') + '</div><div><span class="mut">Rata-rata Rating</span><b>' + (r.rating ? r.rating.toFixed(1) : '–') + '</b>' + (r.rating ? bintang(r.rating) : '') + '</div></div><div class="card c4 stat"><div class="bul u">' + ik('jam') + '</div><div><span class="mut">Rata-rata Waktu Selesai</span><b>' + (r.menit ? Math.floor(r.menit / 60) + 'j ' + r.menit % 60 + 'm' : '–') + '</b></div></div>' +
      '<section class="card c4"><div class="jd"><h3>Distribusi Status</h3></div>' + donat([['Done', r.status.Done, '#22C55E'], ['Progress', r.status.Progress, '#F59E0B'], ['Open', r.status.Open, '#EF4444']], r.total, 'Total Tiket') + '</section>' +
      '<section class="card c4"><div class="jd"><h3>Tiket per Kategori</h3></div>' + (r.kategori.length ? '<div class="grafik">' + r.kategori.map(function (k, i) { return '<div class="kol"><b class="kecil">' + k.n + '</b><div class="tumpuk"><i style="height:' + (k.n / maks * 160) + 'px;background:' + warna[i % 4] + '"></i></div></div>'; }).join('') + '</div><div class="sumbu">' + r.kategori.map(function (k) { return '<span title="' + esc(k.nama) + '">' + esc(k.nama) + '</span>'; }).join('') + '</div>' : kosong('Belum ada data')) + '</section>' +
      '<section class="card c4"><div class="jd"><h3>Tren Kepuasan Client</h3></div>' + (r.tren.length ? '<div class="grafik">' + r.tren.map(function (t) { return '<div class="kol"><b class="kecil">' + t.rata.toFixed(1) + '</b><div class="tumpuk"><i style="height:' + (t.rata / 5 * 160) + 'px;background:#F59E0B"></i></div></div>'; }).join('') + '</div><div class="sumbu">' + r.tren.map(function (t) { return '<span>' + BLN[+t.bulan.slice(5) - 1] + '</span>'; }).join('') + '</div>' : kosong('Belum ada rating')) + '</section>' +
      '<section class="card c12"><div class="jd"><h3>Riwayat Laporan Tiket</h3><span class="mut kecil">' + r.rows.length + ' tiket</span></div>' + (r.rows.length ? '<div class="tbl tanpa-cetak"><table class="susun"><thead><tr><th>No. Tiket</th><th>Tanggal</th><th>Client</th><th>Kategori</th><th>Metode</th><th>Status</th><th>Rating</th><th>Komentar</th></tr></thead><tbody>' + r.rows.slice((hal - 1) * per, hal * per).map(barisLap).join('') + '</tbody></table></div><div class="cetak"><table><thead><tr><th>No. Tiket</th><th>Tanggal</th><th>Client</th><th>Kategori</th><th>Metode</th><th>Status</th><th>Rating</th><th>Komentar</th></tr></thead><tbody>' + r.rows.map(barisLap).join('') + '</tbody></table></div><div class="baris kanan tanpa-cetak" style="margin-top:12px">' + (hal > 1 ? '<a class="btn sm" href="' + link(hal - 1) + '">Sebelumnya</a>' : '') + '<span class="mut">Hal. ' + hal + ' / ' + Math.ceil(r.rows.length / per) + '</span>' + (hal * per < r.rows.length ? '<a class="btn sm" href="' + link(hal + 1) + '">Berikutnya</a>' : '') + '</div>' : kosong('Tidak ada tiket di periode ini')) + '</section></div>';
    function barisLap(t) { return '<tr><td><a class="mono" href="#/eksekusi?no=' + esc(t.id) + '">' + esc(t.id) + '</a></td><td class="kecil">' + tgl(t.tCreate) + '</td><td>' + esc(t.namaClient) + '</td><td>' + esc(t.kategori || '—') + '</td><td>' + esc(t.metode || '—') + '</td><td>' + pil(t.status) + '</td><td>' + bintang(t.rating) + '</td><td class="lebar">' + esc(t.komentar) + '</td></tr>'; }
  },
  pasang: function (el, d) {
    var r = d[0], nama = 'laporan-tiket-' + r.dari + '_' + r.sampai;
    el.querySelector('#ffilter').onsubmit = function (e) { e.preventDefault(); var v = isian(this); location.hash = '#/report?dari=' + v.dari + '&sampai=' + v.sampai; };
    el.querySelectorAll('[data-u]').forEach(function (b) {
      b.onclick = function () {
        if (b.dataset.u === 'csv') unduh(nama + '.csv', csv(barisEkspor(r.rows)), 'text/csv;charset=utf-8');
        else if (b.dataset.u === 'xlsx') unduh(nama + '.xlsx', xlsx(barisEkspor(r.rows)), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        else { toast('Pilih "Simpan sebagai PDF" di jendela cetak.', 'n'); setTimeout(function () { window.print(); }, 200); }
      };
    });
  }
};

/* ---------- teks pesan WhatsApp */
var TEKS_WA = [['tplBaruBuka','Tiket baru ke client — saat OPEN','OPEN'], ['tplBaruTutup','Tiket baru ke client — saat CLOSE','CLOSE'],
  ['tplProgressBuka','Status Progress — saat OPEN','OPEN'], ['tplProgressTutup','Status Progress — saat CLOSE','CLOSE'],
  ['tplBaruTeknisi','Tiket baru — info ke teknisi & admin'], ['tplDone','Status Done + tautan rating'], ['tplTes','Pesan Tes Koneksi']];
function formTeks(s) {
  return '<form class="card c12 form" id="fteks" data-isian><div><h3>Teks Pesan WhatsApp</h3><span class="mut kecil">Kode dalam kurung kurawal diisi otomatis: {nama} {tiket} {teknisi} {departemen} {tipe} {lokasi} {keterangan} {kategori} {jamBuka} {jamTutup} {zona} {aplikasi}, dan {link} (tautan rating, khusus pesan Done). Teks OPEN/CLOSE dipilih otomatis sesuai STATUS PELAYANAN saat pesan dibuat.</span></div><div class="dua">' +
    TEKS_WA.map(function (t) { return '<label class="f">' + t[1] + (t[2] === s.statusOps ? ' (dipakai sekarang)' : '') + '<textarea name="' + t[0] + '" maxlength="1000" rows="5">' + esc(s[t[0]] || SETELAN_AWAL[t[0]]) + '</textarea></label>'; }).join('') +
    '</div><div class="baris kanan"><button type="button" class="btn" data-bawaan>Kembalikan Teks Bawaan</button><button class="btn p">Simpan Teks Pesan</button></div></form>';
}

/* ---------- Page Darurat */
Halaman.admin = {
  peran: ['Admin'],
  muat: function () { return [['admin.data', {}]]; },
  gambar: function (d) {
    var x = d[0], s = x.set;
    var sak = function (n, j, k) { return '<label class="sakelar"><span><b>' + j + '</b><span class="mut kecil" style="display:block">' + k + '</span></span><input type="checkbox" name="' + n + '"' + (s[n] === 'YA' ? ' checked' : '') + '></label>'; };
    var inp = function (n, l, extra) { return '<label class="f">' + l + '<input name="' + n + '" value="' + esc(s[n]) + '" ' + (extra || '') + '></label>'; };
    var akun = function (jenis, rows) {
      var c = jenis === 'client';
      return '<section class="card c12"><div class="jd"><div><h3>Manajemen ' + (c ? 'Client' : 'Teknisi') + '</h3><span class="mut kecil">' + rows.length + ' akun</span></div><button class="btn p" data-baru="' + jenis + '">' + ik('tambah') + 'Tambah ' + (c ? 'Client' : 'Teknisi') + '</button></div>' + (rows.length ? '<div class="tbl"><table class="susun"><thead><tr><th>Nama</th><th>Username</th><th>' + (c ? 'Jabatan / Departemen' : 'Role') + '</th><th>No HP</th><th>Aksi</th></tr></thead><tbody>' + rows.map(function (u) { return '<tr><td><b>' + esc(u.nama) + '</b></td><td class="mut">@' + esc(u.username) + '</td><td class="lebar">' + (c ? esc(u.jabatan + ' - ' + u.departemen) : pil(u.role)) + '</td><td>' + esc(u.noHp) + '</td><td><div class="baris" style="flex-wrap:nowrap"><button class="btn sm" data-edit="' + u.id + '" aria-label="Ubah">' + ik('edit') + '</button><button class="btn sm" data-sandi="' + u.id + '" aria-label="Reset sandi">' + ik('kunci') + '</button><button class="btn sm r" data-hapus="' + u.id + '" aria-label="Hapus">' + ik('hapus') + '</button></div></td></tr>'; }).join('') + '</tbody></table></div>' : kosong('Belum ada akun')) + '</section>';
    };
    return '<div class="kepala"><div><h1>Page Darurat</h1><p class="mut">Kontrol operasional, akun, tampilan, kategori, dan notifikasi.</p></div><span class="pil Open">Area Khusus Administrator</span></div><div class="grid">' +
      '<form class="card c12 baris" id="fops" data-isian style="align-items:flex-end"><div class="tumbuh" style="min-width:220px"><h3>STATUS PELAYANAN ' + pil(s.statusOps) + '</h3><span class="mut kecil">Status dan jam tampil di halaman depan.</span></div><div style="min-width:200px"><div class="seg"><label><input type="radio" name="statusOps" value="OPEN"' + (s.statusOps === 'OPEN' ? ' checked' : '') + '><span>OPEN</span></label><label><input type="radio" name="statusOps" value="CLOSE"' + (s.statusOps === 'CLOSE' ? ' checked' : '') + '><span>CLOSE</span></label></div></div>' + inp('jamBuka', 'Jam Buka', 'type="time" style="width:130px"') + inp('jamTutup', 'Jam Tutup', 'type="time" style="width:130px"') + inp('zona', 'Zona', 'style="width:90px" maxlength="5"') + '<button class="btn p">Simpan</button></form>' +
      akun('teknisi', x.teknisi) + akun('client', x.client) +
      '<form class="card c8 form" id="ftampil" data-isian><h3>Tampilan Halaman Depan</h3><label class="drop">' + (s.headerGambar ? '<img src="' + esc(s.headerGambar) + '" alt="Header saat ini" style="max-width:100%;max-height:120px;border-radius:8px" referrerpolicy="no-referrer">' : ik('unggah')) + '<div>Klik untuk unggah gambar header baru</div><input type="file" id="fheader" accept="image/*" hidden></label>' + inp('namaAplikasi', 'Nama aplikasi', 'maxlength="60" required') + inp('headerJudul', 'Header Title', 'maxlength="120" required') + '<label class="f">Teks Sambutan<textarea name="headerTeks" maxlength="400">' + esc(s.headerTeks) + '</textarea></label>' + inp('appUrl', 'Alamat situs aplikasi (untuk tautan rating di WhatsApp)', 'type="url" placeholder="https://username.github.io/it-helpdesk"') + '<div class="baris kanan"><button class="btn p">Simpan Tampilan</button></div></form>' +
      '<section class="card c4"><div class="jd"><h3>Master Kategori</h3></div><div class="chips">' + x.kategori.map(function (k) { return '<span class="chip">' + esc(k.nama) + '<button class="btn sm" data-kedit="' + k.id + '" aria-label="Ubah ' + esc(k.nama) + '">' + ik('edit') + '</button><button class="btn sm" data-khapus="' + k.id + '" aria-label="Hapus ' + esc(k.nama) + '">×</button></span>'; }).join('') + '</div><form class="baris" id="fkat" data-isian style="margin-top:16px;flex-wrap:nowrap"><input name="nama" maxlength="40" required placeholder="Contoh: Printer" aria-label="Kategori baru"><button class="btn p">Tambah</button></form></section>' +
      '<form class="card c12 form" id="fwa" data-isian><h3>Pengaturan Notifikasi WhatsApp</h3><div class="tiga"><label class="f">Gateway<select name="waProvider"><option value="fonnte"' + (s.waProvider === 'fonnte' ? ' selected' : '') + '>Fonnte</option><option value="wablas"' + (s.waProvider === 'wablas' ? ' selected' : '') + '>Wablas</option></select></label><label class="f">API Key / Token<input type="password" name="token" autocomplete="off" placeholder="' + esc(x.tokenWa ? 'Tersimpan: ' + x.tokenWa : 'Belum diisi') + '"></label>' + inp('waDomain', 'Domain (khusus Wablas)', 'placeholder="https://xxx.wablas.com"') + '</div><div class="dua">' + sak('waAktif', 'Notifikasi aktif', 'Saklar utama WhatsApp') + sak('waBaru', 'Tiket baru', 'Konfirmasi ke client dan info ke teknisi') + sak('waProgress', 'Status Progress', 'Client diberi tahu tiket dikerjakan') + sak('waDone', 'Status Done + tautan rating', 'Client menerima tautan ulasan') + sak('waBypass', 'Bypass tiket teknisi', 'Tanpa WA bila tiket dibuat teknisi') + '</div><div class="baris kanan"><button type="button" class="btn" data-tes>Tes Koneksi</button><button class="btn p">Simpan Pengaturan</button></div>' +
      (x.log.length ? '<div class="tbl"><table class="susun"><thead><tr><th>Waktu</th><th>Tujuan</th><th>Kejadian</th><th>Status</th><th>Respons</th></tr></thead><tbody>' + x.log.map(function (l) { return '<tr><td class="kecil">' + tgl(l.dibuat, 1) + '</td><td>' + esc(l.tujuan) + '</td><td class="lebar kecil">' + esc(l.event + ' · ' + l.ref) + '</td><td>' + pil(l.status) + '</td><td class="kecil mut">' + esc(l.respon) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</form>' + formTeks(s) + '</div>';
  },
  pasang: function (el, d) {
    var x = d[0], baca = [['admin.data', {}]];
    var tulis = function (aksi, p, pesan) { return Data.tulis(aksi, p, baca).then(function (r) { toast(pesan || 'Tersimpan.'); el.dataset.kotor = ''; delete el.dataset.kotor; Router.jalan(); Sesi.segarkanBoot(); return r; }); };
    var cari = function (id) { return x.teknisi.concat(x.client).filter(function (u) { return u.id === id; })[0]; };
    var formAkun = function (jenis, u) {
      var f = function (n, l, req, extra) { return '<label class="f">' + l + '<input name="' + n + '" value="' + esc(u[n]) + '"' + (req ? ' required' : '') + ' ' + (extra || '') + '></label>'; };
      dialog((u.id ? 'Ubah ' : 'Tambah ') + (jenis === 'client' ? 'Client' : 'Teknisi'), '<div class="dua">' + f('nama', 'Nama', 1) + f('username', 'Username', 1, 'autocapitalize="none"') + f('jabatan', 'Jabatan') + (jenis === 'client' ? f('departemen', 'Departemen', 1) : '<label class="f">Role<select name="role"><option' + (u.role !== 'Admin' ? ' selected' : '') + '>Teknisi</option><option' + (u.role === 'Admin' ? ' selected' : '') + '>Admin</option></select></label>') + f('noHp', 'No HP (WhatsApp)', 0, 'inputmode="tel" placeholder="08…"') + f('email', 'Email', 0, 'type="email"') + (u.id ? '' : '<label class="f">Kata sandi awal<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>') + '</div>', function (v) { v.jenis = jenis; v.id = u.id || ''; return tulis('admin.user.simpan', v); });
    };
    el.querySelector('#fops').onsubmit = function (e) { e.preventDefault(); sibuk(e.submitter, tulis('admin.set', isian(this))).catch(function () { }); };
    tombolKirim(el.querySelector('#ftampil'), function (v) { return tulis('admin.set', v); });
    tombolKirim(el.querySelector('#fkat'), function (v) { return tulis('admin.kategori.simpan', v); });
    var fwa = el.querySelector('#fwa');
    tombolKirim(fwa, function (v) { ['waAktif','waBaru','waProgress','waDone','waBypass'].forEach(function (k) { v[k] = v[k] ? 'YA' : 'TIDAK'; }); if (!v.token) delete v.token; return tulis('admin.set', v); });
    tombolKirim(el.querySelector('#fteks'), function (v) { return tulis('admin.set', v, 'Teks pesan disimpan.'); });
    el.querySelector('#fheader').onchange = function () {
      var f = this.files[0]; if (!f) return; toast('Mengunggah gambar…', 'n');
      kompres(f, 1600).then(function (data) { return tulis('admin.header', { data: data }, 'Gambar header diganti.'); }).catch(function (e) { toast(e.message, 'e'); });
    };
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var z = b.dataset;
      if (z.baru) formAkun(z.baru, {});
      else if (z.edit) formAkun(z.edit.charAt(0) === 'C' ? 'client' : 'teknisi', cari(z.edit));
      else if (z.sandi) dialog('Reset sandi: ' + cari(z.sandi).nama, '<label class="f">Sandi baru (min. 8 karakter)<input name="password" minlength="8" required autocomplete="off"></label>', function (v) { v.id = z.sandi; return tulis('admin.user.sandi', v, 'Sandi diganti.'); });
      else if (z.hapus && confirm('Nonaktifkan akun ' + cari(z.hapus).nama + '?')) sibuk(b, tulis('admin.user.hapus', { id: z.hapus })).catch(function () { });
      else if (z.kedit) { var k = x.kategori.filter(function (i) { return i.id === z.kedit; })[0]; dialog('Ubah kategori', '<label class="f">Nama<input name="nama" value="' + esc(k.nama) + '" required maxlength="40"></label>', function (v) { v.id = k.id; return tulis('admin.kategori.simpan', v); }); }
      else if (z.khapus && confirm('Hapus kategori ini?')) sibuk(b, tulis('admin.kategori.hapus', { id: z.khapus })).catch(function () { });
      else if (b.hasAttribute('data-bawaan')) { if (confirm('Kembalikan semua teks pesan ke bawaan?')) { var kosongkan = {}; TEKS_WA.forEach(function (t) { kosongkan[t[0]] = ''; }); sibuk(b, tulis('admin.set', kosongkan, 'Teks bawaan dipulihkan.')).catch(function () { }); } }
      else if (b.hasAttribute('data-tes')) dialog('Tes Koneksi WhatsApp', '<p class="mut">Simpan pengaturan lebih dulu, lalu kirim pesan uji.</p><label class="f">Nomor tujuan<input name="noHp" required inputmode="tel" placeholder="08…"></label>', function (v) { return API.panggil('admin.wa.tes', v).then(function (r) { toast(r.ok ? 'Terkirim.' : 'Gagal: ' + r.info, r.ok ? '' : 'e'); }); }, 'Kirim Tes');
    };
  }
};
