
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

// Menghitung respons berdasarkan identitas kontainer backend.
const backendResponses = new Counter('backend_responses');

// URL dapat diubah melalui environment variable.
const BASE_URL = (__ENV.BASE_URL || 'http://localhost:8080')
  .replace(/\/+$/, '');

export const options = {
  // Skenario beban yang sama untuk pengujian 1 dan 3 replika.
  stages: [
    { duration: '20s', target: 10 },
    { duration: '30s', target: 10 },

    { duration: '20s', target: 25 },
    { duration: '30s', target: 25 },

    { duration: '20s', target: 50 },
    { duration: '30s', target: 50 },

    { duration: '15s', target: 0 },
  ],

  // Target performa awal.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
    checks: ['rate>0.99'],
  },

  summaryTrendStats: [
    'avg',
    'min',
    'med',
    'max',
    'p(90)',
    'p(95)',
    'p(99)',
  ],
};

// Mengambil identitas backend dari header Nginx.
function getContainerId(response) {
  return (
    response.headers['X-Handled-By'] ||
    response.headers['x-handled-by'] ||
    ''
  );
}

// Mencatat respons berdasarkan kontainer.
function recordBackend(response) {
  const containerId = getContainerId(response);

  if (containerId) {
    backendResponses.add(1, {
      container_id: containerId,
    });
  }
}

// Membaca JSON dengan aman.
function parseJson(response) {
  try {
    return response.json();
  } catch (error) {
    return null;
  }
}

export default function () {

  // 1. Pengujian health check.
  const health = http.get(`${BASE_URL}/health`, {
    headers: {
      Accept: 'application/json',
    },
    tags: {
      endpoint: 'health',
    },
    timeout: '10s',
  });

  const healthBody = parseJson(health);

  check(health, {
    'Health check mengembalikan HTTP 200':
      (r) => r.status === 200,

    'Health check memiliki status ok':
      () => healthBody !== null && healthBody.status === 'ok',

    'Health check memiliki container_id':
      () => healthBody !== null && Boolean(healthBody.container_id),

    'Health check memiliki X-Handled-By':
      (r) => Boolean(getContainerId(r)),
  });

  recordBackend(health);

  // 2. Pengujian daftar pengajuan bimbingan.
  const appointments = http.get(`${BASE_URL}/appointments`, {
    headers: {
      Accept: 'application/json',
    },
    tags: {
      endpoint: 'appointments',
    },
    timeout: '10s',
  });

  const appointmentBody = parseJson(appointments);

  check(appointments, {
    'Daftar bimbingan mengembalikan HTTP 200':
      (r) => r.status === 200,

    'Respons daftar bimbingan memiliki array data':
      () =>
        appointmentBody !== null &&
        Array.isArray(appointmentBody.data),

    'Respons daftar bimbingan memiliki container_id':
      () =>
        appointmentBody !== null &&
        Boolean(appointmentBody.container_id),

    'Daftar bimbingan memiliki X-Handled-By':
      (r) => Boolean(getContainerId(r)),
  });

  recordBackend(appointments);

  // Jeda antariterasi setiap Virtual User.
  sleep(1);
}
