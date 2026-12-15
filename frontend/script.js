/* =========================================================
   FRONTEND LOGIC - SISTEM PENJADWALAN BIMBINGAN TUGAS AKHIR
   Vanilla JS (ES6+) | Tanpa Framework
   ========================================================= */

// Ubah ke false saat sudah terintegrasi penuh dengan Nginx/Backend di produksi
const DEFAULT_USE_MOCK = true;

const STORAGE_KEY_MOCK_MODE = 'simbta_use_mock';
const STORAGE_KEY_MOCK_DATA = 'simbta_mock_appointments';

// Data awal simulasi (mengikuti kontrak JSON backend Dikri)
const INITIAL_MOCK_DATA = [
  {
    id: 1,
    student_name: 'Dzaky Ahmad',
    nim: '1101223091',
    lecturer_name: 'Dr. Eng. Favian Dewanta, S.T., M.Eng.',
    chapter: 'Bab 1 - Pendahuluan & Rumusan Masalah',
    scheduled_at: '2026-12-18T10:00:00',
    draft_url: 'https://docs.google.com/document/d/contoh-draf-bab1',
    status: 'Approved',
    feedback: 'Latar belakang sudah kuat. Lanjutkan ke penyusunan Bab 2 dan perancangan arsitektur sistem.',
    created_at: '2026-12-14T08:30:00'
  },
  {
    id: 2,
    student_name: 'Bagus Pratama',
    nim: '1101223045',
    lecturer_name: 'Ir. Miftadi Sudjai, M.Sc., Ph.D.',
    chapter: 'Bab 2 - Tinjauan Pustaka & Studi Terkait',
    scheduled_at: '2026-12-19T13:30:00',
    draft_url: 'https://docs.google.com/document/d/contoh-draf-bab2',
    status: 'Pending',
    feedback: '',
    created_at: '2026-12-15T09:15:00'
  },
  {
    id: 3,
    student_name: 'Fauzia Tuzzahra',
    nim: '0902128222',
    lecturer_name: 'Dr. Eng. Favian Dewanta, S.T., M.Eng.',
    chapter: 'Bab 3 - Metodologi & Desain Pengujian',
    scheduled_at: '2026-12-20T09:00:00',
    draft_url: 'https://docs.google.com/document/d/contoh-draf-bab3',
    status: 'Revision',
    feedback: 'Tambahkan blok diagram alur data sensor dan parameter pengujian latensi.',
    created_at: '2026-12-15T11:00:00'
  }
];

/* ================= MANAJEMEN MODE (MOCK vs API ASLI) ================= */
function isMockMode() {
  const saved = localStorage.getItem(STORAGE_KEY_MOCK_MODE);
  if (saved === null) return DEFAULT_USE_MOCK;
  return saved === 'true';
}

function setMockMode(value) {
  localStorage.setItem(STORAGE_KEY_MOCK_MODE, String(value));
}

function getMockAppointments() {
  const raw = localStorage.getItem(STORAGE_KEY_MOCK_DATA);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY_MOCK_DATA, JSON.stringify(INITIAL_MOCK_DATA));
    return [...INITIAL_MOCK_DATA];
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [...INITIAL_MOCK_DATA];
  }
}

function saveMockAppointments(list) {
  localStorage.setItem(STORAGE_KEY_MOCK_DATA, JSON.stringify(list));
}

/* ================= UTILITAS UI & TELEMETRI CLOUD ================= */
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function updateContainerTelemetry(containerId, headerHandledBy = null) {
  const badge = document.getElementById('containerBadge');
  if (!badge) return;

  const activeId = headerHandledBy || containerId || '-';
  badge.textContent = `Container ID: ${activeId}`;
}

function formatDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function renderStatusBadge(status) {
  const normalized = (status || 'Pending').toLowerCase();
  if (normalized === 'approved') {
    return '<span class="badge badge-approved">Approved (Disetujui)</span>';
  }
  if (normalized === 'revision') {
    return '<span class="badge badge-revision">Revision (Perlu Revisi)</span>';
  }
  return '<span class="badge badge-pending">Pending (Menunggu)</span>';
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ================= LAPISAN KOMUNIKASI API (RELATIVE URL) ================= */
async function requestAPI(endpoint, options = {}) {
  // Jika Mode Mock aktif, simulasikan respons API sesuai kontrak Dikri
  if (isMockMode()) {
    return simulateMockRequest(endpoint, options);
  }

  // Mode API Asli: URL relatif dengan origin yang sama (misal http://localhost:8080/appointments)
  const response = await fetch(endpoint, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  // Tangkap header Nginx Load Balancer X-Handled-By
  const handledByHeader = response.headers.get('X-Handled-By');

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  // Perbarui tampilan Container ID di topbar
  updateContainerTelemetry(payload.container_id, handledByHeader);

  if (!response.ok) {
    const errMsg = payload.error || `Terjadi kesalahan server (HTTP ${response.status})`;
    throw new Error(errMsg);
  }

  return payload;
}

function simulateMockRequest(endpoint, options = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const method = (options.method || 'GET').toUpperCase();
      // Simulasi pergantian 2 replika kontainer (Round Robin)
      const mockContainers = ['mock-backend-replica-1', 'mock-backend-replica-2'];
      const containerId = mockContainers[Math.floor(Math.random() * mockContainers.length)];
      updateContainerTelemetry(containerId, containerId);

      let list = getMockAppointments();

      if (endpoint === '/health' && method === 'GET') {
        resolve({ status: 'ok', container_id: containerId });
        return;
      }

      if (endpoint === '/appointments' && method === 'GET') {
        resolve({ data: list, container_id: containerId });
        return;
      }

      if (endpoint === '/appointments' && method === 'POST') {
        const body = JSON.parse(options.body || '{}');
        const nextId = list.length > 0 ? Math.max(...list.map(item => Number(item.id))) + 1 : 1;
        const newItem = {
          id: nextId,
          student_name: body.student_name,
          nim: body.nim,
          lecturer_name: body.lecturer_name,
          chapter: body.chapter,
          scheduled_at: body.scheduled_at,
          draft_url: body.draft_url,
          status: 'Pending',
          feedback: '',
          created_at: new Date().toISOString()
        };
        list.unshift(newItem);
        saveMockAppointments(list);
        resolve({ data: newItem, container_id: containerId });
        return;
      }

      const feedbackMatch = endpoint.match(/^\/appointments\/(\d+)\/feedback$/);
      if (feedbackMatch && method === 'PUT') {
        const targetId = Number(feedbackMatch[1]);
        const body = JSON.parse(options.body || '{}');
        const index = list.findIndex(item => Number(item.id) === targetId);
        if (index === -1) {
          reject(new Error('Data pengajuan bimbingan tidak ditemukan (404)'));
          return;
        }
        list[index] = {
          ...list[index],
          status: body.status || list[index].status,
          feedback: body.feedback !== undefined ? body.feedback : list[index].feedback,
          scheduled_at: body.scheduled_at ? body.scheduled_at : list[index].scheduled_at
        };
        saveMockAppointments(list);
        resolve({ data: list[index], container_id: containerId });
        return;
      }

      const deleteMatch = endpoint.match(/^\/appointments\/(\d+)$/);
      if (deleteMatch && method === 'DELETE') {
        const targetId = Number(deleteMatch[1]);
        const initialLen = list.length;
        list = list.filter(item => Number(item.id) !== targetId);
        if (list.length === initialLen) {
          reject(new Error('Data pengajuan bimbingan tidak ditemukan (404)'));
          return;
        }
        saveMockAppointments(list);
        resolve({ message: 'Pengajuan berhasil dihapus', container_id: containerId });
        return;
      }

      reject(new Error(`Endpoint tidak dikenal: ${method} ${endpoint}`));
    }, 180);
  });
}

/* ================= INISIALISASI GLOBAL & HEALTH CHECK ================= */
function initGlobalUI() {
  // Toggle Sidebar Mobile
  const menuToggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }

  // Tombol Switch Mode Mock vs API Live
  const modeBtn = document.getElementById('modeSwitchBtn');
  if (modeBtn) {
    const syncModeButtonUI = () => {
      const mock = isMockMode();
      modeBtn.textContent = mock ? 'Mode: Mock Data' : 'Mode: API Live (Nginx)';
      modeBtn.classList.toggle('api-live', !mock);
    };
    syncModeButtonUI();

    modeBtn.addEventListener('click', () => {
      const nextMode = !isMockMode();
      setMockMode(nextMode);
      syncModeButtonUI();
      showToast(
        nextMode
          ? 'Beralih ke Mode Mock Data (Simulasi Lokal)'
          : 'Beralih ke Mode API Live (Endpoint Relatif /appointments)',
        'info'
      );
      checkBackendHealth();
      routePageInit();
    });
  }
}

async function checkBackendHealth() {
  const healthBadge = document.getElementById('healthStatus');
  if (!healthBadge) return;

  try {
    const res = await requestAPI('/health', { method: 'GET' });
    healthBadge.textContent = `Health: ${(res.status || 'ok').toUpperCase()}`;
    healthBadge.style.backgroundColor = '#dcfce7';
    healthBadge.style.color = '#166534';
    healthBadge.style.borderColor = '#86efac';
  } catch (err) {
    healthBadge.textContent = 'Health: OFFLINE';
    healthBadge.style.backgroundColor = '#fee2e2';
    healthBadge.style.color = '#991b1b';
    healthBadge.style.borderColor = '#fca5a5';
  }
}

/* ================= LOGIKA HALAMAN DASHBOARD ================= */
async function initDashboardPage() {
  const tableBody = document.getElementById('dashboardTableBody');
  const statusFilter = document.getElementById('dashboardStatusFilter');
  const refreshBtn = document.getElementById('refreshDashboardBtn');

  let cachedAppointments = [];

  const renderDashboard = () => {
    const selectedStatus = statusFilter ? statusFilter.value : 'ALL';

    // Hitung statistik
    const total = cachedAppointments.length;
    const pending = cachedAppointments.filter(a => a.status === 'Pending').length;
    const approved = cachedAppointments.filter(a => a.status === 'Approved').length;
    const revision = cachedAppointments.filter(a => a.status === 'Revision').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statPending').textContent = pending;
    document.getElementById('statApproved').textContent = approved;
    document.getElementById('statRevision').textContent = revision;

    const filtered = selectedStatus === 'ALL'
      ? cachedAppointments
      : cachedAppointments.filter(a => a.status === selectedStatus);

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" class="empty-state">Tidak ada data pengajuan bimbingan untuk filter ini.</td></tr>`;
      return;
    }

    tableBody.innerHTML = filtered.map(item => `
      <tr>
        <td>#${escapeHTML(item.id)}</td>
        <td>
          <strong>${escapeHTML(item.student_name)}</strong><br/>
          <small style="color: var(--text-muted);">NIM: ${escapeHTML(item.nim)}</small>
        </td>
        <td>${escapeHTML(item.lecturer_name)}</td>
        <td>${escapeHTML(item.chapter)}</td>
        <td>${formatDateTime(item.scheduled_at)}</td>
        <td><a href="${escapeHTML(item.draft_url)}" target="_blank" rel="noopener noreferrer" class="draft-link">Lihat Draf ↗</a></td>
        <td>${renderStatusBadge(item.status)}</td>
        <td>${item.feedback ? escapeHTML(item.feedback) : '<span style="color: var(--text-muted);">-</span>'}</td>
      </tr>
    `).join('');
  };

  const loadData = async () => {
    try {
      const res = await requestAPI('/appointments', { method: 'GET' });
      cachedAppointments = Array.isArray(res.data) ? res.data : [];
      renderDashboard();
    } catch (err) {
      tableBody.innerHTML = `<tr><td colspan="8" class="empty-state">Gagal memuat data: ${escapeHTML(err.message)}</td></tr>`;
      showToast(`Gagal memuat dashboard: ${err.message}`, 'error');
    }
  };

  if (statusFilter) statusFilter.addEventListener('change', renderDashboard);
  if (refreshBtn) refreshBtn.addEventListener('click', () => {
    loadData();
    showToast('Data dashboard diperbarui', 'info');
  });

  await loadData();
}

/* ================= ROUTER HALAMAN ================= */
function routePageInit() {
  const page = document.body.dataset.page;
  if (page === 'dashboard') {
    initDashboardPage();
  }
  // Halaman mahasiswa & dosen akan ditambahkan pada Tahap 2 & 3
}

document.addEventListener('DOMContentLoaded', () => {
  initGlobalUI();
  checkBackendHealth();
  routePageInit();
});
