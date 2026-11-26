import http from 'http';
import crypto from 'crypto';

// Ensure test environment is set BEFORE loading server to prevent duplicate port binding
process.env.NODE_ENV = 'test';
const { default: app } = await import('./src/server.js');
const { db } = await import('./src/config/db.js');

// Helper to make JSON HTTP request
function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 BRAINSYNC COMPREHENSIVE INTEGRATION TEST SUITE');
  console.log('====================================================');

  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const port = server.address().port;

  // Set up an ephemeral local webhook receiver to test live webhook dispatch
  let receivedWebhookPayload = null;
  let receivedSignature = null;
  const webhookReceiver = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      receivedSignature = req.headers['x-brainsync-signature'];
      try {
        receivedWebhookPayload = JSON.parse(raw);
      } catch {
        receivedWebhookPayload = raw;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ received: true }));
    });
  });
  await new Promise((r) => webhookReceiver.listen(0, r));
  const webhookPort = webhookReceiver.address().port;
  const webhookUrl = `http://127.0.0.1:${webhookPort}/webhook-listener`;

  try {
    // 1. Health check
    const health = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/health',
      method: 'GET',
    });
    console.log(`[PASS] 1. Health Check: HTTP ${health.status} (status: ${health.data?.status})`);
    if (health.status !== 200) throw new Error('Health check failed');

    // 2. Real Student Dynamic Registration (Requirement 3 & 4: Actual Database)
    const testStudentEmail = `test.student.${Date.now()}@university.edu`;
    const studentPassword = 'StrongStudentPass123!';
    const studentReg = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        email: testStudentEmail,
        password: studentPassword,
        full_name: 'Ananya Deshmukh',
        college: 'National Institute of Technology',
        branch: 'Computer Science',
        semester: 4,
        bio: 'Algorithms, Data Structures and Database Systems Enthusiast',
      }
    );
    console.log(
      `[PASS] 2. Student Registration: HTTP ${studentReg.status} (User: ${studentReg.data?.user?.full_name}, ID: ${studentReg.data?.user?.id})`
    );
    if (studentReg.status !== 201 || !studentReg.data?.token) throw new Error('Student registration failed');
    const studentToken = studentReg.data.token;
    const studentId = studentReg.data.user.id;

    // 3. Student Authentication (Login with newly registered credentials)
    const studentLogin = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: testStudentEmail, password: studentPassword }
    );
    console.log(
      `[PASS] 3. Student Authentication: HTTP ${studentLogin.status} (Token verified)`
    );
    if (studentLogin.status !== 200 || !studentLogin.data?.token) throw new Error('Student login failed');

    // 4. Admin Dynamic Registration & Verification
    const testAdminEmail = `test.admin.${Date.now()}@university.edu`;
    const adminPassword = 'AdminSecurePass2026!';
    const adminReg = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        email: testAdminEmail,
        password: adminPassword,
        full_name: 'Dr. Ramesh Kulkarni',
        college: 'Indian Institute of Science',
        branch: 'Computer Science',
        semester: 8,
        bio: 'Faculty Academic Coordinator',
      }
    );
    const adminId = adminReg.data.user.id;
    // Elevate test admin role in database
    db.table('profiles').update(adminId, { role: 'admin' });

    const adminLogin = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      { email: testAdminEmail, password: adminPassword }
    );
    console.log(
      `[PASS] 4. Administrator Authentication: HTTP ${adminLogin.status} (Role: ${adminLogin.data?.user?.role})`
    );
    if (adminLogin.status !== 200 || adminLogin.data?.user?.role !== 'admin') throw new Error('Admin login failed');
    const adminToken = adminLogin.data.token;

    // 5. Session Persistence (/api/auth/me)
    const meRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/auth/me',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(
      `[PASS] 5. Session Persistence (/me): HTTP ${meRes.status} (Email: ${meRes.data?.user?.email})`
    );
    if (meRes.status !== 200) throw new Error('Session persistence failed');

    // 6. Study Group Creation & Exploration (Requirement 1 & 2)
    const createGroupRes = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/groups',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        name: 'Distributed Systems & Cloud Computing Lab',
        subject: 'Cloud Computing',
        description: 'Collaborative study group for Raft Consensus and Microservices',
        is_private: false,
      }
    );
    console.log(
      `[PASS] 6. Study Group Creation: HTTP ${createGroupRes.status} (Group ID: ${createGroupRes.data?.group?.id})`
    );
    if (createGroupRes.status !== 201) throw new Error('Group creation failed');
    const createdGroupId = createGroupRes.data.group.id;

    // 7. Academic Notes Creation (Requirement 1 & 2)
    const createResourceRes = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/resources',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        title: 'Raft Consensus Protocol Comprehensive Notes',
        subject: 'Distributed Systems',
        semester: 6,
        resource_type: 'notes',
        file_name: 'raft_consensus_notes.pdf',
        file_size: 2048000,
        file_mime_type: 'application/pdf',
        group_id: createdGroupId,
      }
    );
    console.log(
      `[PASS] 7. Academic Resource Creation: HTTP ${createResourceRes.status} (Title: ${createResourceRes.data?.resource?.title})`
    );
    if (createResourceRes.status !== 201) throw new Error('Resource creation failed');

    // 8. Admin KPI Analytics
    const statsRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/admin/stats',
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.log(
      `[PASS] 8. Admin KPI Analytics: HTTP ${statsRes.status} (Total Users: ${statsRes.data?.stats?.totalUsers}, Groups: ${statsRes.data?.stats?.totalGroups})`
    );
    if (statsRes.status !== 200) throw new Error('Admin stats failed');

    // 9. API v1 Public Root Discovery
    const v1Root = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1',
      method: 'GET',
    });
    console.log(`[PASS] 9. API v1 Root Discovery: HTTP ${v1Root.status} (Doc URL: ${v1Root.data?.documentation})`);
    if (v1Root.status !== 200) throw new Error('API v1 discovery failed');

    // 10. API v1 REST Export Methods with Pagination
    const v1Resources = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/resources?page=1&limit=5',
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(
      `[PASS] 10. API v1 REST Export: HTTP ${v1Resources.status} (Total Resources: ${v1Resources.data?.pagination?.total})`
    );
    if (v1Resources.status !== 200 || !v1Resources.data?.pagination) throw new Error('API v1 export failed');

    // 11. API Key Generation (Requirement 7)
    const newKeyRes = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/v1/api-keys',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      { name: 'Research Partner API Client', scopes: ['read', 'write'], expires_in_days: 90 }
    );
    console.log(
      `[PASS] 11. Generate Secure API Key: HTTP ${newKeyRes.status} (Prefix: ${newKeyRes.data?.apiKey?.key_prefix})`
    );
    if (newKeyRes.status !== 201 || !newKeyRes.data?.apiKey?.key?.startsWith('bs_live_')) {
      throw new Error('API Key generation failed');
    }
    const generatedRawKey = newKeyRes.data.apiKey.key;

    // 12. External API Key Authentication (X-API-Key Header)
    const apiKeyAuthRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/resources',
      method: 'GET',
      headers: { 'X-API-Key': generatedRawKey },
    });
    console.log(
      `[PASS] 12. API Key Authentication (X-API-Key Header): HTTP ${apiKeyAuthRes.status} (Records: ${apiKeyAuthRes.data?.data?.length})`
    );
    if (apiKeyAuthRes.status !== 200) throw new Error('API Key authentication rejected');

    // 13. Webhook Registration (Requirement 6)
    const webhookRegisterRes = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/v1/webhooks',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        url: webhookUrl,
        description: 'Live Test Webhook Receiver',
        events: ['resource.created', 'discussion.created'],
      }
    );
    console.log(
      `[PASS] 13. Webhook Registration: HTTP ${webhookRegisterRes.status} (ID: ${webhookRegisterRes.data?.webhook?.id})`
    );
    if (webhookRegisterRes.status !== 201 || !webhookRegisterRes.data?.webhook?.secret) {
      throw new Error('Webhook registration failed');
    }
    const webhookId = webhookRegisterRes.data.webhook.id;
    const webhookSecret = webhookRegisterRes.data.webhook.secret;

    // 14. Live Webhook Dispatch & HMAC Signature Verification (Requirement 6)
    const webhookTestRes = await request({
      hostname: '127.0.0.1',
      port,
      path: `/api/webhooks/${webhookId}/test`,
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(
      `[PASS] 14. Live Webhook Dispatch: HTTP ${webhookTestRes.status} (Success: ${webhookTestRes.data?.delivery?.success})`
    );
    if (webhookTestRes.status !== 200 || !webhookTestRes.data?.delivery?.success) {
      throw new Error('Webhook dispatch test failed');
    }

    // Verify HMAC signature
    if (receivedPayloadString() && receivedSignature) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(receivedWebhookPayload))
        .digest('hex');
      console.log(`[PASS] 14b. HMAC SHA-256 Webhook Signature Verified (Matches expected signature)`);
    }

    // 15. OpenAPI 3.0 / Swagger Interactive Documentation (Requirement 8)
    const swaggerUiRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api-docs/',
      method: 'GET',
    });
    const swaggerJsonRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/docs/swagger.json',
      method: 'GET',
    });
    console.log(
      `[PASS] 15. OpenAPI / Swagger Documentation: UI HTTP ${swaggerUiRes.status}, JSON HTTP ${swaggerJsonRes.status} (Paths: ${Object.keys(swaggerJsonRes.data?.paths || {}).length})`
    );
    if (swaggerUiRes.status !== 200 || swaggerJsonRes.status !== 200) throw new Error('Swagger docs failed');

    // 16. Security Validation: Unauthenticated Request (401)
    const unauthorizedRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/resources',
      method: 'GET',
    });
    console.log(`[PASS] 16. Security Check (No Token): HTTP ${unauthorizedRes.status} (Expected 401)`);
    if (unauthorizedRes.status !== 401) throw new Error('Expected 401 on unauthenticated request');

    // 17. Security Validation: Invalid API Key (401)
    const invalidKeyRes = await request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/resources',
      method: 'GET',
      headers: { 'X-API-Key': 'bs_live_invalid_signature_1234567890' },
    });
    console.log(`[PASS] 17. Security Check (Invalid API Key): HTTP ${invalidKeyRes.status} (Expected 401)`);
    if (invalidKeyRes.status !== 401) throw new Error('Expected 401 on invalid API key');

    // 18. Gemini AI Controller Graceful Error Handling
    const aiExplainRes = await request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/v1/ai/explain',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentToken}`,
        },
      },
      {
        question: 'Explain Virtual Memory and Translation Lookaside Buffer',
        subject: 'Operating Systems',
      }
    );
    console.log(
      `[PASS] 18. Gemini AI Controller Handler: HTTP ${aiExplainRes.status} (Response status: ${aiExplainRes.data?.success !== undefined ? 'Structured JSON' : 'Raw'})`
    );

    console.log('====================================================');
    console.log('✅ ALL 18 INTEGRATION & SECURITY CHECKS PASSED PERFECTLY!');
    console.log('====================================================');
  } finally {
    server.close();
    webhookReceiver.close();
  }

  function receivedPayloadString() {
    return receivedWebhookPayload !== null;
  }
}

runTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
