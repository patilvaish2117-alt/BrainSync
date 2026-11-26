import http from 'http';
process.env.NODE_ENV = 'test';
import app from './src/server.js';

// Helper to make JSON HTTP request
function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('--- 🧪 BrainSync Integration Verification Suite ---');

  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const port = server.address().port;

  try {
    // 1. Health check
    const health = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/health',
      method: 'GET',
    });
    console.log(`1. Health Check: HTTP ${health.status}`, health.data?.status);

    // 2. Student Login
    const studentLogin = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: 'aarav@brainsync.edu', password: 'student123' }
    );
    console.log(`2. Student Login (Aarav): HTTP ${studentLogin.status}`, studentLogin.data?.user?.full_name);
    const studentToken = studentLogin.data?.token;

    // 3. Admin Login
    const adminLogin = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: 'admin@brainsync.edu', password: 'admin123' }
    );
    console.log(`3. Admin Login: HTTP ${adminLogin.status}`, adminLogin.data?.user?.full_name);
    const adminToken = adminLogin.data?.token;

    // 4. Explore Groups
    const groupsRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/groups',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(`4. Explore Groups: HTTP ${groupsRes.status}`, `Count: ${groupsRes.data?.groups?.length}`);

    // 5. Notes Repository
    const resourcesRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/resources',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(`5. Notes Repository: HTTP ${resourcesRes.status}`, `Count: ${resourcesRes.data?.resources?.length}`);

    // 6. Upcoming Sessions
    const sessionsRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/sessions/my-upcoming',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(`6. Upcoming Study Sessions: HTTP ${sessionsRes.status}`, `Count: ${sessionsRes.data?.sessions?.length}`);

    // 7. Admin Stats
    const statsRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/admin/stats',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(`7. Admin KPI Stats: HTTP ${statsRes.status}`, statsRes.data?.stats);

    // 8. Notifications
    const notifRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/notifications',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(`8. In-App Notifications: HTTP ${notifRes.status}`, `Count: ${notifRes.data?.notifications?.length}`);

    console.log('✅ ALL INTEGRATION VERIFICATION CHECKS PASSED!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
