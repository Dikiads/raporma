function changePaperSize() {
  const size = document.getElementById('paper-size-select').value;
  document.getElementById('dynamic-page-style').innerHTML = size === 'F4'
    ? `@page { size: 215mm 330mm; margin: 0; }`
    : `@page { size: A4 portrait; margin: 0; }`;
  renderPreviewRapor(true);
}

function setupCetakRapor() {
  const kelasList = [...new Set(APP_DATA.siswa.map(s => s.Kelas))].sort();
  document.getElementById('filter-kelas-cetak').innerHTML = kelasList.map(k => `<option value="${escapeHtml(k)}">Kelas ${escapeHtml(k)}</option>`).join('');
  filterSiswaCetak(false);
}

function filterSiswaCetak(shouldRender = true) {
  const kls = CURRENT_USER.role === 'Wali Kelas' ? CURRENT_USER.kelas : document.getElementById('filter-kelas-cetak').value;
  const filtered = APP_DATA.siswa.filter(s => s.Kelas === kls);
  document.getElementById('select-siswa-cetak').innerHTML =
    `<option value="ALL_CLASS">Semua Siswa Kelas ${escapeHtml(kls)} (${filtered.length})</option>` +
    filtered.map(s => `<option value="${escapeHtml(s.NIS)}">${escapeHtml(s.Nama_Siswa)} (${escapeHtml(s.NIS)})</option>`).join('');
  if (shouldRender && !document.getElementById('sec-cetak').classList.contains('hidden')) {
    renderPreviewRapor(true);
  }
}

function getFaseByKelas(kelas) {
  const k = String(kelas || '').toUpperCase().trim();
  if (k.startsWith('X.') || k.startsWith('X-') || k === 'X' || k.startsWith('10')) return 'E';
  return 'F';
}

function getLogoImgHtml(url, labelText, sizePx) {
  if (url && String(url).trim() !== '') {
    return `<img src="${escapeHtml(url)}" alt="${escapeHtml(labelText)}" style="width:${sizePx}px;height:${sizePx}px;object-fit:contain;display:block;">`;
  }
  return `<div style="width:${sizePx}px;height:${sizePx}px;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:8px;color:#64748b;text-align:center;">${escapeHtml(labelText)}</div>`;
}

function buildKopMadrasah(p) {
  const kemenagHtml = getLogoImgHtml(p.Logo_Kemenag_URL, 'KEMENAG', 52);
  const madrasahHtml = getLogoImgHtml(p.Logo_URL, 'MADRASAH', 52);
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:8px;flex-shrink:0;">
      ${kemenagHtml}
      <div style="text-align:center;flex:1;">
        <div style="font-weight:700;font-size:10.5px;text-transform:uppercase;">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
        <div style="font-weight:800;font-size:14px;text-transform:uppercase;margin:1px 0;">${escapeHtml(p.Nama_Madrasah || 'MAS AULIA DARUSSALAM')}</div>
        <div style="font-size:9.5px;font-weight:600;">${escapeHtml(p.Alamat || 'KP. KUBANG ANGSANA RT 001 RW 002 Kecamatan Pakenjeng, Kabupaten Garut - Jawa Barat')}</div>
      </div>
      ${madrasahHtml}
    </div>
  `;
}

function buildHeaderSingkatSiswa(siswa, p) {
  return `
    <table style="width:100%;margin-bottom:7px;font-size:10px;border-collapse:collapse;flex-shrink:0;">
      <tr>
        <td style="width:88px;padding:1px 0;font-weight:600;">NAMA</td><td style="width:8px;">:</td>
        <td style="width:235px;font-weight:700;text-transform:uppercase;">${escapeHtml(siswa.Nama_Siswa)}</td>
        <td style="width:88px;font-weight:600;">Kelas</td><td style="width:8px;">:</td><td>${escapeHtml(siswa.Kelas)}</td>
      </tr>
      <tr>
        <td style="padding:1px 0;font-weight:600;">NIS/NISN</td><td>:</td>
        <td>${escapeHtml(siswa.NIS)} / ${escapeHtml(siswa.NISN)}</td>
        <td style="font-weight:600;">Fase</td><td>:</td><td>${getFaseByKelas(siswa.Kelas)}</td>
      </tr>
      <tr>
        <td style="padding:1px 0;font-weight:600;">Madrasah</td><td>:</td>
        <td>${escapeHtml(p.Nama_Madrasah || 'MAS AULIA DARUSSALAM')}</td>
        <td style="font-weight:600;">Semester</td><td>:</td><td>${escapeHtml(p.Semester || 'Ganjil')}</td>
      </tr>
      <tr>
        <td style="padding:1px 0;font-weight:600;">Alamat</td><td>:</td>
        <td>${escapeHtml(siswa.Alamat || p.Alamat || '-')}</td>
        <td style="font-weight:600;">Tahun Ajaran</td><td>:</td><td>${escapeHtml(p.Tahun_Pelajaran || '2025/2026')}</td>
      </tr>
    </table>
  `;
}

function buildFooterRapor(siswa, halamanLabel) {
  const kiri = `${escapeHtml(siswa.Kelas)} _ ${escapeHtml(siswa.Nama_Siswa)} _ ${escapeHtml(siswa.NISN)}`;
  return `<div class="rapor-footer"><span style="font-family:monospace;">${kiri}</span><span style="font-weight:600;">${escapeHtml(halamanLabel)}</span></div>`;
}

function buildMapelRows(siswa, showCapaian) {
  const mapelList = getMapelForKelas(siswa.Kelas);
  let totalNilai = 0;
  let rowsHtml = '';
  const cellPad = showCapaian ? '2.5px 5px' : '2.5px 6px';
  const colSpanAll = showCapaian ? 4 : 3;

  const groups = [...new Set(mapelList.map(m => m.Kelompok || 'Kelompok Mata Pelajaran Umum'))];
  groups.forEach(klp => {
    const items = mapelList.filter(m => (m.Kelompok || 'Kelompok Mata Pelajaran Umum') === klp);
    rowsHtml += `<tr><td colspan="${colSpanAll}" style="border:1px solid #000;padding:3px 6px;font-weight:700;background:#f8fafc;">${escapeHtml(klp)}</td></tr>`;

    const renderedParents = new Set();
    const childCounters = {};
    let nomorUtama = 1;

    items.forEach(m => {
      const induk = String(m.Induk_Mapel || '').trim();
      if (induk && !renderedParents.has(induk)) {
        renderedParents.add(induk);
        childCounters[induk] = 0;
        rowsHtml += `<tr><td style="border:1px solid #000;padding:${cellPad};text-align:center;">${nomorUtama++}</td><td style="border:1px solid #000;padding:${cellPad};font-weight:600;">${escapeHtml(induk)}</td><td style="border:1px solid #000;padding:${cellPad};"></td>${showCapaian ? `<td style="border:1px solid #000;padding:${cellPad};"></td>` : ''}</tr>`;
      }

      const nObj = APP_DATA.nilai.find(item => String(item.NIS) === String(siswa.NIS) && String(item.Kode_Mapel) === String(m.Kode_Mapel)) || {};
      const numVal = nObj.Nilai_Akhir !== '' && nObj.Nilai_Akhir !== undefined && !isNaN(Number(nObj.Nilai_Akhir)) ? Number(nObj.Nilai_Akhir) : null;
      if (numVal !== null) totalNilai += numVal;

      let noCell = '', labelMapel = escapeHtml(m.Nama_Mapel), padLeft = '';
      if (induk) {
        const huruf = String.fromCharCode(65 + (childCounters[induk] || 0));
        childCounters[induk] = (childCounters[induk] || 0) + 1;
        labelMapel = `${huruf}. ${escapeHtml(m.Nama_Mapel)}`;
        padLeft = 'padding-left:14px;';
      } else {
        noCell = `${nomorUtama++}`;
      }

      rowsHtml += !showCapaian
        ? `<tr><td style="border:1px solid #000;padding:${cellPad};text-align:center;">${noCell}</td><td style="border:1px solid #000;padding:${cellPad};${padLeft}">${labelMapel}</td><td style="border:1px solid #000;padding:${cellPad};text-align:center;font-weight:600;">${numVal !== null ? numVal : ''}</td></tr>`
        : `<tr><td style="border:1px solid #000;padding:${cellPad};text-align:center;">${noCell}</td><td style="border:1px solid #000;padding:${cellPad};${padLeft}">${labelMapel}</td><td style="border:1px solid #000;padding:${cellPad};text-align:center;font-weight:600;width:56px;">${numVal !== null ? numVal : ''}</td><td style="border:1px solid #000;padding:${cellPad};font-size:9px;line-height:1.2;">${escapeHtml(nObj.Capaian_Kompetensi || '')}</td></tr>`;
    });
  });

  rowsHtml += !showCapaian
    ? `<tr><td colspan="2" style="border:1px solid #000;padding:3px 6px;font-weight:700;">Jumlah</td><td style="border:1px solid #000;padding:3px 6px;text-align:center;font-weight:700;">${totalNilai}</td></tr>`
    : `<tr><td colspan="2" style="border:1px solid #000;padding:3px 6px;font-weight:700;">Jumlah</td><td style="border:1px solid #000;padding:3px 6px;text-align:center;font-weight:700;">${totalNilai}</td><td style="border:1px solid #000;padding:3px 6px;"></td></tr>`;
  return rowsHtml;
}

function buildDokumen1Sampul(siswa, p, sizeClass) {
  const kemenagCenter = p.Logo_Kemenag_URL ? `<img src="${escapeHtml(p.Logo_Kemenag_URL)}" alt="Logo Kemenag" style="width:76px;height:76px;object-fit:contain;margin:0 auto 10px auto;">` : `<div style="width:76px;height:76px;border:1.5px solid #334155;border-radius:50%;margin:0 auto 10px auto;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:9px;">KEMENAG</div>`;
  const madrasahCenter = p.Logo_URL ? `<img src="${escapeHtml(p.Logo_URL)}" alt="Logo Madrasah" style="width:88px;height:88px;object-fit:contain;margin:0 auto;">` : `<div style="width:88px;height:88px;border:1px solid #94a3b8;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:9.5px;">LOGO</div>`;
  const rawKotaProv = String(p.Kota_Provinsi || 'KABUPATEN GARUT / PROVINSI JAWA BARAT');
  const parts = rawKotaProv.includes('\n') ? rawKotaProv.split('\n').map(s => s.trim()).filter(Boolean) : rawKotaProv.split('/').map(s => s.trim()).filter(Boolean);
  return `
    <div class="rapor-sheet ${sizeClass}">
      <div style="text-align:center;padding-top:18px;">
        ${kemenagCenter}
        <div style="font-weight:700;font-size:11.5px;letter-spacing:0.4px;margin-bottom:20px;">KEMENTERIAN AGAMA REPUBLIK INDONESIA</div>
        <div style="font-weight:800;font-size:16.5px;line-height:1.4;margin-bottom:20px;">LAPORAN HASIL BELAJAR<br>MADRASAH ALIYAH<br>(MA)</div>
        <div style="margin:18px auto 34px auto;">${madrasahCenter}</div>
      </div>
      <div style="max-width:380px;margin:0 auto;font-size:11px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="width:130px;padding:4px 0;font-weight:700;">NAMA</td><td style="width:14px;">:</td><td style="font-weight:700;text-transform:uppercase;">${escapeHtml(siswa.Nama_Siswa)}</td></tr>
          <tr><td style="padding:4px 0;font-weight:700;">NIS MADRASAH</td><td>:</td><td style="font-weight:700;">${escapeHtml(siswa.NIS)}</td></tr>
          <tr><td style="padding:4px 0;font-weight:700;">NIS NASIONAL</td><td>:</td><td style="font-weight:700;">${escapeHtml(siswa.NISN)}</td></tr>
        </table>
      </div>
      <div style="text-align:center;font-weight:800;font-size:11.5px;line-height:1.45;margin-top:32px;margin-bottom:14px;">
        <div>${escapeHtml(p.Nama_Madrasah || 'MAS AULIA DARUSSALAM')}</div>
        <div>${escapeHtml(parts[0] || 'KABUPATEN GARUT')}</div>
        <div>${escapeHtml(parts[1] || 'PROVINSI JAWA BARAT')}</div>
      </div>
      <div></div>
    </div>
  `;
}

function buildDokumen2Identitas(siswa, p, sizeClass) {
  const rowsIdentitas = [
    ['1.', 'Nama Peserta Didik', escapeHtml(siswa.Nama_Siswa)], ['2.', 'NIS', escapeHtml(siswa.NIS)], ['3.', 'NISN', escapeHtml(siswa.NISN)],
    ['4.', 'Tempat Tanggal Lahir', escapeHtml(siswa.Tempat_Tanggal_Lahir || '-')], ['5.', 'Jenis Kelamin', escapeHtml(siswa.Jenis_Kelamin || '-')],
    ['6.', 'Agama', escapeHtml(siswa.Agama || 'Islam')], ['7.', 'Status dalam Keluarga', escapeHtml(siswa.Status_Keluarga || 'Anak Kandung')],
    ['8.', 'Anak ke', escapeHtml(siswa.Anak_Ke || '0')], ['9.', 'Alamat Peserta Didik', escapeHtml(siswa.Alamat || '-')],
    ['10.', 'Nomor Telepon Rumah/HP', escapeHtml(siswa.No_HP || '0')], ['11.', 'Sekolah Asal', escapeHtml(siswa.Sekolah_Asal || '-')],
    ['12.', 'Diterima di sekolah ini', ''], ['', 'a. Di kelas', escapeHtml(siswa.Diterima_Kelas || siswa.Kelas || '-')], ['', 'b. Pada tanggal', escapeHtml(siswa.Tanggal_Diterima || '-')],
    ['13.', 'Nama Orang Tua', ''], ['', 'a. Ayah', escapeHtml(siswa.Nama_Ayah || siswa.Nama_Orang_Tua || '-')], ['', 'b. Ibu', escapeHtml(siswa.Nama_Ibu || '-')],
    ['14.', 'Alamat Orang Tua', escapeHtml(siswa.Alamat_Wali || siswa.Alamat || '-')], ['15.', 'Pekerjaan Orang Tua', ''],
    ['', 'a. Ayah', escapeHtml(siswa.Pekerjaan_Ayah || '-')], ['', 'b. Ibu', escapeHtml(siswa.Pekerjaan_Ibu || '-')],
    ['16.', 'Nama Wali Siswa', escapeHtml(siswa.Nama_Wali || '-')], ['', 'Pekerjaan Wali', escapeHtml(siswa.Pekerjaan_Wali || '-')], ['', 'Alamat Wali Siswa', escapeHtml(siswa.Alamat_Wali || '-')]
  ];
  const trHtml = rowsIdentitas.map(r => `<tr><td style="width:26px;padding:1.8px 4px;vertical-align:top;">${r[0]}</td><td style="width:185px;padding:1.8px 4px;vertical-align:top;${r[0] === '' ? 'padding-left:14px;' : ''}">${r[1]}</td><td style="width:10px;padding:1.8px 2px;vertical-align:top;">${r[2] ? ':' : ''}</td><td style="padding:1.8px 4px;vertical-align:top;">${r[2]}</td></tr>`).join('');
  return `
    <div class="rapor-sheet ${sizeClass}">
      <div>
        ${buildKopMadrasah(p)}
        <div style="text-align:center;font-weight:800;font-size:12.5px;margin:7px 0 9px 0;">IDENTITAS PESERTA DIDIK</div>
        <table style="width:100%;border-collapse:collapse;font-size:10px;">${trHtml}</table>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:14px;">
          <div style="width:54px;height:70px;border:1px solid #334155;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;color:#334155;">Foto<br>3x4</div>
          <div style="width:225px;text-align:center;font-size:10px;">
            <div>${escapeHtml(p.Tanggal_Rapor || 'Garut, 14 Juli 2025')}</div>
            <div style="font-weight:600;">Kepala Madrasah</div><div style="height:44px;"></div>
            <div style="font-weight:700;text-decoration:underline;">${escapeHtml(p.Nama_Kamad || 'Diki Al-Amin Darussalam, S.Pd.')}</div>
            <div>NIP. ${escapeHtml(p.NIP_Kamad || '')}</div>
          </div>
        </div>
      </div>
      ${buildFooterRapor(siswa, 'Halaman 1')}
    </div>
  `;
}

function buildDokumen3Nilai(siswa, p, sizeClass) {
  const wali = APP_DATA.users.find(u => u.Role === 'Wali Kelas' && String(u.Kelas_Binaan) === String(siswa.Kelas)) || {};
  return `
    <div class="rapor-sheet ${sizeClass}">
      <div>
        ${buildKopMadrasah(p)}
        ${buildHeaderSingkatSiswa(siswa, p)}
        <div style="text-align:center;font-weight:800;font-size:12px;margin:6px 0;">CAPAIAN HASIL BELAJAR</div>
        <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
          <thead><tr style="font-weight:700;text-align:center;background:#f1f5f9;"><th style="border:1px solid #000;padding:3px;width:30px;"></th><th style="border:1px solid #000;padding:3px;">Mata Pelajaran</th><th style="border:1px solid #000;padding:3px;width:62px;">Nilai Akhir</th></tr></thead>
          <tbody>${buildMapelRows(siswa, false)}</tbody>
        </table>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:12px;font-size:10px;">
          <div style="width:220px;text-align:center;"><div>Mengetahui</div><div style="font-weight:600;">Kepala Madrasah</div><div style="height:42px;"></div><div style="font-weight:700;text-decoration:underline;">${escapeHtml(p.Nama_Kamad || 'Diki Al-Amin Darussalam, S.Pd.')}</div><div>NIP. ${escapeHtml(p.NIP_Kamad || '')}</div></div>
          <div style="width:210px;text-align:center;"><div>${escapeHtml(p.Tanggal_Rapor || 'Garut, 20 Desember 2025')}</div><div style="font-weight:600;">Wali Kelas</div><div style="height:42px;"></div><div style="font-weight:700;text-decoration:underline;">${escapeHtml(wali.Nama_Lengkap || '-')}</div><div>NIP. ${escapeHtml(wali.NIP || '-')}</div></div>
        </div>
      </div>
      ${buildFooterRapor(siswa, 'Halaman 1')}
    </div>
  `;
}

function estimateCapaianRowHeight(entry, isF4) {
  if (entry.type === 'group') return 20;
  if (entry.type === 'parent') return 19;
  const textLen = Number(entry.textLen || 0);
  const lines = Math.max(1, Math.ceil(textLen / 88));
  const rowBase = isF4 ? 14 : 13.5;
  const lineStep = isF4 ? 11.5 : 11;
  return rowBase + ((lines - 1) * lineStep);
}

function buildCapaianRowsChunked(siswa, sizeClass) {
  const mapelList = getMapelForKelas(siswa.Kelas);
  const groups = [...new Set(mapelList.map(m => m.Kelompok || 'Kelompok Mata Pelajaran Umum'))];
  const cellPad = '2.5px 5px';
  const entries = [];
  let totalNilai = 0;

  groups.forEach(klp => {
    const items = mapelList.filter(m => (m.Kelompok || 'Kelompok Mata Pelajaran Umum') === klp);
    if (!items.length) return;
    entries.push({ type: 'group', textLen: 0, html: `<tr><td colspan="4" style="border:1px solid #000;padding:3px 6px;font-weight:700;background:#f8fafc;">${escapeHtml(klp)}</td></tr>` });

    const renderedParents = new Set();
    const childCounters = {};
    let nomorUtama = 1;

    items.forEach(m => {
      const induk = String(m.Induk_Mapel || '').trim();
      if (induk && !renderedParents.has(induk)) {
        renderedParents.add(induk);
        childCounters[induk] = 0;
        entries.push({ type: 'parent', textLen: 0, html: `<tr><td style="border:1px solid #000;padding:${cellPad};text-align:center;">${nomorUtama++}</td><td style="border:1px solid #000;padding:${cellPad};font-weight:600;">${escapeHtml(induk)}</td><td style="border:1px solid #000;padding:${cellPad};"></td><td style="border:1px solid #000;padding:${cellPad};"></td></tr>` });
      }
      const nObj = APP_DATA.nilai.find(item => String(item.NIS) === String(siswa.NIS) && String(item.Kode_Mapel) === String(m.Kode_Mapel)) || {};
      const numVal = nObj.Nilai_Akhir !== '' && nObj.Nilai_Akhir !== undefined && !isNaN(Number(nObj.Nilai_Akhir)) ? Number(nObj.Nilai_Akhir) : null;
      if (numVal !== null) totalNilai += numVal;

      let noCell = '', labelMapel = escapeHtml(m.Nama_Mapel), padLeft = '';
      if (induk) {
        const huruf = String.fromCharCode(65 + (childCounters[induk] || 0));
        childCounters[induk] = (childCounters[induk] || 0) + 1;
        labelMapel = `${huruf}. ${escapeHtml(m.Nama_Mapel)}`;
        padLeft = 'padding-left:14px;';
      } else { noCell = `${nomorUtama++}`; }

      const capText = String(nObj.Capaian_Kompetensi || '');
      entries.push({
        type: 'item', textLen: capText.length,
        html: `<tr><td style="border:1px solid #000;padding:${cellPad};text-align:center;">${noCell}</td><td style="border:1px solid #000;padding:${cellPad};${padLeft}">${labelMapel}</td><td style="border:1px solid #000;padding:${cellPad};text-align:center;font-weight:600;width:56px;">${numVal !== null ? numVal : ''}</td><td style="border:1px solid #000;padding:${cellPad};font-size:9px;line-height:1.2;">${escapeHtml(capText)}</td></tr>`
      });
    });
  });

  const isF4 = String(sizeClass || '').toLowerCase().includes('f4');
  const maxPage1TableHeight = isF4 ? 830 : 740;
  let accHeight = 0, splitIdx = 0;
  for (let i = 0; i < entries.length; i++) {
    const h = estimateCapaianRowHeight(entries[i], isF4);
    if (accHeight + h > maxPage1TableHeight && splitIdx > 0) break;
    accHeight += h;
    splitIdx = i + 1;
  }
  while (splitIdx > 1 && splitIdx < entries.length && (entries[splitIdx - 1].type === 'group' || entries[splitIdx - 1].type === 'parent')) splitIdx--;

  return {
    page1Html: entries.slice(0, splitIdx).map(e => e.html).join(''),
    page2Html: entries.slice(splitIdx).map(e => e.html).join('') + `<tr><td colspan="2" style="border:1px solid #000;padding:3px 6px;font-weight:700;">Jumlah</td><td style="border:1px solid #000;padding:3px 6px;text-align:center;font-weight:700;">${totalNilai}</td><td style="border:1px solid #000;padding:3px 6px;"></td></tr>`
  };
}

function buildDokumen4Capaian(siswa, p, sizeClass) {
  const { page1Html, page2Html } = buildCapaianRowsChunked(siswa, sizeClass);
  const tableHead = `<thead><tr style="font-weight:700;text-align:center;background:#f1f5f9;"><th style="border:1px solid #000;padding:3px;width:30px;"></th><th style="border:1px solid #000;padding:3px;width:185px;">Mata Pelajaran</th><th style="border:1px solid #000;padding:3px;width:56px;">Nilai Akhir</th><th style="border:1px solid #000;padding:3px;">Capaian Kompetensi</th></tr></thead>`;
  return `
    <div class="rapor-sheet ${sizeClass}">
      <div>${buildKopMadrasah(p)}${buildHeaderSingkatSiswa(siswa, p)}<div style="text-align:center;font-weight:800;font-size:12px;margin:6px 0;">CAPAIAN HASIL BELAJAR (CAPAIAN KOMPETENSI)</div><table style="width:100%;border-collapse:collapse;font-size:9.5px;">${tableHead}<tbody>${page1Html}</tbody></table></div>
      ${buildFooterRapor(siswa, 'Halaman 1 (Capaian 1/2)')}
    </div>
    <div class="rapor-sheet ${sizeClass}">
      <div>${buildKopMadrasah(p)}${buildHeaderSingkatSiswa(siswa, p)}<div style="text-align:center;font-weight:800;font-size:12px;margin:6px 0;">CAPAIAN HASIL BELAJAR (LANJUTAN)</div><table style="width:100%;border-collapse:collapse;font-size:9.5px;">${tableHead}<tbody>${page2Html}</tbody></table></div>
      ${buildFooterRapor(siswa, 'Halaman 2 (Capaian 2/2)')}
    </div>
  `;
}

function buildDokumen5EkskulAbsen(siswa, p, sizeClass) {
  const wali = APP_DATA.users.find(u => u.Role === 'Wali Kelas' && String(u.Kelas_Binaan) === String(siswa.Kelas)) || {};
  const ab = APP_DATA.absensi.find(a => String(a.NIS) === String(siswa.NIS)) || { Sakit: 0, Izin: 0, Alpha: 0, Catatan_Wali: '', Tanggapan_Ortu: '' };
  const ekskuls = APP_DATA.ekskul.filter(e => String(e.NIS) === String(siswa.NIS));
  const prestasis = (APP_DATA.prestasi || []).filter(pr => String(pr.NIS) === String(siswa.NIS));

  const ekskulRows = [0, 1].map(idx => {
    const item = ekskuls[idx] || {};
    return `<tr><td style="border:1px solid #000;padding:3.5px 6px;text-align:center;width:34px;">${idx + 1}</td><td style="border:1px solid #000;padding:3.5px 6px;width:210px;">${escapeHtml(item.Nama_Ekskul || '')}</td><td style="border:1px solid #000;padding:3.5px 6px;text-align:center;width:100px;">${escapeHtml(item.Predikat || '')}</td><td style="border:1px solid #000;padding:3.5px 6px;">${escapeHtml(item.Keterangan || '')}</td></tr>`;
  }).join('');

  const prestasiRows = [0, 1, 2].map(idx => {
    const item = prestasis[idx] || {};
    return `<tr><td style="border:1px solid #000;padding:3.5px 6px;text-align:center;width:34px;">${idx + 1}</td><td style="border:1px solid #000;padding:3.5px 6px;width:220px;">${escapeHtml(item.Jenis_Prestasi || '')}</td><td style="border:1px solid #000;padding:3.5px 6px;">${escapeHtml(item.Keterangan || '')}</td></tr>`;
  }).join('');

  return `
    <div class="rapor-sheet ${sizeClass}">
      <div>
        <div style="font-weight:700;font-size:10.5px;margin-bottom:3px;">Ekstrakurikuler</div>
        <table style="width:100%;border-collapse:collapse;font-size:9.5px;margin-bottom:9px;"><thead><tr style="font-weight:700;text-align:center;background:#f1f5f9;"><th style="border:1px solid #000;padding:3px;">No</th><th style="border:1px solid #000;padding:3px;">Kegiatan Ekstrakurikuler</th><th style="border:1px solid #000;padding:3px;">Nilai</th><th style="border:1px solid #000;padding:3px;">Keterangan</th></tr></thead><tbody>${ekskulRows}</tbody></table>
        <div style="font-weight:700;font-size:10.5px;margin-bottom:3px;">Prestasi</div>
        <table style="width:100%;border-collapse:collapse;font-size:9.5px;margin-bottom:9px;"><thead><tr style="font-weight:700;text-align:center;background:#f1f5f9;"><th style="border:1px solid #000;padding:3px;">No</th><th style="border:1px solid #000;padding:3px;">Jenis Prestasi</th><th style="border:1px solid #000;padding:3px;">Keterangan</th></tr></thead><tbody>${prestasiRows}</tbody></table>
        <div style="font-weight:700;font-size:10.5px;margin-bottom:3px;">Ketidakhadiran</div>
        <table style="width:100%;border-collapse:collapse;font-size:9.5px;margin-bottom:9px;">
          <tr><td style="border:1px solid #000;padding:3px 6px;width:240px;">Sakit</td><td style="border:1px solid #000;padding:3px 6px;text-align:center;width:120px;">${escapeHtml(ab.Sakit ?? 0)}</td><td style="border:1px solid #000;padding:3px 6px;">Hari</td></tr>
          <tr><td style="border:1px solid #000;padding:3px 6px;">Izin</td><td style="border:1px solid #000;padding:3px 6px;text-align:center;">${escapeHtml(ab.Izin ?? 0)}</td><td style="border:1px solid #000;padding:3px 6px;">Hari</td></tr>
          <tr><td style="border:1px solid #000;padding:3px 6px;">Alpa</td><td style="border:1px solid #000;padding:3px 6px;text-align:center;">${escapeHtml(ab.Alpha ?? 0)}</td><td style="border:1px solid #000;padding:3px 6px;">Hari</td></tr>
        </table>
        <div style="font-weight:700;font-size:10.5px;margin-bottom:3px;">Catatan Wali Kelas</div>
        <div style="border:1px solid #000;padding:5px 7px;min-height:34px;font-size:9.5px;margin-bottom:9px;">${escapeHtml(ab.Catatan_Wali || '')}</div>
        <div style="font-weight:700;font-size:10.5px;margin-bottom:3px;">Tanggapan Orang Tua/Wali</div>
        <div style="border:1px solid #000;padding:5px 7px;min-height:34px;font-size:9.5px;margin-bottom:12px;">${escapeHtml(ab.Tanggapan_Ortu || '')}</div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;font-size:10px;">
          <div style="width:210px;text-align:center;"><div>Orang Tua/Wali</div><div style="height:46px;"></div><div style="font-weight:600;letter-spacing:0.5px;">................................................</div></div>
          <div style="width:220px;text-align:center;"><div>${escapeHtml(p.Tanggal_Rapor || 'Garut, 20 Desember 2025')}</div><div style="font-weight:600;">Wali Kelas</div><div style="height:38px;"></div><div style="font-weight:700;text-decoration:underline;">${escapeHtml(wali.Nama_Lengkap || '-')}</div><div>NIP. ${escapeHtml(wali.NIP || '-')}</div></div>
        </div>
        <div style="text-align:center;margin-top:8px;font-size:10px;"><div style="width:230px;margin:0 auto;"><div>Mengetahui</div><div style="font-weight:600;">Kepala Madrasah</div><div style="height:38px;"></div><div style="font-weight:700;text-decoration:underline;">${escapeHtml(p.Nama_Kamad || 'Diki Al-Amin Darussalam, S.Pd.')}</div><div>NIP. ${escapeHtml(p.NIP_Kamad || '')}</div></div></div>
      </div>
      ${buildFooterRapor(siswa, 'Halaman 2')}
    </div>
  `;
}

function buildAll5DocumentsForSiswa(siswa, mode) {
  const p = APP_DATA.profil || {};
  const sizeClass = document.getElementById('paper-size-select').value === 'F4' ? 'paper-f4' : 'paper-a4';
  const docs = [];
  if (mode === 'ALL_5' || mode === 'COVER') docs.push(buildDokumen1Sampul(siswa, p, sizeClass));
  if (mode === 'ALL_5' || mode === 'IDENTITAS') docs.push(buildDokumen2Identitas(siswa, p, sizeClass));
  if (mode === 'ALL_5' || mode === 'NILAI') docs.push(buildDokumen3Nilai(siswa, p, sizeClass));
  if (mode === 'ALL_5' || mode === 'CAPAIAN') docs.push(buildDokumen4Capaian(siswa, p, sizeClass));
  if (mode === 'ALL_5' || mode === 'EKSKUL_ABSEN') docs.push(buildDokumen5EkskulAbsen(siswa, p, sizeClass));
  return docs.join('');
}

function renderPreviewRapor(force = false) {
  const val = document.getElementById('select-siswa-cetak').value;
  const size = document.getElementById('paper-size-select').value;
  const mode = document.getElementById('doc-mode-cetak').value;
  const kls = CURRENT_USER.role === 'Wali Kelas' ? CURRENT_USER.kelas : document.getElementById('filter-kelas-cetak').value;
  const key = `${kls}|${val}|${size}|${mode}`;
  if (!force && cetakRenderedForKey === key) return;

  const container = document.getElementById('print-container');
  container.classList.remove('sertifikat-mode');
  if (val === 'ALL_CLASS') {
    container.innerHTML = APP_DATA.siswa.filter(s => s.Kelas === kls).map(s => buildAll5DocumentsForSiswa(s, mode)).join('');
  } else {
    const siswa = APP_DATA.siswa.find(s => String(s.NIS) === String(val));
    container.innerHTML = siswa ? buildAll5DocumentsForSiswa(siswa, mode) : '<p class="text-center text-slate-400 py-8 text-sm">Pilih siswa untuk melihat dokumen rapor.</p>';
  }
  cetakRenderedForKey = key;
}

function cetakRaporBiasa() {
  const container = document.getElementById('print-container');
  container.classList.remove('sertifikat-mode');
  changePaperSize();
  renderPreviewRapor(true);
  window.print();
}
