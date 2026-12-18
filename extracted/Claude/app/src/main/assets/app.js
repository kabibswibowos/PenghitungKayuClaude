/* Penghitung Kayu PT. Belgindo Raya - tampilan Android (WebView). */
(function () {
  'use strict';
  var K = window.Kayu;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- notifikasi kecil di bawah kolom ----------
  var notif = document.createElement('div');
  notif.id = 'notif'; notif.hidden = true;
  document.body.appendChild(notif);
  var notifTimer = null;

  function sembunyiNotif() { notif.hidden = true; if (notifTimer) { clearTimeout(notifTimer); notifTimer = null; } }

  function tampilNotif(el, pesan, opsi) {
    opsi = opsi || {};
    sembunyiNotif();
    notif.textContent = pesan;
    notif.className = opsi.ok ? 'ok' : '';
    notif.hidden = false;
    var r = el.getBoundingClientRect();
    var kiri = Math.max(8, Math.min(r.left + window.pageXOffset, window.pageXOffset + window.innerWidth - notif.offsetWidth - 8));
    notif.style.left = kiri + 'px';
    notif.style.top = (r.bottom + window.pageYOffset + 4) + 'px';
    notifTimer = setTimeout(sembunyiNotif, opsi.lama || 2500);
    if (opsi.fokus) el.focus();
  }

  function tandaiSalah(el, salah) { el.classList.toggle('salah', !!salah); }

  // Salin ke clipboard + toast (native Android bila tersedia)
  function salin(teks) {
    if (window.Android && window.Android.copy) { window.Android.copy(teks); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(teks);
  }
  function toast(pesan, el) {
    if (window.Android && window.Android.toast) window.Android.toast(pesan);
    else tampilNotif(el, pesan, { ok: true });
  }

  // Nilai terakhir yang valid disimpan di dataset.prev (dipakai untuk membatalkan ketikan salah)
  function setNilai(el, v) { el.value = v; el.dataset.prev = v; }

  // Filter ketikan: tolak karakter tidak valid, kembalikan nilai sebelumnya
  function pasangFilter(el, ambilRegex, pesan) {
    el.dataset.prev = '';
    el.addEventListener('input', function () {
      if (el.value === '' || ambilRegex(el).test(el.value)) {
        el.dataset.prev = el.value; tandaiSalah(el, false); sembunyiNotif();
      } else {
        el.value = el.dataset.prev || ''; tandaiSalah(el, true); tampilNotif(el, pesan);
      }
    });
  }
  function enter(el, fn) {
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); fn(); }
    });
  }

  // ---------- tab ----------
  var tabKonv = $('tabKonv'), tabKayu = $('tabKayu');
  function pilihTab(konv) {
    sembunyiNotif();
    tabKonv.classList.toggle('aktif', konv); tabKayu.classList.toggle('aktif', !konv);
    $('panelKonv').hidden = !konv; $('panelKayu').hidden = konv;
    window.scrollTo(0, 0);
  }
  tabKonv.addEventListener('click', function () { pilihTab(true); });
  tabKayu.addEventListener('click', function () { pilihTab(false); });

  // ---------- KONVERTER ----------
  var kiri = $('konvKiri'), kanan = $('konvKanan'), cm = $('konvCm');
  var kiriMm = false;               // default: kiri = inch, kanan = mm
  var RE_MM = /^[0-9.,]*$/, RE_INCH = /^[0-9 .,\/]*$/;

  function polaKolom(el) {
    var isKiri = el === kiri;
    var mm = (isKiri && kiriMm) || (!isKiri && !kiriMm);
    return mm ? RE_MM : RE_INCH;
  }
  pasangFilter(kiri, polaKolom, 'Format tidak valid');
  pasangFilter(kanan, polaKolom, 'Format tidak valid');
  var setKiri = function (v) { setNilai(kiri, v); };
  var setKanan = function (v) { setNilai(kanan, v); };

  function perbaruiLabel() {
    $('lblKiri').textContent = kiriMm ? 'MM' : 'Inch';
    $('lblKanan').textContent = kiriMm ? 'Inch' : 'MM';
    kiri.setAttribute('inputmode', kiriMm ? 'decimal' : 'text');
    kanan.setAttribute('inputmode', kiriMm ? 'text' : 'decimal');
  }

  $('btnSwap').addEventListener('click', function () {
    var a = kiri.value, b = kanan.value;
    setKiri(b); setKanan(a);
    kiriMm = !kiriMm; perbaruiLabel();
    tandaiSalah(kiri, false); tandaiSalah(kanan, false);
  });

  function tampilHasilKonv(bagian) {
    var box = $('hasilKonv');
    box.textContent = '';
    bagian.forEach(function (b) {
      var s = document.createElement('span');
      s.className = b[1]; s.textContent = b[0];
      box.appendChild(s);
    });
  }

  function hitungKonversi() {
    var r = K.konversi(kiri.value, kanan.value, kiriMm, parseInt($('selPembulatan').value, 10));
    if (r.error) {
      var target = r.sisi === 'kiri' ? kiri : kanan;
      tandaiSalah(target, true);
      tampilNotif(target, r.pesan, { fokus: true });
      return;
    }
    cm.value = r.cm;
    if (r.sisiLawan === 'kanan') setKanan(r.isiLawan); else setKiri(r.isiLawan);
    tandaiSalah(kiri, false); tandaiSalah(kanan, false);
    tampilHasilKonv(r.bagian);
  }
  $('btnKonversi').addEventListener('click', hitungKonversi);
  enter(kiri, hitungKonversi); enter(kanan, hitungKonversi);

  function resetKonversi() {
    setKiri(''); setKanan(''); cm.value = '';
    tandaiSalah(kiri, false); tandaiSalah(kanan, false);
    $('hasilKonv').textContent = '';
    kiriMm = false; perbaruiLabel(); sembunyiNotif();
  }
  $('btnResetKonv').addEventListener('click', resetKonversi);

  $('btnSalinKonv').addEventListener('click', function () {
    var teks = $('hasilKonv').textContent.trim();
    if (!teks) { tampilNotif(kiri, 'Belum ada hasil untuk disalin'); return; }
    salin(teks);
    toast('Hasil disalin ke clipboard', $('btnSalinKonv'));
  });

  // ---------- PENGHITUNG KAYU ----------
  var ids = [['t1', 'l1'], ['t2', 'l2'], ['t3', 'l3']];
  var RE_ANGKA = /^[0-9]*[.,]?[0-9]*$/;
  var elKayu = ids.map(function (p) { return [$(p[0]), $(p[1])]; });
  elKayu.forEach(function (p) {
    p.forEach(function (el) {
      pasangFilter(el, function () { return RE_ANGKA; }, 'Harap isi dengan valid');
      enter(el, hitungKayu);
    });
  });

  function hitungKayu() {
    var pasangan = elKayu.map(function (p) { return [p[0].value, p[1].value]; });
    var r = K.hitungKayu(pasangan);
    if (!r.ok) {
      elKayu.forEach(function (p) { p.forEach(function (el) { tandaiSalah(el, false); }); });
      r.tandai.forEach(function (t) { tandaiSalah(elKayu[t[0]][t[1]], true); });
      if (r.bersihkanHasil) $('hasilKayu').textContent = '';
      var target = elKayu[r.target[0]][r.target[1]];
      tampilNotif(target, r.pesan, { fokus: true, lama: 3500 });
      return;
    }
    elKayu.forEach(function (p) { p.forEach(function (el) { tandaiSalah(el, false); }); });
    sembunyiNotif();
    $('hasilKayu').textContent = r.teks;
  }
  $('btnHitung').addEventListener('click', hitungKayu);

  $('btnResetKayu').addEventListener('click', function () {
    elKayu.forEach(function (p) { p.forEach(function (el) { setNilai(el, ''); tandaiSalah(el, false); }); });
    $('hasilKayu').textContent = ''; sembunyiNotif();
    elKayu[0][0].focus();
  });

  $('btnSalinKayu').addEventListener('click', function () {
    var teks = $('hasilKayu').textContent.trim();
    if (!teks) { toast('Belum ada hasil untuk disalin.', $('btnSalinKayu')); return; }
    salin(teks);
    toast('Hasil berhasil disalin ke clipboard!', $('btnSalinKayu'));
  });

  perbaruiLabel();
})();
