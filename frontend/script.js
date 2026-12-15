/* =========================================================
   FRONTEND LOGIC - SISTEM PENJADWALAN BIMBINGAN TUGAS AKHIR
   Vanilla JS (ES6+) | Telkom University
   ========================================================= */

const DEFAULT_USE_MOCK = false;

const STORAGE_KEY_MOCK_MODE = 'simbta_use_mock';
const STORAGE_KEY_MOCK_DATA = 'simbta_mock_appointments';
const SESSION_KEY_USER = 'simbta_active_user';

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

/* ================= MANAJEMEN SESI & HAK AKSES PERAN ================= */
function getActiveUser() {
  const raw = sessionStorage.getItem(SESSION_KEY_USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setActiveUser(userObj) {
  sessionStorage.setItem(SESSION_KEY_USER, JSON.stringify(userObj));
}

function logoutUser() {
  sessionStorage.removeItem(SESSION_KEY_USER);
  window.location.href = 'index.html';
}

function enforceAuthGuard() {
  const page = document.body.dataset.page;
  const user = getActiveUser();

  if (page === 'login') {
    if (user) {
      window.location.href = user.role === 'dosen' ? 'dosen.html' : 'mahasiswa.html';
      return false;
    }
    return true;
  }

  if (!user) {
    window.location.href = 'index.html';
    return false;
  }

  // Proteksi halaman berdasarkan peran (Mahasiswa tidak bisa masuk Dosen, dan sebaliknya)
  if (user.role === 'mahasiswa' && page === 'dosen') {
    window.location.href = 'mahasiswa.html';
    return false;
  }
  if (user.role === 'dosen' && page === 'mahasiswa') {
    window.location.href = 'dosen.html';
    return false;
  }

  // Sembunyikan menu sidebar yang bukan hak akses peran aktif
  if (user.role === 'mahasiswa') {
    document.querySelectorAll('a[href="dosen.html"]').forEach(link => {
      const parentLi = link.closest('li');
      if (parentLi) parentLi.style.display = 'none';
      else link.style.display = 'none';
    });
  } else if (user.role === 'dosen') {
    document.querySelectorAll('a[href="mahasiswa.html"]').forEach(link => {
      const parentLi = link.closest('li');
      if (parentLi) parentLi.style.display = 'none';
      else link.style.display = 'none';
    });
  }

  const userLabel = document.getElementById('activeUserLabel');
  if (userLabel) {
    const roleTag = user.role === 'dosen' ? 'Dosen' : 'Mahasiswa';
    userLabel.textContent = `${roleTag}: ${user.name}`;
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logoutUser);
  }

  return true;
}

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

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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
  if (isMockMode()) {
    return simulateMockRequest(endpoint, options);
  }

  const response = await fetch(endpoint, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const handledByHeader = response.headers.get('X-Handled-By');

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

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
  const menuToggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }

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

/* ================= LOGIKA HALAMAN LOGIN ================= */
function initLoginPage() {
  const roleTabs = document.querySelectorAll('.role-tab');
  const roleInput = document.getElementById('loginRole');
  const labelName = document.getElementById('labelLoginName');
  const inputName = document.getElementById('loginName');
  const labelIdentifier = document.getElementById('labelLoginIdentifier');
  const inputIdentifier = document.getElementById('loginIdentifier');
  const passwordHint = document.getElementById('passwordHintText');
  const loginForm = document.getElementById('loginForm');

  roleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      roleTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const selectedRole = tab.dataset.role;
      roleInput.value = selectedRole;

      if (selectedRole === 'dosen') {
        labelName.innerHTML = 'Nama Lengkap & Gelar Dosen <span class="required">*</span>';
        inputName.placeholder = 'Contoh: Dr. Eng. Favian Dewanta, S.T., M.Eng.';
        labelIdentifier.innerHTML = 'NIP / Kode Dosen <span class="required">*</span>';
        inputIdentifier.placeholder = 'Contoh: 198805122015041002';
        if (passwordHint) passwordHint.textContent = '* Kata sandi default sesuai dengan NIP / Kode Dosen Anda.';
      } else {
        labelName.innerHTML = 'Nama Lengkap Mahasiswa <span class="required">*</span>';
        inputName.placeholder = 'Contoh: Dzaky Ahmad';
        labelIdentifier.innerHTML = 'NIM <span class="required">*</span>';
        inputIdentifier.placeholder = 'Contoh: 1101223091';
        if (passwordHint) passwordHint.textContent = '* Kata sandi default sesuai dengan NIM Anda.';
      }
    });
  });

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('errLoginName').textContent = '';
      document.getElementById('errLoginIdentifier').textContent = '';
      document.getElementById('errLoginPassword').textContent = '';

      const role = roleInput.value;
      const name = inputName.value.trim();
      const identifier = inputIdentifier.value.trim();
      const password = document.getElementById('loginPassword').value.trim();

      let valid = true;
      if (name.length < 3) {
        document.getElementById('errLoginName').textContent = 'Nama lengkap minimal 3 karakter.';
        valid = false;
      }
      if (!/^[0-9]{4,20}$/.test(identifier)) {
        document.getElementById('errLoginIdentifier').textContent =
          role === 'dosen' ? 'NIP / Kode Dosen harus berupa angka.' : 'NIM harus berupa angka.';
        valid = false;
      }
      if (!password) {
        document.getElementById('errLoginPassword').textContent = 'Kata sandi wajib diisi.';
        valid = false;
      } else if (password !== identifier) {
        document.getElementById('errLoginPassword').textContent =
          role === 'dosen'
            ? 'Kata sandi salah! Gunakan NIP / Kode Dosen yang sama sebagai kata sandi.'
            : 'Kata sandi salah! Gunakan NIM yang sama sebagai kata sandi.';
        valid = false;
      }

      if (!valid) {
        showToast('Gagal login: periksa kesesuaian NIM/NIP dan kata sandi.', 'error');
        return;
      }

      setActiveUser({ role, name, identifier });
      window.location.href = role === 'dosen' ? 'dosen.html' : 'mahasiswa.html';
    });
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

/* ================= LOGIKA HALAMAN MAHASISWA ================= */
async function initMahasiswaPage() {
  const form = document.getElementById('appointmentForm');
  const tableBody = document.getElementById('studentTableBody');
  const searchInput = document.getElementById('studentSearchInput');
  const statusFilter = document.getElementById('studentStatusFilter');
  const refreshBtn = document.getElementById('refreshStudentBtn');

  const activeUser = getActiveUser();
  if (activeUser && activeUser.role === 'mahasiswa') {
    const nameField = document.getElementById('studentName');
    const nimField = document.getElementById('nim');
    if (nameField && !nameField.value) nameField.value = activeUser.name;
    if (nimField && !nimField.value) nimField.value = activeUser.identifier;
  }

  let cachedAppointments = [];

  const clearErrors = () => {
    ['errStudentName', 'errNim', 'errLecturerName', 'errChapter', 'errScheduledAt', 'errDraftUrl']
      .forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
      });
  };

  const validateForm = () => {
    clearErrors();
    let valid = true;

    const studentName = document.getElementById('studentName').value.trim();
    const nim = document.getElementById('nim').value.trim();
    const lecturerName = document.getElementById('lecturerName').value.trim();
    const chapter = document.getElementById('chapter').value.trim();
    const scheduledAt = document.getElementById('scheduledAt').value;
    const draftUrl = document.getElementById('draftUrl').value.trim();

    if (studentName.length < 3) {
      document.getElementById('errStudentName').textContent = 'Nama mahasiswa minimal 3 karakter.';
      valid = false;
    }

    if (!/^[0-9]{6,15}$/.test(nim)) {
      document.getElementById('errNim').textContent = 'NIM harus berupa 6–15 digit angka.';
      valid = false;
    }

    if (lecturerName.length < 3) {
      document.getElementById('errLecturerName').textContent = 'Nama dosen pembimbing wajib diisi.';
      valid = false;
    }

    if (!chapter) {
      document.getElementById('errChapter').textContent = 'Pilih bab atau topik bimbingan.';
      valid = false;
    }

    if (!scheduledAt) {
      document.getElementById('errScheduledAt').textContent = 'Tentukan tanggal dan jam usulan bimbingan.';
      valid = false;
    }

    try {
      const parsedUrl = new URL(draftUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol) || !parsedUrl.hostname.includes('.')) {
        throw new Error('Invalid domain');
      }
    } catch {
      document.getElementById('errDraftUrl').textContent =
        'Masukkan URL lengkap yang valid (contoh: https://docs.google.com/document/d/...).';
      valid = false;
    }

    if (!valid) return null;

    return {
      student_name: studentName,
      nim,
      lecturer_name: lecturerName,
      chapter,
      scheduled_at: new Date(scheduledAt).toISOString(),
      draft_url: draftUrl
    };
  };

  const renderStudentTable = () => {
    const keyword = (searchInput ? searchInput.value : '').toLowerCase().trim();
    const selectedStatus = statusFilter ? statusFilter.value : 'ALL';

    const filtered = cachedAppointments.filter(item => {
      const matchStatus = selectedStatus === 'ALL' || item.status === selectedStatus;
      const matchKeyword =
        !keyword ||
        (item.student_name || '').toLowerCase().includes(keyword) ||
        (item.nim || '').toLowerCase().includes(keyword) ||
        (item.chapter || '').toLowerCase().includes(keyword) ||
        (item.lecturer_name || '').toLowerCase().includes(keyword);
      return matchStatus && matchKeyword;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" class="empty-state">Belum ada pengajuan bimbingan yang sesuai filter.</td></tr>`;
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
        <td><a href="${escapeHTML(item.draft_url)}" target="_blank" rel="noopener noreferrer" class="draft-link">Buka Draf ↗</a></td>
        <td>${renderStatusBadge(item.status)}</td>
        <td>${item.feedback ? escapeHTML(item.feedback) : '<span style="color: var(--text-muted);">Belum ada catatan</span>'}</td>
      </tr>
    `).join('');
  };

  const loadAppointments = async () => {
    try {
      const res = await requestAPI('/appointments', { method: 'GET' });
      cachedAppointments = Array.isArray(res.data) ? res.data : [];
      renderStudentTable();
    } catch (err) {
      tableBody.innerHTML = `<tr><td colspan="8" class="empty-state">Gagal memuat data: ${escapeHTML(err.message)}</td></tr>`;
      showToast(`Gagal memuat data: ${err.message}`, 'error');
    }
  };

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = validateForm();
      if (!payload) {
        showToast('Periksa kembali isian formulir yang masih merah.', 'error');
        return;
      }

      const submitBtn = document.getElementById('submitAppointmentBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';

      try {
        await requestAPI('/appointments', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showToast('Pengajuan jadwal bimbingan berhasil dikirim!', 'success');
        form.reset();
        if (activeUser && activeUser.role === 'mahasiswa') {
          document.getElementById('studentName').value = activeUser.name;
          document.getElementById('nim').value = activeUser.identifier;
        }
        clearErrors();
        await loadAppointments();
      } catch (err) {
        showToast(`Gagal mengirim pengajuan: ${err.message}`, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kirim Pengajuan Bimbingan';
      }
    });

    form.addEventListener('reset', () => {
      clearErrors();
    });
  }

  if (searchInput) searchInput.addEventListener('input', renderStudentTable);
  if (statusFilter) statusFilter.addEventListener('change', renderStudentTable);
  if (refreshBtn) refreshBtn.addEventListener('click', () => {
    loadAppointments();
    showToast('Daftar pengajuan diperbarui', 'info');
  });

  await loadAppointments();
}

/* ================= LOGIKA HALAMAN DOSEN ================= */
async function initDosenPage() {
  const tableBody = document.getElementById('lecturerTableBody');
  const searchInput = document.getElementById('lecturerSearchInput');
  const statusFilter = document.getElementById('lecturerStatusFilter');
  const refreshBtn = document.getElementById('refreshLecturerBtn');

  const modal = document.getElementById('feedbackModal');
  const feedbackForm = document.getElementById('feedbackForm');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');

  let cachedAppointments = [];

  const closeModal = () => {
    if (modal) modal.classList.remove('open');
    const errEl = document.getElementById('errFeedbackNotes');
    if (errEl) errEl.textContent = '';
  };

  const openFeedbackModal = (item, presetStatus = 'Approved') => {
    document.getElementById('feedbackAppointmentId').value = item.id;
    document.getElementById('modalStudentInfo').innerHTML =
      `<strong>${escapeHTML(item.student_name)}</strong> (${escapeHTML(item.nim)}) — ${escapeHTML(item.chapter)}`;
    document.getElementById('feedbackStatus').value = presetStatus;
    document.getElementById('feedbackScheduledAt').value = toDatetimeLocalValue(item.scheduled_at);
    document.getElementById('feedbackNotes').value = item.feedback || '';
    document.getElementById('errFeedbackNotes').textContent = '';
    modal.classList.add('open');
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Hapus jadwal bimbingan #${item.id} milik ${item.student_name} (${item.chapter})?\nTindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    try {
      await requestAPI(`/appointments/${item.id}`, { method: 'DELETE' });
      showToast(`Data bimbingan #${item.id} berhasil dihapus.`, 'success');
      await loadAppointments();
    } catch (err) {
      showToast(`Gagal menghapus data: ${err.message}`, 'error');
    }
  };

  const renderLecturerTable = () => {
    const keyword = (searchInput ? searchInput.value : '').toLowerCase().trim();
    const selectedStatus = statusFilter ? statusFilter.value : 'ALL';

    const filtered = cachedAppointments.filter(item => {
      const matchStatus = selectedStatus === 'ALL' || item.status === selectedStatus;
      const matchKeyword =
        !keyword ||
        (item.student_name || '').toLowerCase().includes(keyword) ||
        (item.nim || '').toLowerCase().includes(keyword) ||
        (item.lecturer_name || '').toLowerCase().includes(keyword) ||
        (item.chapter || '').toLowerCase().includes(keyword);
      return matchStatus && matchKeyword;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="9" class="empty-state">Tidak ada jadwal bimbingan yang sesuai filter.</td></tr>`;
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
        <td><a href="${escapeHTML(item.draft_url)}" target="_blank" rel="noopener noreferrer" class="draft-link">Buka Draf ↗</a></td>
        <td>${renderStatusBadge(item.status)}</td>
        <td>${item.feedback ? escapeHTML(item.feedback) : '<span style="color: var(--text-muted);">-</span>'}</td>
        <td>
          <div class="action-group">
            <button type="button" class="btn btn-success btn-sm" data-action="approve" data-id="${item.id}">✓ Setujui</button>
            <button type="button" class="btn btn-warning btn-sm" data-action="revision" data-id="${item.id}">✎ Revisi</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${item.id}">🗑 Hapus</button>
          </div>
        </td>
      </tr>
    `).join('');

    tableBody.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const action = btn.dataset.action;
        const target = cachedAppointments.find(x => Number(x.id) === id);
        if (!target) return;

        if (action === 'approve') {
          openFeedbackModal(target, 'Approved');
        } else if (action === 'revision') {
          openFeedbackModal(target, 'Revision');
        } else if (action === 'delete') {
          handleDelete(target);
        }
      });
    });
  };

  const loadAppointments = async () => {
    try {
      const res = await requestAPI('/appointments', { method: 'GET' });
      cachedAppointments = Array.isArray(res.data) ? res.data : [];
      renderLecturerTable();
    } catch (err) {
      tableBody.innerHTML = `<tr><td colspan="9" class="empty-state">Gagal memuat data: ${escapeHTML(err.message)}</td></tr>`;
      showToast(`Gagal memuat antrean bimbingan: ${err.message}`, 'error');
    }
  };

  if (feedbackForm) {
    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('feedbackAppointmentId').value;
      const status = document.getElementById('feedbackStatus').value;
      const scheduledAtRaw = document.getElementById('feedbackScheduledAt').value;
      const feedback = document.getElementById('feedbackNotes').value.trim();

      if (!feedback) {
        document.getElementById('errFeedbackNotes').textContent = 'Catatan atau feedback dosen wajib diisi.';
        return;
      }

      const payload = { status, feedback };
      if (scheduledAtRaw) {
        payload.scheduled_at = new Date(scheduledAtRaw).toISOString();
      }

      const saveBtn = document.getElementById('saveFeedbackBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';

      try {
        await requestAPI(`/appointments/${id}/feedback`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showToast(`Status bimbingan #${id} diperbarui menjadi ${status}.`, 'success');
        closeModal();
        await loadAppointments();
      } catch (err) {
        showToast(`Gagal menyimpan tanggapan: ${err.message}`, 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Simpan Tanggapan';
      }
    });
  }

  if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
  if (cancelModalBtn) cancelModalBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (searchInput) searchInput.addEventListener('input', renderLecturerTable);
  if (statusFilter) statusFilter.addEventListener('change', renderLecturerTable);
  if (refreshBtn) refreshBtn.addEventListener('click', () => {
    loadAppointments();
    showToast('Data bimbingan diperbarui', 'info');
  });

  await loadAppointments();
}

/* ================= ROUTER HALAMAN ================= */
function routePageInit() {
  const page = document.body.dataset.page;
  if (page === 'login') {
    initLoginPage();
  } else if (page === 'dashboard') {
    initDashboardPage();
  } else if (page === 'mahasiswa') {
    initMahasiswaPage();
  } else if (page === 'dosen') {
    initDosenPage();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!enforceAuthGuard()) return;
  initGlobalUI();
  checkBackendHealth();
  routePageInit();
});