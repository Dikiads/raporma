function getTop3SiswaByKelas(kelas) {
  const targetKelas = String(kelas || '').trim();
  const siswaKelas = APP_DATA.siswa.filter(s => String(s.Kelas || '').trim() === targetKelas);
  const mapelKelas = getMapelForKelas(targetKelas);
  const validKodeSet = new Set(mapelKelas.map(m => String(m.Kode_Mapel).trim()));

  const ranked = siswaKelas.map(s => {
    const nilaiSiswa = APP_DATA.nilai.filter(n =>
      String(n.NIS).trim() === String(s.NIS).trim() &&
      (!validKodeSet.size || validKodeSet.has(String(n.Kode_Mapel).trim()))
    );
    let total = 0, count = 0;
    nilaiSiswa.forEach(n => {
      const val = Number(n.Nilai_Akhir);
      if (n.Nilai_Akhir !== '' && n.Nilai_Akhir !== undefined && !isNaN(val)) {
        total += val;
        count++;
      }
    });
    return { siswa: s, total, count, avg: count > 0 ? total / count : 0 };
  });

  ranked.sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.avg !== a.avg) return b.avg - a.avg;
    return String(a.siswa.Nama_Siswa || '').localeCompare(String(b.siswa.Nama_Siswa || ''), 'id');
  });

  return ranked.slice(0, 3).map((item, idx) => ({
    ...item,
    peringkat: idx + 1,
    labelPeringkat: idx === 0 ? 'PERINGKAT 1 (TERBAIK I)' : idx === 1 ? 'PERINGKAT 2 (TERBAIK II)' : 'PERINGKAT 3 (TERBAIK III)'
  }));
}

function buildSertifikatPeringkat(item, p) {
  const siswa = item.siswa || {};
  const wali = APP_DATA.users.find(u => u.Role === 'Wali Kelas' && String(u.Kelas_Binaan) === String(siswa.Kelas)) || {};
  const logoKemenag = p.Logo_Kemenag_URL ? `<img src="${escapeHtml(p.Logo_Kemenag_URL)}" alt="Logo Kemenag" style="height:46px;object-fit:contain;">` : '';
  const logoMadrasah = p.Logo_URL ? `<img src="${escapeHtml(p.Logo_URL)}" alt="Logo Madrasah" style="height:46px;object-fit:contain;">` : '';

  return `
    <div class="sertifikat-sheet">
      <div style="position:absolute;inset:0;background-image:linear-gradient(to right,rgba(148,163,184,0.12) 1px,transparent 1px),linear-gradient(to bottom,rgba(148,163,184,0.12) 1px,transparent 1px);background-size:26px 26px;"></div>
      <div style="position:absolute;inset:10mm;border:3px solid #d4af37;pointer-events:none;"></div>
      <div style="position:absolute;inset:12.5mm;border:1px solid #0f766e;pointer-events:none;"></div>

      <div style="position:absolute;top:0;left:28mm;width:36mm;text-align:center;z-index:2;">
        <div style="height:34mm;display:flex;justify-content:center;gap:4px;">
          <div style="width:12mm;background:linear-gradient(180deg,#0f172a,#334155);clip-path:polygon(0 0,100% 0,100% 82%,50% 100%,0 82%);"></div>
          <div style="width:12mm;background:linear-gradient(180deg,#eab308,#a16207);clip-path:polygon(0 0,100% 0,100% 82%,50% 100%,0 82%);"></div>
        </div>
        <div style="width:28mm;height:28mm;margin:-6mm auto 0 auto;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fef08a,#eab308 55%,#854d0e 100%);border:3px solid #fde047;box-shadow:0 6px 14px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;color:#422006;font-weight:900;font-size:15px;">#${item.peringkat}</div>
      </div>

      <svg viewBox="0 0 1200 220" preserveAspectRatio="none" style="position:absolute;bottom:0;left:0;width:100%;height:42mm;z-index:1;">
        <path d="M0,120 Q360,215 760,115 T1200,145 L1200,220 L0,220 Z" fill="#064e3b" opacity="0.95"></path>
        <path d="M0,150 Q420,65 820,165 T1200,110 L1200,220 L0,220 Z" fill="#0f766e" opacity="0.72"></path>
        <path d="M0,105 Q360,200 760,100 T1200,130" fill="none" stroke="#eab308" stroke-width="10"></path>
      </svg>

      <div style="position:relative;z-index:3;height:100%;padding:16mm 24mm 24mm 24mm;display:flex;flex-direction:column;justify-content:space-between;text-align:center;">
        <div style="display:flex;align-items:center;justify-content:center;gap:16px;">
          ${logoKemenag}
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;color:#0f766e;text-transform:uppercase;">Kementerian Agama Republik Indonesia</div>
            <div style="font-size:16px;font-weight:800;color:#0f172a;text-transform:uppercase;">${escapeHtml(p.Nama_Madrasah || 'MAS AULIA DARUSSALAM')}</div>
          </div>
          ${logoMadrasah}
        </div>

        <div>
          <div style="font-size:44px;font-weight:900;color:#0f4c81;letter-spacing:1px;line-height:1.05;">Sertifikat</div>
          <div style="display:inline-block;margin:8px auto 12px auto;padding:5px 24px;border-radius:999px;background:#0f4c81;color:#ffffff;font-style:italic;font-weight:600;font-size:14px;">Diberikan Kepada</div>
          <div style="font-size:30px;font-weight:900;color:#854d0e;text-transform:uppercase;letter-spacing:1px;border-bottom:2px solid #eab308;display:inline-block;padding:0 18px 4px 18px;">${escapeHtml(siswa.Nama_Siswa || '-')}</div>
          <div style="margin-top:10px;font-size:15px;font-weight:800;color:#065f46;letter-spacing:0.8px;">${escapeHtml(item.labelPeringkat)}</div>
          <div style="margin-top:6px;font-size:13px;color:#334155;max-width:680px;margin-left:auto;margin-right:auto;line-height:1.5;">
            Atas prestasi akademik terbaik di <strong>Kelas ${escapeHtml(siswa.Kelas || '-')}</strong>
            (NISN: ${escapeHtml(siswa.NISN || '-')}) dengan jumlah nilai <strong>${item.total}</strong>
            (rata-rata <strong>${item.avg.toFixed(2)}</strong>) pada Semester ${escapeHtml(p.Semester || 'Ganjil')} Tahun Pelajaran ${escapeHtml(p.Tahun_Pelajaran || '2026/2027')}.
          </div>
        </div>

        <div style="display:flex;justify-content:space-around;align-items:flex-end;padding-bottom:6px;color:#0f172a;font-size:12px;">
          <div style="width:230px;"><div style="margin-bottom:44px;">Kepala Madrasah</div><div style="font-weight:700;text-decoration:underline;">${escapeHtml(p.Nama_Kamad || 'Kepala Madrasah')}</div><div style="font-size:11px;color:#475569;">NIP. ${escapeHtml(p.NIP_Kamad || '-')}</div></div>
          <div style="width:230px;"><div style="margin-bottom:4px;font-size:11px;color:#334155;">${escapeHtml(p.Tanggal_Rapor || 'Garut, 20 Desember 2026')}</div><div style="margin-bottom:30px;">Wali Kelas ${escapeHtml(siswa.Kelas || '')}</div><div style="font-weight:700;text-decoration:underline;">${escapeHtml(wali.Nama_Lengkap || '-')}</div><div style="font-size:11px;color:#475569;">NIP. ${escapeHtml(wali.NIP || '-')}</div></div>
        </div>
      </div>
    </div>
  `;
}

function renderSertifikatKelas(kelasTarget) {
  const kls = kelasTarget || (CURRENT_USER.role === 'Wali Kelas' ? CURRENT_USER.kelas : document.getElementById('filter-kelas-cetak').value);
  const top3 = getTop3SiswaByKelas(kls);
  const container = document.getElementById('print-container');
  if (!top3.length) {
    container.innerHTML = `<p class="text-center text-slate-400 py-8 text-sm">Belum ada data nilai untuk kelas ${escapeHtml(kls)}.</p>`;
    return;
  }
  container.classList.add('sertifikat-mode');
  container.innerHTML = top3.map(item => buildSertifikatPeringkat(item, APP_DATA.profil || {})).join('');
}

function cetakSertifikatTop3() {
  renderSertifikatKelas();
  const styleEl = document.getElementById('dynamic-page-style');
  const prevCss = styleEl.innerHTML;
  styleEl.innerHTML = `@page { size: A4 landscape; margin: 0; }`;
  const cleanup = () => {
    styleEl.innerHTML = prevCss;
    document.getElementById('print-container').classList.remove('sertifikat-mode');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}
