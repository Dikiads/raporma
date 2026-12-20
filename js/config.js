const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbyKbQC3BkFPpQ3rXHIp3ehIZRdMUn5XO8MKB2bZuRRBekGJUoQmlbxCNQKHn1L1mBnZ/exec';
const SESSION_KEY = 'erapor_ma_session_v1';
const DATA_CACHE_KEY = 'erapor_ma_cache_v1';

let CURRENT_USER = null;
let APP_DATA = { siswa: [], mapel: [], nilai: [], absensi: [], ekskul: [], prestasi: [], profil: {}, users: [], kelasDB: [], classSheetUrl: '' };
let MENUS_LIST = [];
let xlsxLoaderPromise = null;
let cetakRenderedForKey = '';

function escapeHtml(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMapelForKelas(kelas) {
  const target = String(kelas || '').trim();
  const spesifik = APP_DATA.mapel.filter(m => String(m.Kelas || 'ALL').trim() === target);
  if (spesifik.length > 0) return spesifik.sort((a, b) => Number(a.Urutan) - Number(b.Urutan));
  return APP_DATA.mapel.filter(m => String(m.Kelas || 'ALL').trim() === 'ALL').sort((a, b) => Number(a.Urutan) - Number(b.Urutan));
}

function ensureXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (xlsxLoaderPromise) return xlsxLoaderPromise;
  xlsxLoaderPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    script.async = true;
    script.onload = () => resolve(window.XLSX);
    script.onerror = () => reject(new Error('Gagal memuat pustaka Excel'));
    document.head.appendChild(script);
  });
  return xlsxLoaderPromise;
}

async function callGasApi(action, payload = {}) {
  const response = await fetch(GAS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action,
      payload,
      actor: CURRENT_USER ? { username: CURRENT_USER.username, role: CURRENT_USER.role } : null
    })
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.json();
}
