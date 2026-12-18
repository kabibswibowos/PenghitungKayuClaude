/* Penghitung Kayu PT. Belgindo Raya - logika perhitungan.
 * Port 1:1 dari kalkulator_kayu.py (versi Windows, revisi4).
 * Murni fungsi (tanpa DOM) supaya bisa diuji terpisah.
 */
(function (root) {
  'use strict';

  var UKURAN = [
    ['25/32"', 20], ['1"', 25], ['1 3/16"', 30], ['1 3/8"', 35], ['1 9/16"', 40],
    ['1 3/4"', 45], ['2"', 50], ['2 3/16"', 55], ['2 3/8"', 60]
  ];
  var MM = {};
  UKURAN.forEach(function (u) { MM[u[0]] = u[1]; });

  function FormatError(msg) { this.message = msg; this.isFormatError = true; }

  // ---------- util angka (meniru perilaku Python) ----------
  function pyFloat(s) {
    s = String(s).trim();
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) throw new FormatError('float');
    return Number(s);
  }

  function tambahSatu(digit) {            // "1299" -> "1300"
    var a = digit.split(''), i = a.length - 1;
    while (i >= 0) {
      if (a[i] === '9') { a[i] = '0'; i--; } else { a[i] = String(+a[i] + 1); return a.join(''); }
    }
    return '1' + a.join('');
  }

  // f"{x:.{d}f}" Python: tie dibulatkan ke genap (toFixed JS membulatkan ke atas)
  function pyFixed(x, d) {
    var neg = x < 0, a = Math.abs(x);
    var panjang = a.toFixed(30), titik = panjang.indexOf('.');
    var bulat = panjang.slice(0, titik), sisa = panjang.slice(titik + 1), out;
    if (sisa.charAt(d) === '5' && /^0*$/.test(sisa.slice(d + 1))) {
      var digit = bulat + sisa.slice(0, d);
      if ((+digit.charAt(digit.length - 1)) % 2 === 1) digit = tambahSatu(digit);
      while (digit.length < d + 1) digit = '0' + digit;
      out = d > 0 ? digit.slice(0, digit.length - d) + '.' + digit.slice(digit.length - d) : digit;
    } else {
      out = a.toFixed(d);
    }
    return (neg ? '-' : '') + out;
  }

  // round() Python (setengah ke genap), untuk x >= 0
  function pyRound(x) {
    var f = Math.floor(x), diff = x - f;
    if (diff < 0.5) return f;
    if (diff > 0.5) return f + 1;
    return (f % 2 === 0) ? f : f + 1;
  }

  // f"{x:g}" Python (6 digit signifikan)
  function pyG(x) {
    var p = 6;
    if (x === 0) return '0';
    var neg = x < 0, a = Math.abs(x);
    var exp = a.toExponential(p - 1).split('e');
    var e = parseInt(exp[1], 10), out;
    if (e < -4 || e >= p) {
      var m = exp[0];
      if (m.indexOf('.') >= 0) m = m.replace(/0+$/, '').replace(/\.$/, '');
      var digits = exp[1].replace(/^[+-]/, '');
      if (digits.length < 2) digits = '0' + digits;
      out = m + 'e' + (exp[1].charAt(0) === '-' ? '-' : '+') + digits;
    } else {
      out = pyFixed(a, p - 1 - e);
      if (out.indexOf('.') >= 0) out = out.replace(/0+$/, '').replace(/\.$/, '');
    }
    return (neg ? '-' : '') + out;
  }

  function gcd(a, b) { while (b) { var t = b; b = a % b; a = t; } return a; }

  // ---------- format ----------
  function formatAngka(nilai) {
    var hasil = pyFixed(nilai, 5).replace(/0+$/, '').replace(/\.$/, '');
    if (hasil.indexOf('.') < 0) {
      hasil += '.000';
    } else {
      var jml = hasil.split('.')[1].length;
      for (var i = jml; i < 3; i++) hasil += '0';
    }
    return hasil.replace('.', ',');
  }

  function formatDigergaji(nilai) {
    if (nilai === Math.trunc(nilai)) return String(Math.trunc(nilai));
    return pyFixed(nilai, 2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  }

  // ---------- konverter inch <-> mm ----------
  function parseMm(teks) {
    teks = teks.trim().replace(/,/g, '.');
    if (!teks) return null;
    return pyFloat(teks);
  }

  function parseInch(teks) {
    teks = teks.trim().replace(/,/g, '.');
    if (!teks) return null;
    teks = teks.replace(/"/g, '').replace(/\u2033/g, '').trim();
    var seps = [' ', '-'];
    for (var i = 0; i < seps.length; i++) {
      var sp = seps[i];
      if (teks.indexOf(sp) >= 0 && teks.indexOf('/') >= 0) {
        var k = teks.indexOf(sp);
        var b0 = teks.slice(0, k), b1 = teks.slice(k + sp.length);
        if (b0.trim() && b1.indexOf('/') >= 0) {
          var whole = pyFloat(b0.trim());
          var pecah = b1.trim(), j = pecah.indexOf('/');
          var num = pyFloat(pecah.slice(0, j)), den = pyFloat(pecah.slice(j + 1));
          if (den === 0) throw new FormatError('div0');
          return whole + num / den;
        }
      }
    }
    if (teks.indexOf('/') >= 0) {
      var q = teks.indexOf('/');
      var n2 = pyFloat(teks.slice(0, q).trim()), d2 = pyFloat(teks.slice(q + 1).trim());
      if (d2 === 0) throw new FormatError('div0');
      return n2 / d2;
    }
    return pyFloat(teks);
  }

  function inchKePecahan(inches, den) {
    var sign = '';
    if (inches < 0) { sign = '-'; inches = Math.abs(inches); }
    var whole = Math.floor(inches + 1e-12);
    var frac = inches - whole;
    var numer = pyRound(frac * den);
    if (numer >= den) { whole += 1; numer = 0; }
    if (numer === 0) return sign + whole + '"';
    var g = gcd(numer, den), n = numer / g, d = den / g;
    if (whole === 0) return sign + n + '/' + d + '"';
    return sign + whole + ' ' + n + '/' + d + '"';
  }

  function teksCm(mm) {
    return pyFixed(mm / 10.0, 4).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  }

  /* Hasil: {error, sisi, pesan} atau
   * {ok, cm, isiLawan, sisiLawan, bagian:[[teks, tag], ...]} */
  function konversi(teksKiri, teksKanan, kiriMm, den) {
    teksKiri = teksKiri.trim(); teksKanan = teksKanan.trim();
    if (!teksKiri && !teksKanan) {
      return { error: true, sisi: 'kiri', pesan: 'Isi salah satu kolom (mm atau inch)' };
    }
    try {
      var sumberKiri, teksSumber, unitSumberMm;
      if (teksKiri) { sumberKiri = true; teksSumber = teksKiri; unitSumberMm = kiriMm; }
      else { sumberKiri = false; teksSumber = teksKanan; unitSumberMm = !kiriMm; }
      var sisiLawan = sumberKiri ? 'kanan' : 'kiri';

      if (unitSumberMm) {
        var mm = parseMm(teksSumber);
        if (mm === null) throw new FormatError('mm kosong');
        var inchExact = mm / 25.4;
        var pecahan = inchKePecahan(inchExact, den);
        return {
          ok: true, cm: teksCm(mm), sisiLawan: sisiLawan,
          isiLawan: pecahan.replace(/"+$/, ''),
          bagian: [
            ['mm \u2192 inch\n', 'judul'],
            [pecahan + '\n', 'utama'],
            ['Exact: ' + pyFixed(inchExact, 6) + '"  \u00b7  ' + pyG(mm) + ' mm \u00f7 25,4\n' +
             'Pembulatan ke 1/' + den + ' terdekat', 'detail']
          ]
        };
      }
      var inch = parseInch(teksSumber);
      if (inch === null) throw new FormatError('inch kosong');
      var mm2 = inch * 25.4;
      var mmTampil = pyFixed(mm2, 4);
      return {
        ok: true, cm: teksCm(mm2), sisiLawan: sisiLawan,
        isiLawan: mmTampil.replace('.', ','),
        bagian: [
          ['inch \u2192 mm\n', 'judul'],
          [mmTampil.replace('.', ',') + ' mm\n', 'utama'],
          ['Exact: ' + pyG(inch) + '" \u00d7 25,4 = ' + pyFixed(mm2, 6) + ' mm', 'detail']
        ]
      };
    } catch (e) {
      if (e && e.isFormatError) {
        return { error: true, sisi: teksKiri ? 'kiri' : 'kanan',
                 pesan: 'Format tidak valid (contoh: 30,5 atau 1 3/8)' };
      }
      throw e;
    }
  }

  // ---------- ukuran kayu ----------
  function pilihUkuranStandar(dimensi) {
    var bulat = Math.trunc(dimensi), pecahan = dimensi - Math.trunc(dimensi);
    var i;
    if (bulat % 5 === 0 && pecahan > 0 && pecahan <= 0.9) {
      for (i = UKURAN.length - 1; i >= 0; i--) {
        if (UKURAN[i][1] <= dimensi) return UKURAN[i][0];
      }
    }
    for (i = 0; i < UKURAN.length; i++) {
      if (UKURAN[i][1] >= dimensi) return UKURAN[i][0];
    }
    return UKURAN[UKURAN.length - 1][0];
  }

  function pilihAlternatifUkuran(dimensi) {
    var bulat = Math.trunc(dimensi), pecahan = dimensi - bulat;
    if (bulat % 5 !== 0 || !(pecahan >= 0.1 && pecahan <= 0.9)) return null;
    var bawah = pilihUkuranStandar(dimensi), idx = -1;
    for (var i = 0; i < UKURAN.length; i++) if (UKURAN[i][0] === bawah) idx = i;
    if (idx + 1 >= UKURAN.length) return null;
    return UKURAN[idx + 1][0];
  }

  function dimensiTersedia(d) { return d <= 60.9; }
  function dimensiLaminatingTersedia(d) { return d <= 56.99; }

  // [dimensi terdekat, dimensi lain]
  function dimensiTerdekat(mmKayu, tinggi, lebar, offset) {
    var jt = Math.abs(tinggi + offset - mmKayu), jl = Math.abs(lebar + offset - mmKayu);
    if (jt < jl) return [tinggi, lebar];
    if (jl < jt) return [lebar, tinggi];
    return tinggi >= lebar ? [tinggi, lebar] : [lebar, tinggi];
  }

  function hasilSatuPasangan(tinggi, lebar) {
    var tOk = dimensiTersedia(tinggi), lOk = dimensiTersedia(lebar);
    if (!tOk && !lOk) {
      return 'KAYU :\nTidak ada ukuran kayu yang tersedia (kedua dimensi melebihi 60,9 mm).';
    }
    function baris(ukuran, dimLain) {
      return ukuran + ' : ' + formatAngka(MM[ukuran] / 1000) + ' x ' +
             formatAngka((dimLain + 4) / 1000) + ' x .....';
    }
    if (tOk && !lOk) return 'KAYU :\n' + baris(pilihUkuranStandar(tinggi), lebar);
    if (lOk && !tOk) return 'KAYU :\n' + baris(pilihUkuranStandar(lebar), tinggi);

    var uT = pilihUkuranStandar(tinggi), uL = pilihUkuranStandar(lebar);
    var aT = pilihAlternatifUkuran(tinggi), aL = pilihAlternatifUkuran(lebar);
    var mentah = [];
    if (uT === uL) {
      var dl = dimensiTerdekat(MM[uT], tinggi, lebar, 0)[1];
      mentah.push(baris(uT, dl));
    } else {
      mentah.push(baris(uT, lebar));
      mentah.push(baris(uL, tinggi));
    }
    if (aT !== null) mentah.push(baris(aT, lebar));
    if (aL !== null) mentah.push(baris(aL, tinggi));
    if (mentah.length === 1) return 'KAYU :\n' + mentah[0];
    return 'KAYU :\n' + mentah.map(function (t, i) {
      return String.fromCharCode(97 + i) + '. ' + t;
    }).join('\n');
  }

  // ---------- laminating ----------
  function pilihUkuranLaminating(dimensi) {
    var k = dimensi + 4, i;
    if (k > 60 && k <= 60.99) return '2 3/8"';
    for (i = UKURAN.length - 1; i >= 0; i--) {
      if (UKURAN[i][1] < k && k <= UKURAN[i][1] + 0.99) return UKURAN[i][0];
    }
    for (i = 0; i < UKURAN.length; i++) {
      if (UKURAN[i][1] >= k) return UKURAN[i][0];
    }
    return UKURAN[UKURAN.length - 1][0];
  }

  function barisLaminating(dimPemilih, dimDigergaji) {
    var ukuran = pilihUkuranLaminating(dimPemilih), mm = MM[ukuran];
    var digergaji = dimDigergaji + 4, panjang = (dimDigergaji + 8) / 1000;
    return ukuran + ' Digergaji = ' + formatDigergaji(digergaji) + ' ( ' +
           formatAngka(mm / 1000) + ' x ' + formatAngka(panjang) + ' x ..... )';
  }

  function siapkanDuaArah(tinggi, lebar) {
    var tT = dimensiLaminatingTersedia(tinggi), tL = dimensiLaminatingTersedia(lebar);
    var pesan;
    if (!tT && !tL) {
      pesan = 'Tidak ada ukuran kayu (dimensi melebihi 56,99 mm)';
      return [pesan, pesan];
    }
    var satu;
    if (tT && !tL) { satu = barisLaminating(tinggi, lebar); return [satu, satu]; }
    if (tL && !tT) { satu = barisLaminating(lebar, tinggi); return [satu, satu]; }
    var uT = pilihUkuranLaminating(tinggi), uL = pilihUkuranLaminating(lebar);
    var hT = barisLaminating(tinggi, lebar), hL = barisLaminating(lebar, tinggi);
    if (uT === uL) {
      var tl = dimensiTerdekat(MM[uT], tinggi, lebar, 4);
      satu = barisLaminating(tl[0], tl[1]);
      return [satu, satu];
    }
    return [hT, hL];
  }

  function uniqKombinasi(raw) {
    var ada = {}, hasil = [];
    raw.forEach(function (k) {
      var kunci = JSON.stringify(k);
      if (!ada[kunci]) { ada[kunci] = true; hasil.push(k); }
    });
    return hasil;
  }

  var PERINGATAN = 'Penghitungan ini tidak selalu benar, ' +
                   'cek ulang hasil penghitungan sebelum diaplikasikan\n\n';
  var PESAN_GAGAL = 'Tidak dapat menghitung kayu yang diinput. Harap periksa ulang';

  /* pasangan: [[T1,L1],[T2,L2],[T3,L3]] (string).
   * Hasil: {ok:true, teks} atau
   *   {ok:false, pesan, target:[pasangan, 0=T|1=L], tandai:[[p,k],...], bersihkanHasil} */
  function hitungKayu(pasangan) {
    var teks = pasangan.map(function (p) { return [p[0].trim(), p[1].trim()]; });
    var i;
    for (i = 0; i < teks.length; i++) {
      var t = teks[i][0], l = teks[i][1];
      if ((t || l) && !(t && l)) {
        var tg = !t ? [i, 0] : [i, 1];
        return { ok: false, pesan: 'Terdapat data yang belum diinput', target: tg, tandai: [tg] };
      }
    }
    var indeksAktif = [];
    teks.forEach(function (p, idx) { if (p[0] && p[1]) indeksAktif.push(idx); });
    if (indeksAktif.length < 1) {
      return { ok: false, pesan: 'Isi minimal satu pasang data kayu', target: [0, 0], tandai: [[0, 0]] };
    }
    var nilai;
    try {
      nilai = indeksAktif.map(function (idx) {
        return teks[idx].map(function (s) { return pyFloat(s.replace(/,/g, '.')); });
      });
    } catch (e) {
      if (e && e.isFormatError) {
        return { ok: false, pesan: 'Harap isi dengan valid', target: [0, 0], tandai: [[0, 0]] };
      }
      throw e;
    }

    var gagal = [];
    if (nilai.length === 1) {
      if (!(dimensiTersedia(nilai[0][0]) || dimensiTersedia(nilai[0][1]))) gagal.push(0);
    } else {
      nilai.forEach(function (n, j) {
        if (!(dimensiLaminatingTersedia(n[0]) || dimensiLaminatingTersedia(n[1]))) gagal.push(j);
      });
    }
    if (gagal.length) {
      var p = indeksAktif[gagal[0]];
      return { ok: false, pesan: PESAN_GAGAL, target: [p, 0],
               tandai: [[p, 0], [p, 1]], bersihkanHasil: true };
    }

    if (nilai.length === 1) {
      return { ok: true, teks: PERINGATAN + hasilSatuPasangan(nilai[0][0], nilai[0][1]) };
    }
    var arah = nilai.map(function (n) { return siapkanDuaArah(n[0], n[1]); });
    var blok, kombinasi;
    if (arah.length === 2) {
      kombinasi = uniqKombinasi([
        [arah[0][0], arah[1][0]], [arah[0][0], arah[1][1]],
        [arah[0][1], arah[1][0]], [arah[0][1], arah[1][1]]
      ]);
      if (kombinasi.length === 1) {
        blok = [kombinasi[0][0] + '\n' + kombinasi[0][1]];
      } else {
        blok = kombinasi.map(function (k, n) {
          return String.fromCharCode(97 + n) + '. ' + k[0] + '\n   ' + k[1];
        });
      }
      return { ok: true, teks: PERINGATAN + 'KAYU LAMINATING:\n' + blok.join('\n\n') };
    }
    var k1 = arah[0], k2 = arah[1], k3 = arah[2];
    var raw = [[k1[0], k2[0], k3[0]], [k1[0], k2[1], k3[0]],
               [k1[1], k2[0], k3[0]], [k1[1], k2[1], k3[0]]];
    if (k3[0] !== k3[1]) {
      raw.push([k1[0], k2[0], k3[1]], [k1[0], k2[1], k3[1]],
               [k1[1], k2[0], k3[1]], [k1[1], k2[1], k3[1]]);
    }
    kombinasi = uniqKombinasi(raw);
    blok = kombinasi.map(function (k, n) {
      return String.fromCharCode(97 + n) + '. ' + k[0] + '\n   ' + k[1] + '\n   ' + k[2];
    });
    return { ok: true, teks: PERINGATAN + 'KAYU LAMINATING 3 KAYU:\n' + blok.join('\n\n') };
  }

  var API = {
    hitungKayu: hitungKayu, konversi: konversi,
    hasilSatuPasangan: hasilSatuPasangan, siapkanDuaArah: siapkanDuaArah,
    formatAngka: formatAngka, formatDigergaji: formatDigergaji
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Kayu = API;
})(this);
