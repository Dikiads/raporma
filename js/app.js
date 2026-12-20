function showLoginScreen() {
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('main-app').style.display = 'none';
}

function showMainApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('main-app').style.display = 'flex';
}

(function initSession() {
  const savedUser = localStorage.getItem(SESSION_KEY);
  if (savedUser) {
    try {
      CURRENT_USER = JSON.parse(savedUser);
      showMainApp();
      setupUIByRole();
      const cachedRaw = sessionStorage.getItem(`${DATA_CACHE_KEY}_${CURRENT_USER.username}`);
      if (cachedRaw) {
        const cachedData = JSON.parse(cachedRaw);
        if (cachedData && cachedData.status) {
          APP_DATA = cachedData;
          applyAllRenders();
          loadAllData(false);
          return;
        }
      }
      loadAllData(true);
      return;
    } catch (e) {
      localStorage.removeItem(SESSION_KEY);
    }
  }
  showLoginScreen();
})();

document.getElementById('form-login').addEventListener('submit', async function(e) {
  e.preventDefault();
  Swal.fire({ title: 'Memverifikasi...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  try {
    const res = await callGasApi('loginUser', {
      username: document.getElementById('login-user').value.trim(),
      password: document.getElementById('login-pass').value
    });
    Swal.close();
    if (!res.status) return Swal.fire('Gagal', res.message, 'error');
    CURRENT_USER = res.user;
    localStorage.setItem(SESSION_KEY, JSON.stringify(CURRENT_USER));
    showMainApp();
    setupUIByRole();
    loadAllData(true);
  } catch (err) {
    Swal.fire('Koneksi Gagal', 'Pastikan GAS_API_URL sudah diisi.', 'error');
  }
});

function logout() {
  if (CURRENT_USER) sessionStorage.removeItem(`${DATA_CACHE_KEY}_${CURRENT_USER.username}`);
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem('erapor_active_tab');
  location.reload();
}

function setupUIByRole() {
  const kelasText = CURRENT_USER.role === 'Wali Kelas' ? `Kelas ${CURRENT_USER.kelas}` : 'Semua Kelas';
  document.getElementById('user-name-desktop').innerText = CURRENT_USER.nama;
  document.getElementById('user-role-desktop').innerText = CURRENT_USER.role;
  document.getElementById('user-kelas-desktop').innerText = kelasText;
  document.getElementById('user-sub-mobile').innerText = `${CURRENT_USER.role} • ${kelasText}`;

  MENUS_LIST = [
    { id: 'sec-dashboard', icon: 'fa-gauge-high', label: 'Dashboard', short: 'Beranda' },
    { id: 'sec-siswa', icon: 'fa-users', label: 'Data Siswa', short: 'Siswa' },
    { id: 'sec-mapel', icon: 'fa-book', label: 'Mapel Per Kelas', short: 'Mapel' }
  ];

  if (CURRENT_USER.role === 'Wali Kelas') {
    MENUS_LIST.push(
      { id: 'sec-nilai', icon: 'fa-pen-to-square', label: 'Input Nilai', short: 'Nilai' },
      { id: 'sec-absensi', icon: 'fa-calendar-check', label: 'Absensi & Catatan', short: 'Absen' },
      { id: 'sec-ekskul', icon: 'fa-trophy', label: 'Ekskul & Prestasi', short: 'Ekskul' },
      { id: 'sec-cetak', icon: 'fa-print', label: 'Cetak Rapor', short: 'Cetak' }
    );
  } else {
    document.getElementById('toolbar-siswa-wali').style.display = 'none';
    document.getElementById('filter-kelas-cetak').classList.remove('hidden');
    MENUS_LIST.push(
      { id: 'sec-cetak', icon: 'fa-print', label: 'Lihat & Cetak Rapor', short: 'Cetak' },
      { id: 'sec-manajemen-kelas', icon: 'fa-folder-tree', label: 'Kelas & Wali Kelas', short: 'Kelas' },
      { id: 'sec-profil', icon: 'fa-school', label: 'Profil & Gambar', short: 'Profil' }
    );
  }

  document.getElementById('sidebar-menu').innerHTML = MENUS_LIST.map(m => `
    <button data-sec="${escapeHtml(m.id)}" onclick="switchTab('${escapeHtml(m.id)}')" class="nav-btn w-full text-left px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-slate-300 hover:bg-slate-800 hover:text-gold transition cursor-pointer">
      <i class="fa-solid ${escapeHtml(m.icon)} w-5 text-center text-xs"></i><span>${escapeHtml(m.label)}</span>
    </button>
  `).join('');

  const primaryMobile = MENUS_LIST.slice(0, 4);
  const extraMobile = MENUS_LIST.slice(4);
  document.getElementById('bottom-nav-items').innerHTML = primaryMobile.map(m => `
    <button data-sec="${escapeHtml(m.id)}" onclick="switchTab('${escapeHtml(m.id)}')" class="bnav-btn flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-navy transition cursor-pointer">
      <i class="fa-solid ${escapeHtml(m.icon)} text-sm"></i><span class="text-[10px] font-semibold">${escapeHtml(m.short)}</span>
    </button>
  `).join('') + (extraMobile.length > 0 ? `
    <button onclick="openMobileMore()" class="bnav-more flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-navy transition cursor-pointer">
      <i class="fa-solid fa-ellipsis text-sm"></i><span class="text-[10px] font-semibold">Lainnya</span>
    </button>
  ` : `
    <button onclick="loadAllData(true)" class="flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-navy transition cursor-pointer">
      <i class="fa-solid fa-rotate text-sm"></i><span class="text-[10px] font-semibold">Sync</span>
    </button>
  `);

  if (extraMobile.length > 0) {
    document.getElementById('mobile-more-list').innerHTML = extraMobile.map(m => `
      <button data-sec="${escapeHtml(m.id)}" onclick="switchTab('${escapeHtml(m.id)}'); closeMobileMore();" class="w-full text-left px-3.5 py-3 rounded-xl flex items-center gap-3 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer">
        <i class="fa-solid ${escapeHtml(m.icon)} w-5 text-center text-navy"></i><span>${escapeHtml(m.label)}</span>
      </button>
    `).join('');
  }

  const lastTab = localStorage.getItem('erapor_active_tab') || 'sec-dashboard';
  switchTab(MENUS_LIST.some(m => m.id === lastTab) ? lastTab : 'sec-dashboard');
}

function openMobileMore() { document.getElementById('mobile-more-drawer').style.display = 'flex'; }
function closeMobileMore() { document.getElementById('mobile-more-drawer').style.display = 'none'; }

function switchTab(sectionId) {
  document.querySelectorAll('.app-section').forEach(s => s.classList.add('hidden'));
  const target = document.getElementById(sectionId);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(b => {
    const active = b.dataset.sec === sectionId;
    b.classList.toggle('bg-slate-800', active);
    b.classList.toggle('text-gold', active);
    b.classList.toggle('font-semibold', active);
  });
  document.querySelectorAll('.bnav-btn').forEach(b => {
    const active = b.dataset.sec === sectionId;
    b.classList.toggle('text-navy', active);
    b.classList.toggle('font-bold', active);
    b.classList.toggle('text-slate-400', !active);
  });

  localStorage.setItem('erapor_active_tab', sectionId);
  if (sectionId === 'sec-cetak') renderPreviewRapor(true);
}

function applyAllRenders() {
  if (APP_DATA.classSheetUrl) {
    const btnSheet = document.getElementById('btn-open-sheet');
    btnSheet.href = APP_DATA.classSheetUrl;
    btnSheet.style.display = 'inline-flex';
  }
  renderDashboard();
  renderSiswa();
  setupFilterMapelKelas();
  renderMapel();
  setupInputNilai();
  renderAbsensi();
  renderEkskul();
  setupCetakRapor();
  renderManajemenKelas();
  populateProfilForm();
  if (!document.getElementById('sec-cetak').classList.contains('hidden')) renderPreviewRapor(true);
}

async function loadAllData(showLoading = true) {
  if (showLoading) Swal.fire({ title: 'Sinkronisasi...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  try {
    const data = await callGasApi('getInitialData', { role: CURRENT_USER.role, kelas: CURRENT_USER.kelas });
    if (showLoading) Swal.close();
    if (!data.status) { if (showLoading) Swal.fire('Error', data.message, 'error'); return; }
    APP_DATA = data;
    cetakRenderedForKey = '';
    try { sessionStorage.setItem(`${DATA_CACHE_KEY}_${CURRENT_USER.username}`, JSON.stringify(data)); } catch (e) {}
    applyAllRenders();
  } catch (err) {
    if (showLoading) Swal.fire('Error', 'Gagal memuat data dari server.', 'error');
  }
}

function renderDashboard() {
  document.getElementById('stat-siswa').innerText = APP_DATA.siswa.length;
  const activeMapelList = CURRENT_USER.role === 'Wali Kelas' ? getMapelForKelas(CURRENT_USER.kelas) : APP_DATA.mapel;
  document.getElementById('stat-mapel').innerText = activeMapelList.length;
  document.getElementById('stat-nilai').innerText = APP_DATA.nilai.length;
  document.getElementById('stat-tapel').innerText = `${APP_DATA.profil.Tahun_Pelajaran || '-'} (${APP_DATA.profil.Semester || '-'})`;

  const kelasShow = CURRENT_USER.role === 'Wali Kelas'
    ? APP_DATA.kelasDB.filter(k => String(k.Nama_Kelas) === String(CURRENT_USER.kelas))
    : APP_DATA.kelasDB;

  document.getElementById('tbody-progres').innerHTML = kelasShow.map(k => {
    const jmlSiswa = APP_DATA.siswa.filter(s => s.Kelas === k.Nama_Kelas).length;
    const jmlMapelKelas = getMapelForKelas(k.Nama_Kelas).length;
    const target = jmlSiswa * jmlMapelKelas;
    const masuk = APP_DATA.nilai.filter(n => n.Kelas === k.Nama_Kelas && n.Nilai_Akhir !== '').length;
    const persen = target > 0 ? Math.round((masuk / target) * 100) : 0;
    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3 font-bold text-navy">${escapeHtml(k.Nama_Kelas)}</td>
        <td class="p-3"><a href="${escapeHtml(k.Spreadsheet_URL)}" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline font-medium inline-flex items-center gap-1"><i class="fa-solid fa-arrow-up-right-from-square text-xs"></i>Sheets</a></td>
        <td class="p-3">${jmlSiswa}</td><td class="p-3">${masuk}/${target}</td>
        <td class="p-3"><div class="w-full bg-slate-100 rounded-full h-2 mb-1"><div class="bg-emerald-500 h-2 rounded-full" style="width:${persen}%"></div></div><span class="text-[11px] font-bold text-slate-600">${persen}%</span></td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada kelas</td></tr>';
}

async function downloadTemplateSiswa() {
  const XLSX = await ensureXLSX();
  const sample = [{ NIS: '131232050116160008', NISN: '3104668959', Nama_Siswa: 'HANAPI', Jenis_Kelamin: 'Laki-laki', Tempat_Tanggal_Lahir: 'GARUT, 31 Januari 2007', Agama: 'Islam', Status_Keluarga: 'Anak Kandung', Anak_Ke: '0', Alamat: 'Kp. Kubang Angsana RT/RW 005/002 Desa Sukamulya, Kec. PAKENJENG', No_HP: '0', Sekolah_Asal: 'MTs Aulia Darussalam', Diterima_Kelas: 'X', Tanggal_Diterima: '14 Juli 2025', Nama_Ayah: 'UNDANG', Nama_Ibu: 'ENUR', Pekerjaan_Ayah: 'Buruh', Pekerjaan_Ibu: '-', Nama_Wali: '-', Pekerjaan_Wali: '-', Alamat_Wali: '-' }];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data_Siswa');
  XLSX.writeFile(wb, `Template_Data_Siswa_${CURRENT_USER.kelas}.xlsx`);
}

async function handleUploadSiswaExcel(e) {
  const file = e.target.files[0];
  if (!file) return;
  const XLSX = await ensureXLSX();
  const reader = new FileReader();
  reader.onload = function(evt) {
    const workbook = XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    if (!rows.length) { e.target.value = ''; return Swal.fire('Kosong', 'File Excel tidak berisi data.', 'warning'); }
    Swal.fire({ title: `Import ${rows.length} Siswa?`, text: `Simpan ke Kelas ${CURRENT_USER.kelas}`, icon: 'question', showCancelButton: true, confirmButtonText: 'Import' }).then(async res => {
      if (res.isConfirmed) {
        Swal.fire({ title: 'Mengimport...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        const r = await callGasApi('saveBatchSiswa', { kelas: CURRENT_USER.kelas, listSiswa: rows });
        Swal.fire('Berhasil', r.message, 'success');
        loadAllData(true);
      }
      e.target.value = '';
    });
  };
  reader.readAsArrayBuffer(file);
}

function renderSiswa() {
  const isWali = CURRENT_USER.role === 'Wali Kelas';
  document.getElementById('tbody-siswa').innerHTML = APP_DATA.siswa.map((s, idx) => `
    <tr class="hover:bg-slate-50">
      <td class="p-3 font-mono text-xs">${escapeHtml(s.NIS)} / ${escapeHtml(s.NISN)}</td>
      <td class="p-3 font-semibold text-navy">${escapeHtml(s.Nama_Siswa)}</td>
      <td class="p-3">${escapeHtml(s.Jenis_Kelamin)}</td>
      <td class="p-3"><span class="px-2 py-0.5 bg-slate-100 rounded-md text-xs font-bold">${escapeHtml(s.Kelas)}</span></td>
      <td class="p-3 text-xs">${escapeHtml(s.Tempat_Tanggal_Lahir)}</td>
      <td class="p-3 text-xs">${escapeHtml(s.Nama_Ayah || s.Nama_Orang_Tua || '-')} / ${escapeHtml(s.Nama_Ibu || '-')}</td>
      <td class="p-3 text-center whitespace-nowrap">${isWali ? `<button onclick="editSiswaByIndex(${idx})" class="text-blue-600 hover:text-blue-800 mr-2 cursor-pointer"><i class="fa-solid fa-pen"></i></button><button onclick="hapusSiswa('${escapeHtml(s.NIS)}', '${escapeHtml(s.Kelas)}')" class="text-red-600 hover:text-red-800 cursor-pointer"><i class="fa-solid fa-trash"></i></button>` : '<span class="text-xs text-slate-400">-</span>'}</td>
    </tr>
  `).join('') || '<tr><td colspan="7" class="p-5 text-center text-slate-400">Belum ada data siswa</td></tr>';
}

function openModalSiswa() {
  document.getElementById('form-siswa').reset();
  document.getElementById('s-agama').value = 'Islam';
  document.getElementById('s-status-kel').value = 'Anak Kandung';
  if (CURRENT_USER.role === 'Wali Kelas') {
    document.getElementById('s-kelas').value = CURRENT_USER.kelas;
    document.getElementById('s-kelas').readOnly = true;
  }
  document.getElementById('modal-siswa').style.display = 'flex';
}

function editSiswaByIndex(idx) {
  const s = APP_DATA.siswa[idx]; if (!s) return;
  openModalSiswa();
  ['nis:NIS','nisn:NISN','nama:Nama_Siswa','jk:Jenis_Kelamin','kelas:Kelas','ttl:Tempat_Tanggal_Lahir','agama:Agama','status-kel:Status_Keluarga','anak-ke:Anak_Ke','alamat:Alamat','hp:No_HP','asal:Sekolah_Asal','dit-kelas:Diterima_Kelas','dit-tgl:Tanggal_Diterima','ayah:Nama_Ayah','ibu:Nama_Ibu','kerja-ayah:Pekerjaan_Ayah','kerja-ibu:Pekerjaan_Ibu','wali:Nama_Wali','kerja-wali:Pekerjaan_Wali','alamat-wali:Alamat_Wali'].forEach(pair => {
    const [id, key] = pair.split(':');
    document.getElementById(`s-${id}`).value = s[key] || (key === 'Nama_Ayah' ? s.Nama_Orang_Tua : '') || '';
  });
  document.getElementById('s-alamat-ortu').value = s.Alamat_Wali || s.Alamat || '';
}

document.getElementById('form-siswa').addEventListener('submit', async function(e) {
  e.preventDefault();
  const namaAyah = document.getElementById('s-ayah').value.trim();
  const payload = {
    NIS: document.getElementById('s-nis').value.trim(), NISN: document.getElementById('s-nisn').value.trim(),
    Nama_Siswa: document.getElementById('s-nama').value.trim(), Jenis_Kelamin: document.getElementById('s-jk').value,
    Kelas: document.getElementById('s-kelas').value.trim(), Tempat_Tanggal_Lahir: document.getElementById('s-ttl').value.trim(),
    Agama: document.getElementById('s-agama').value.trim(), Status_Keluarga: document.getElementById('s-status-kel').value.trim(),
    Anak_Ke: document.getElementById('s-anak-ke').value.trim(), Alamat: document.getElementById('s-alamat').value.trim(),
    No_HP: document.getElementById('s-hp').value.trim(), Sekolah_Asal: document.getElementById('s-asal').value.trim(),
    Diterima_Kelas: document.getElementById('s-dit-kelas').value.trim(), Tanggal_Diterima: document.getElementById('s-dit-tgl').value.trim(),
    Nama_Ayah: namaAyah, Nama_Ibu: document.getElementById('s-ibu').value.trim(), Pekerjaan_Ayah: document.getElementById('s-kerja-ayah').value.trim(),
    Pekerjaan_Ibu: document.getElementById('s-kerja-ibu').value.trim(), Nama_Orang_Tua: namaAyah, Nama_Wali: document.getElementById('s-wali').value.trim(),
    Pekerjaan_Wali: document.getElementById('s-kerja-wali').value.trim(), Alamat_Wali: document.getElementById('s-alamat-wali').value.trim() || document.getElementById('s-alamat-ortu').value.trim()
  };
  closeModal('modal-siswa');
  Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('saveSiswa', { data: payload });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  loadAllData(true);
});

function hapusSiswa(nis, kelas) {
  Swal.fire({ title: 'Hapus siswa?', icon: 'warning', showCancelButton: true }).then(async r => {
    if (r.isConfirmed) {
      const res = await callGasApi('deleteSiswa', { nis, kelas });
      Swal.fire(res.status ? 'Terhapus' : 'Gagal', res.message, res.status ? 'success' : 'error');
      loadAllData(true);
    }
  });
}

function setupFilterMapelKelas() {
  const sel = document.getElementById('filter-kelas-mapel');
  const prev = sel.value;
  sel.innerHTML = ['<option value="ALL_VIEW">Semua Kelas & Umum</option>', '<option value="ALL">Umum (ALL)</option>']
    .concat(APP_DATA.kelasDB.map(k => `<option value="${escapeHtml(k.Nama_Kelas)}">Kelas ${escapeHtml(k.Nama_Kelas)}</option>`)).join('');
  if (prev) sel.value = prev;
  else if (CURRENT_USER.role === 'Wali Kelas') sel.value = CURRENT_USER.kelas;
}

function renderMapel() {
  const filterVal = document.getElementById('filter-kelas-mapel').value || 'ALL_VIEW';
  const list = filterVal === 'ALL_VIEW' ? APP_DATA.mapel : APP_DATA.mapel.filter(m => String(m.Kelas || 'ALL').trim() === filterVal);
  document.getElementById('tbody-mapel').innerHTML = list.map(m => {
    const realIdx = APP_DATA.mapel.indexOf(m);
    const klsLabel = String(m.Kelas || 'ALL').trim();
    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3">${escapeHtml(m.Urutan)}</td>
        <td class="p-3"><span class="px-2 py-0.5 rounded-md text-xs font-bold ${klsLabel === 'ALL' ? 'bg-slate-100 text-slate-700' : 'bg-navy text-gold'}">${escapeHtml(klsLabel)}</span></td>
        <td class="p-3 font-mono font-bold text-xs">${escapeHtml(m.Kode_Mapel)}</td>
        <td class="p-3 font-semibold text-navy">${escapeHtml(m.Nama_Mapel)}</td>
        <td class="p-3 text-xs">${escapeHtml(m.Kelompok)}${m.Induk_Mapel ? ` • <span class="text-slate-500">${escapeHtml(m.Induk_Mapel)}</span>` : ''}</td>
        <td class="p-3 text-center whitespace-nowrap">
          <button onclick="editMapelByIndex(${realIdx})" title="Edit Mapel" class="text-blue-600 hover:text-blue-800 mr-2.5 cursor-pointer"><i class="fa-solid fa-pen"></i></button>
          <button onclick="hapusMapel('${escapeHtml(m.Kode_Mapel)}', '${escapeHtml(klsLabel)}')" title="Hapus Mapel" class="text-red-600 hover:text-red-800 cursor-pointer"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="6" class="p-5 text-center text-slate-400">Belum ada mata pelajaran untuk filter ini</td></tr>';
}

function populateMapelKelasSelect(selectedKelas = '') {
  const sel = document.getElementById('m-kelas');
  sel.innerHTML = '<option value="ALL">Umum (Semua Kelas)</option>' + APP_DATA.kelasDB.map(k => `<option value="${escapeHtml(k.Nama_Kelas)}">Kelas ${escapeHtml(k.Nama_Kelas)}</option>`).join('');
  if (selectedKelas) sel.value = selectedKelas;
  else if (CURRENT_USER.role === 'Wali Kelas') sel.value = CURRENT_USER.kelas;
}

function openModalMapel() {
  document.getElementById('form-mapel').reset();
  document.getElementById('modal-mapel-title').innerText = 'Tambah Mata Pelajaran Kelas';
  document.getElementById('m-kode').readOnly = false;
  document.getElementById('m-urut').value = APP_DATA.mapel.length + 1;
  const filterVal = document.getElementById('filter-kelas-mapel').value;
  populateMapelKelasSelect(filterVal && filterVal !== 'ALL_VIEW' ? filterVal : '');
  document.getElementById('modal-mapel').style.display = 'flex';
}

function editMapelByIndex(idx) {
  const m = APP_DATA.mapel[idx]; if (!m) return;
  document.getElementById('modal-mapel-title').innerText = 'Edit Mata Pelajaran Kelas';
  populateMapelKelasSelect(m.Kelas || 'ALL');
  document.getElementById('m-kode').value = m.Kode_Mapel;
  document.getElementById('m-kode').readOnly = true;
  document.getElementById('m-urut').value = m.Urutan;
  document.getElementById('m-induk').value = m.Induk_Mapel || '';
  document.getElementById('m-nama').value = m.Nama_Mapel;
  document.getElementById('m-kelompok').value = m.Kelompok;
  document.getElementById('modal-mapel').style.display = 'flex';
}

document.getElementById('form-mapel').addEventListener('submit', async function(e) {
  e.preventDefault();
  const payload = {
    Kelas: document.getElementById('m-kelas').value, Kode_Mapel: document.getElementById('m-kode').value.trim(),
    Urutan: Number(document.getElementById('m-urut').value || 1), Induk_Mapel: document.getElementById('m-induk').value.trim(),
    Nama_Mapel: document.getElementById('m-nama').value.trim(), Kelompok: document.getElementById('m-kelompok').value
  };
  closeModal('modal-mapel');
  Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('saveMapel', { data: payload });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  loadAllData(true);
});

function hapusMapel(kode, kelas) {
  Swal.fire({ title: `Hapus mapel "${kode}" (${kelas})?`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Hapus' }).then(async r => {
    if (r.isConfirmed) {
      const res = await callGasApi('deleteMapel', { kode, kelas });
      Swal.fire(res.status ? 'Terhapus' : 'Gagal', res.message, res.status ? 'success' : 'error');
      loadAllData(true);
    }
  });
}

function setupInputNilai() {
  const mapelKelas = getMapelForKelas(CURRENT_USER.kelas);
  document.getElementById('select-mapel-nilai').innerHTML = mapelKelas.map(m => `<option value="${escapeHtml(m.Kode_Mapel)}">${escapeHtml(m.Nama_Mapel)} (${escapeHtml(m.Kode_Mapel)})</option>`).join('');
  renderTabelNilai();
}

async function downloadTemplateNilaiMapel() {
  const XLSX = await ensureXLSX();
  const sel = document.getElementById('select-mapel-nilai');
  const kodeMapel = sel.value, namaMapel = sel.options[sel.selectedIndex]?.text || kodeMapel;
  if (!APP_DATA.siswa.length) return Swal.fire('Kosong', 'Data siswa masih kosong.', 'warning');
  const rows = APP_DATA.siswa.map(s => {
    const existing = APP_DATA.nilai.find(n => String(n.NIS) === String(s.NIS) && String(n.Kode_Mapel) === String(kodeMapel)) || {};
    return { Kode_Mapel: kodeMapel, Mata_Pelajaran: namaMapel, NIS: s.NIS, Nama_Siswa: s.Nama_Siswa, Nilai_Akhir: existing.Nilai_Akhir || '', Capaian_Kompetensi: existing.Capaian_Kompetensi || '' };
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Nilai_${kodeMapel}`);
  XLSX.writeFile(wb, `Template_Nilai_${kodeMapel}_Kelas_${CURRENT_USER.kelas}.xlsx`);
}

async function handleUploadNilaiExcel(e) {
  const file = e.target.files[0]; if (!file) return;
  const XLSX = await ensureXLSX();
  const reader = new FileReader();
  reader.onload = function(evt) {
    const workbook = XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    if (!rows.length) { e.target.value = ''; return Swal.fire('Kosong', 'File Excel kosong.', 'warning'); }
    let matched = 0;
    document.querySelectorAll('.row-nilai').forEach(tr => {
      const found = rows.find(r => String(r.NIS).trim() === String(tr.dataset.nis).trim());
      if (found) {
        if (found.Nilai_Akhir !== undefined && found.Nilai_Akhir !== '') tr.querySelector('.inp-nilai-akhir').value = found.Nilai_Akhir;
        if (found.Capaian_Kompetensi !== undefined && found.Capaian_Kompetensi !== '') tr.querySelector('.inp-capaian').value = found.Capaian_Kompetensi;
        matched++;
      }
    });
    Swal.fire('Dimuat', `${matched} data dimuat. Klik Simpan Nilai untuk menyimpan.`, 'success');
    e.target.value = '';
  };
  reader.readAsArrayBuffer(file);
}

function renderTabelNilai() {
  const kodeMapel = document.getElementById('select-mapel-nilai').value;
  document.getElementById('tbody-input-nilai').innerHTML = APP_DATA.siswa.map((s, idx) => {
    const existing = APP_DATA.nilai.find(n => String(n.NIS) === String(s.NIS) && String(n.Kode_Mapel) === String(kodeMapel)) || {};
    return `
      <tr class="row-nilai hover:bg-slate-50" data-nis="${escapeHtml(s.NIS)}" data-nama="${escapeHtml(s.Nama_Siswa)}">
        <td class="p-3">${idx + 1}</td>
        <td class="p-3"><div class="font-bold text-navy">${escapeHtml(s.Nama_Siswa)}</div><div class="text-[11px] text-slate-400">NIS: ${escapeHtml(s.NIS)}</div></td>
        <td class="p-3 text-center"><input type="number" min="0" max="100" value="${escapeHtml(existing.Nilai_Akhir || '')}" class="inp-nilai-akhir w-16 border border-slate-200 bg-slate-50 focus:bg-white rounded-lg p-1.5 text-center font-bold"></td>
        <td class="p-3"><textarea rows="2" class="inp-capaian w-full border border-slate-200 bg-slate-50 focus:bg-white rounded-xl p-2 text-xs" placeholder="Tulis capaian kompetensi...">${escapeHtml(existing.Capaian_Kompetensi || '')}</textarea></td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="4" class="p-5 text-center text-slate-400">Belum ada siswa</td></tr>';
}

async function simpanNilaiMassal() {
  const kodeMapel = document.getElementById('select-mapel-nilai').value;
  const listNilai = [];
  document.querySelectorAll('.row-nilai').forEach(row => {
    const val = row.querySelector('.inp-nilai-akhir').value, cap = row.querySelector('.inp-capaian').value;
    if (val !== '' || cap !== '') listNilai.push({ NIS: row.dataset.nis, Kode_Mapel: kodeMapel, Nilai_Akhir: val, Capaian_Kompetensi: cap });
  });
  Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('saveBatchNilai', { kelas: CURRENT_USER.kelas, listNilai });
  Swal.fire(res.status ? 'Tersimpan' : 'Gagal', res.message, res.status ? 'success' : 'error');
  loadAllData(true);
}

function renderAbsensi() {
  document.getElementById('tbody-absensi').innerHTML = APP_DATA.siswa.map(s => {
    const ab = APP_DATA.absensi.find(a => String(a.NIS) === String(s.NIS)) || { Sakit: 0, Izin: 0, Alpha: 0, Catatan_Wali: '', Tanggapan_Ortu: '' };
    return `
      <tr class="row-absen hover:bg-slate-50" data-nis="${escapeHtml(s.NIS)}">
        <td class="p-3 font-semibold text-navy">${escapeHtml(s.Nama_Siswa)}</td>
        <td class="p-3 text-center"><input type="number" min="0" value="${escapeHtml(ab.Sakit)}" class="ab-sakit w-14 border border-slate-200 bg-slate-50 rounded-lg p-1.5 text-center"></td>
        <td class="p-3 text-center"><input type="number" min="0" value="${escapeHtml(ab.Izin)}" class="ab-izin w-14 border border-slate-200 bg-slate-50 rounded-lg p-1.5 text-center"></td>
        <td class="p-3 text-center"><input type="number" min="0" value="${escapeHtml(ab.Alpha)}" class="ab-alpha w-14 border border-slate-200 bg-slate-50 rounded-lg p-1.5 text-center"></td>
        <td class="p-3"><input type="text" value="${escapeHtml(ab.Catatan_Wali)}" placeholder="Catatan wali kelas..." class="ab-catatan w-full border border-slate-200 bg-slate-50 rounded-xl p-2 text-xs"></td>
        <td class="p-3"><input type="text" value="${escapeHtml(ab.Tanggapan_Ortu)}" placeholder="Tanggapan orang tua/wali..." class="ab-tanggapan w-full border border-slate-200 bg-slate-50 rounded-xl p-2 text-xs"></td>
      </tr>
    `;
  }).join('');
}

async function simpanAbsensiMassal() {
  const listAbsen = [];
  document.querySelectorAll('.row-absen').forEach(row => {
    listAbsen.push({
      NIS: row.dataset.nis, Sakit: row.querySelector('.ab-sakit').value || 0,
      Izin: row.querySelector('.ab-izin').value || 0, Alpha: row.querySelector('.ab-alpha').value || 0,
      Catatan_Wali: row.querySelector('.ab-catatan').value, Tanggapan_Ortu: row.querySelector('.ab-tanggapan').value
    });
  });
  Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('saveBatchAbsensi', { kelas: CURRENT_USER.kelas, listAbsen });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  loadAllData(true);
}

function renderEkskul() {
  const optionsSiswa = APP_DATA.siswa.map(s => `<option value="${escapeHtml(s.NIS)}">${escapeHtml(s.Nama_Siswa)}</option>`).join('');
  document.getElementById('ekskul-siswa').innerHTML = optionsSiswa;
  document.getElementById('prestasi-siswa').innerHTML = optionsSiswa;
  document.getElementById('tbody-ekskul').innerHTML = APP_DATA.ekskul.map(e => {
    const siswa = APP_DATA.siswa.find(s => String(s.NIS) === String(e.NIS)) || {};
    return `<tr class="hover:bg-slate-50"><td class="p-3 font-semibold text-navy">${escapeHtml(siswa.Nama_Siswa || e.NIS)}</td><td class="p-3">${escapeHtml(e.Nama_Ekskul)}</td><td class="p-3"><span class="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-md text-xs font-semibold">${escapeHtml(e.Predikat)}</span></td><td class="p-3 text-xs">${escapeHtml(e.Keterangan)}</td><td class="p-3 text-center"><button onclick="hapusEkskul('${escapeHtml(e.ID_Ekskul)}', '${escapeHtml(e.Kelas)}')" class="text-red-600 cursor-pointer"><i class="fa-solid fa-trash"></i></button></td></tr>`;
  }).join('') || '<tr><td colspan="5" class="p-4 text-center text-slate-400">Belum ada data ekstrakurikuler</td></tr>';
  document.getElementById('tbody-prestasi').innerHTML = (APP_DATA.prestasi || []).map(pr => {
    const siswa = APP_DATA.siswa.find(s => String(s.NIS) === String(pr.NIS)) || {};
    return `<tr class="hover:bg-slate-50"><td class="p-3 font-semibold text-navy">${escapeHtml(siswa.Nama_Siswa || pr.NIS)}</td><td class="p-3">${escapeHtml(pr.Jenis_Prestasi)}</td><td class="p-3 text-xs">${escapeHtml(pr.Keterangan)}</td><td class="p-3 text-center"><button onclick="hapusPrestasi('${escapeHtml(pr.ID_Prestasi)}', '${escapeHtml(pr.Kelas)}')" class="text-red-600 cursor-pointer"><i class="fa-solid fa-trash"></i></button></td></tr>`;
  }).join('') || '<tr><td colspan="4" class="p-4 text-center text-slate-400">Belum ada data prestasi</td></tr>';
}

async function tambahEkskul() {
  const payload = { NIS: document.getElementById('ekskul-siswa').value, Kelas: CURRENT_USER.kelas, Nama_Ekskul: document.getElementById('ekskul-nama').value.trim(), Predikat: document.getElementById('ekskul-predikat').value, Keterangan: document.getElementById('ekskul-ket').value.trim() };
  if (!payload.Nama_Ekskul) return Swal.fire('Peringatan', 'Nama ekskul wajib diisi', 'warning');
  const res = await callGasApi('saveEkskul', { data: payload });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  document.getElementById('ekskul-nama').value = ''; document.getElementById('ekskul-ket').value = '';
  loadAllData(true);
}
async function hapusEkskul(id, kelas) { const res = await callGasApi('deleteEkskul', { id, kelas }); Swal.fire(res.status ? 'Terhapus' : 'Gagal', res.message, res.status ? 'success' : 'error'); loadAllData(true); }

async function tambahPrestasi() {
  const payload = { NIS: document.getElementById('prestasi-siswa').value, Kelas: CURRENT_USER.kelas, Jenis_Prestasi: document.getElementById('prestasi-jenis').value.trim(), Keterangan: document.getElementById('prestasi-ket').value.trim() };
  if (!payload.Jenis_Prestasi) return Swal.fire('Peringatan', 'Jenis prestasi wajib diisi', 'warning');
  const res = await callGasApi('savePrestasi', { data: payload });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  document.getElementById('prestasi-jenis').value = ''; document.getElementById('prestasi-ket').value = '';
  loadAllData(true);
}
async function hapusPrestasi(id, kelas) { const res = await callGasApi('deletePrestasi', { id, kelas }); Swal.fire(res.status ? 'Terhapus' : 'Gagal', res.message, res.status ? 'success' : 'error'); loadAllData(true); }

function renderManajemenKelas() {
  document.getElementById('tbody-kelas-db').innerHTML = APP_DATA.kelasDB.map(k => `<tr><td class="p-2.5 font-bold text-navy">${escapeHtml(k.Nama_Kelas)}</td><td class="p-2.5"><a href="${escapeHtml(k.Spreadsheet_URL)}" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline">Buka</a></td><td class="p-2.5 text-center whitespace-nowrap"><button onclick="openModalEditKelas('${escapeHtml(k.Nama_Kelas)}')" class="text-blue-600 hover:text-blue-800 mr-2 cursor-pointer"><i class="fa-solid fa-pen"></i></button><button onclick="hapusKelasDB('${escapeHtml(k.Nama_Kelas)}')" class="text-red-600 hover:text-red-800 cursor-pointer"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('');
  document.getElementById('w-kelas').innerHTML = APP_DATA.kelasDB.map(k => `<option value="${escapeHtml(k.Nama_Kelas)}">${escapeHtml(k.Nama_Kelas)}</option>`).join('');
  document.getElementById('tbody-wali-list').innerHTML = APP_DATA.users.filter(u => u.Role === 'Wali Kelas').map(w => `<tr><td class="p-2.5 font-bold">${escapeHtml(w.Kelas_Binaan)}</td><td class="p-2.5">${escapeHtml(w.Nama_Lengkap)}</td><td class="p-2.5 font-mono text-[11px]">${escapeHtml(w.Username)} / ${escapeHtml(w.Password)}</td></tr>`).join('');
}

async function buatSpreadsheetKelas() {
  const nama = document.getElementById('new-kelas-name').value.trim();
  if (!nama) return Swal.fire('Peringatan', 'Isi nama kelas terlebih dahulu', 'warning');
  Swal.fire({ title: 'Membuat...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('createKelasSpreadsheet', { namaKelas: nama });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  if (res.status) { document.getElementById('new-kelas-name').value = ''; loadAllData(true); }
}

function openModalEditKelas(oldName) {
  document.getElementById('edit-kelas-old').value = oldName;
  document.getElementById('edit-kelas-new').value = oldName;
  document.getElementById('modal-edit-kelas').style.display = 'flex';
}

document.getElementById('form-edit-kelas').addEventListener('submit', async function(e) {
  e.preventDefault();
  const oldKelas = document.getElementById('edit-kelas-old').value.trim(), newKelas = document.getElementById('edit-kelas-new').value.trim();
  if (!newKelas || oldKelas === newKelas) { closeModal('modal-edit-kelas'); return; }
  closeModal('modal-edit-kelas');
  Swal.fire({ title: 'Memperbarui kelas...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('updateKelasSpreadsheet', { oldKelas, newKelas });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  loadAllData(true);
});

function hapusKelasDB(namaKelas) {
  Swal.fire({ title: `Hapus kelas "${namaKelas}"?`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Hapus' }).then(async r => {
    if (r.isConfirmed) {
      const res = await callGasApi('deleteKelasSpreadsheet', { namaKelas });
      Swal.fire(res.status ? 'Terhapus' : 'Gagal', res.message, res.status ? 'success' : 'error');
      loadAllData(true);
    }
  });
}

document.getElementById('form-wali').addEventListener('submit', async function(e) {
  e.preventDefault();
  const payload = { Username: document.getElementById('w-user').value.trim(), Password: document.getElementById('w-pass').value, Nama_Lengkap: document.getElementById('w-nama').value.trim(), NIP: document.getElementById('w-nip').value.trim(), Kelas_Binaan: document.getElementById('w-kelas').value };
  Swal.fire({ title: 'Menyimpan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  const res = await callGasApi('saveUserWali', { data: payload });
  Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
  if (res.status) { document.getElementById('form-wali').reset(); loadAllData(true); }
});

function handleLogoUpload(e, kind = 'madrasah') {
  const file = e.target.files[0]; if (!file) return;
  if (!file.type.startsWith('image/')) { e.target.value = ''; return Swal.fire('Format Salah', 'Pilih file gambar (PNG, JPG, WebP).', 'warning'); }
  const reader = new FileReader();
  reader.onload = function(evt) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 110;
      let width = img.width, height = img.height;
      if (width > height && width > maxDim) { height = Math.max(1, Math.round((height * maxDim) / width)); width = maxDim; }
      else if (height >= width && height > maxDim) { width = Math.max(1, Math.round((width * maxDim) / height)); height = maxDim; }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height); ctx.drawImage(img, 0, 0, width, height);
      let quality = 0.65, compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      while (compressedDataUrl.length > 45000 && quality > 0.25) { quality -= 0.1; compressedDataUrl = canvas.toDataURL('image/jpeg', quality); }
      if (compressedDataUrl.length > 49000) { e.target.value = ''; return Swal.fire('Ukuran Terlalu Besar', 'Melebihi batas 50.000 karakter Google Sheets.', 'warning'); }
      if (kind === 'kemenag') {
        document.getElementById('p-logo-kemenag-url').value = compressedDataUrl;
        document.getElementById('preview-logo-kemenag').src = compressedDataUrl;
        document.getElementById('logo-kemenag-status').innerText = `Siap simpan (${compressedDataUrl.length.toLocaleString()} kar)`;
      } else {
        document.getElementById('p-logo-url').value = compressedDataUrl;
        document.getElementById('preview-logo-madrasah').src = compressedDataUrl;
        document.getElementById('logo-status-info').innerText = `Siap simpan (${compressedDataUrl.length.toLocaleString()} kar)`;
      }
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

function hapusLogoProfil(kind = 'madrasah') {
  if (kind === 'kemenag') {
    document.getElementById('p-logo-kemenag-url').value = '';
    document.getElementById('upload-logo-kemenag-file').value = '';
    document.getElementById('preview-logo-kemenag').src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' rx='12' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' fill='%23475569' font-family='sans-serif' font-size='10' font-weight='bold'%3EKEMENAG%3C/text%3E%3C/svg%3E";
    document.getElementById('logo-kemenag-status').innerText = 'Logo Kemenag dihapus';
  } else {
    document.getElementById('p-logo-url').value = '';
    document.getElementById('upload-logo-file').value = '';
    document.getElementById('preview-logo-madrasah').src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' rx='12' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' fill='%23475569' font-family='sans-serif' font-size='10' font-weight='bold'%3EMADRASAH%3C/text%3E%3C/svg%3E";
    document.getElementById('logo-status-info').innerText = 'Logo Madrasah dihapus';
  }
}

function populateProfilForm() {
  const p = APP_DATA.profil || {};
  document.getElementById('p-nama').value = p.Nama_Madrasah || '';
  document.getElementById('p-nsm').value = p.NSM || '';
  document.getElementById('p-npsn').value = p.NPSN || '';
  document.getElementById('p-kota-prov').value = p.Kota_Provinsi || 'KABUPATEN GARUT / PROVINSI JAWA BARAT';
  document.getElementById('p-tapel').value = p.Tahun_Pelajaran || '';
  document.getElementById('p-semester').value = p.Semester || 'Ganjil';
  document.getElementById('p-tanggal').value = p.Tanggal_Rapor || '';
  document.getElementById('p-alamat').value = p.Alamat || '';
  document.getElementById('p-kamad').value = p.Nama_Kamad || '';
  document.getElementById('p-nip-kamad').value = p.NIP_Kamad || '';
  document.getElementById('p-logo-url').value = p.Logo_URL || '';
  if (p.Logo_URL) { document.getElementById('preview-logo-madrasah').src = p.Logo_URL; document.getElementById('logo-status-info').innerText = 'Logo Madrasah tersimpan'; }
  document.getElementById('p-logo-kemenag-url').value = p.Logo_Kemenag_URL || '';
  if (p.Logo_Kemenag_URL) { document.getElementById('preview-logo-kemenag').src = p.Logo_Kemenag_URL; document.getElementById('logo-kemenag-status').innerText = 'Logo Kemenag tersimpan'; }
}

document.getElementById('form-profil').addEventListener('submit', async function(e) {
  e.preventDefault();
  const payload = {
    Nama_Madrasah: document.getElementById('p-nama').value.trim(), NSM: document.getElementById('p-nsm').value.trim(),
    NPSN: document.getElementById('p-npsn').value.trim(), Kota_Provinsi: document.getElementById('p-kota-prov').value.trim(),
    Tahun_Pelajaran: document.getElementById('p-tapel').value.trim(), Semester: document.getElementById('p-semester').value,
    Tanggal_Rapor: document.getElementById('p-tanggal').value.trim(), Alamat: document.getElementById('p-alamat').value.trim(),
    Nama_Kamad: document.getElementById('p-kamad').value.trim(), NIP_Kamad: document.getElementById('p-nip-kamad').value.trim(),
    Logo_URL: document.getElementById('p-logo-url').value, Logo_Kemenag_URL: document.getElementById('p-logo-kemenag-url').value
  };
  Swal.fire({ title: 'Menyimpan profil & logo...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
  try {
    const res = await callGasApi('saveProfilMadrasah', { data: payload });
    Swal.fire(res.status ? 'Berhasil' : 'Gagal', res.message, res.status ? 'success' : 'error');
    if (res.status) {
      APP_DATA.profil = { ...APP_DATA.profil, ...payload };
      if (CURRENT_USER) sessionStorage.setItem(`${DATA_CACHE_KEY}_${CURRENT_USER.username}`, JSON.stringify(APP_DATA));
      await loadAllData(false);
    }
  } catch (err) {
    Swal.fire('Gagal Menyimpan', 'Periksa ukuran gambar atau koneksi server.', 'error');
  }
});

function closeModal(id) { document.getElementById(id).style.display = 'none'; }

let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  ['btn-install-pwa-desktop', 'btn-install-pwa-mobile'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'flex'; });
});
async function installPWA() {
  if (!deferredInstallPrompt) return Swal.fire('Install Aplikasi', 'Gunakan menu browser lalu pilih "Add to Home Screen" / "Install App".', 'info');
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
