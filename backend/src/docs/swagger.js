export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'BrainSync Academic Collaboration Platform API',
    version: '1.0.0',
    description: `## 🧠 BrainSync Academic REST API & Developer Services
Welcome to the BrainSync REST API documentation. BrainSync enables university students and institutions to synchronize coursework, share peer-reviewed study notes, prepare for examinations via live study circles, and integrate AI-assisted study workflows.

### 🔑 Authentication
BrainSync supports two authentication mechanisms for external integrations and frontend clients:
1. **API Key Authentication**: Provide header \`X-API-Key: bs_live_<token>\` generated via the Developer Portal or \`POST /api/v1/api-keys\`.
2. **JWT Bearer Token**: Provide header \`Authorization: Bearer <jwt_token>\` retrieved via \`POST /api/auth/login\`.

### ⚡ Webhook Notifications
External services can subscribe to real-time events (\`resource.created\`, \`discussion.created\`, \`session.scheduled\`, \`member.joined\`).
Every webhook payload is cryptographically signed using HMAC SHA-256 with the secret key generated upon webhook registration (\`whsec_...\`).
Verify the header: \`X-BrainSync-Signature: sha256=<hmac_digest>\`.`,
    contact: {
      name: 'BrainSync Academic Engineering Support',
      email: 'dev@brainsync.edu',
    },
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Current Environment API v1 Base Path',
    },
    {
      url: 'http://localhost:5000/api/v1',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'BrainSync Live API Key (e.g. bs_live_demo1234567890abcdef1234567890ab)',
      },
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Standard JSON Web Token (JWT) session token',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string', example: 'Invalid credentials or missing required fields.' },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 45 },
          totalPages: { type: 'integer', example: 5 },
          hasNext: { type: 'boolean', example: true },
          hasPrev: { type: 'boolean', example: false },
        },
      },
      Resource: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'res-1' },
          title: { type: 'string', example: 'Virtual Memory & Page Replacement Cheat Sheet' },
          description: { type: 'string', example: 'Concise 6-page summary covering LRU and TLB.' },
          subject: { type: 'string', example: 'Operating Systems' },
          semester: { type: 'integer', example: 6 },
          resource_type: { type: 'string', enum: ['notes', 'cheatsheet', 'past_paper', 'assignment', 'book'], example: 'cheatsheet' },
          file_url: { type: 'string', example: '/uploads/sample_virtual_memory_cheatsheet.pdf' },
          file_name: { type: 'string', example: 'virtual_memory_cheatsheet.pdf' },
          download_count: { type: 'integer', example: 42 },
          upvotes_count: { type: 'integer', example: 18 },
          uploader: {
            type: 'object',
            properties: {
              id: { type: 'string', example: 'u-student-1' },
              full_name: { type: 'string', example: 'Aarav Sharma' },
              college: { type: 'string', example: 'IIT Delhi' },
            },
          },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      Group: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'g-os-101' },
          name: { type: 'string', example: 'CS301 - Operating Systems Deep Dive' },
          description: { type: 'string', example: 'Study group covering Process Synchronization and Memory Management.' },
          subject: { type: 'string', example: 'Operating Systems' },
          memberCount: { type: 'integer', example: 3 },
          resourceCount: { type: 'integer', example: 1 },
          avatar_url: { type: 'string', example: 'https://images.unsplash.com/photo-1518770660439-4636190af475' },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      ApiKey: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'key-123' },
          name: { type: 'string', example: 'Production App Key' },
          key_prefix: { type: 'string', example: 'bs_live_4f89c0...' },
          scopes: { type: 'array', items: { type: 'string' }, example: ['read', 'write'] },
          is_active: { type: 'boolean', example: true },
          last_used_at: { type: 'string', format: 'date-time', nullable: true },
          expires_at: { type: 'string', format: 'date-time', nullable: true },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      Webhook: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'wh-123' },
          url: { type: 'string', example: 'https://my-app.edu/webhooks/brainsync' },
          description: { type: 'string', example: 'Library Event Listener' },
          secret: { type: 'string', example: 'whsec_a1b2c3d4...' },
          events: { type: 'array', items: { type: 'string' }, example: ['resource.created', 'discussion.created'] },
          is_active: { type: 'boolean', example: true },
          totalDeliveries: { type: 'integer', example: 12 },
          lastDeliveryStatus: { type: 'integer', example: 200 },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      AiExplainRequest: {
        type: 'object',
        required: ['question'],
        properties: {
          question: { type: 'string', example: 'Explain how virtual memory translates virtual addresses to physical addresses using TLB.' },
          subject: { type: 'string', example: 'Operating Systems' },
          context: { type: 'string', example: 'University undergraduate midterm exam preparation' },
        },
      },
      AiSummarizeRequest: {
        type: 'object',
        required: ['text'],
        properties: {
          text: { type: 'string', example: 'Paging is a memory management scheme that eliminates the need for contiguous allocation of physical memory...' },
          title: { type: 'string', example: 'Lecture 14: Paging & Segmentation' },
          subject: { type: 'string', example: 'Operating Systems' },
          target_length: { type: 'string', enum: ['concise', 'detailed'], example: 'concise' },
        },
      },
      AiQuizRequest: {
        type: 'object',
        required: ['topic'],
        properties: {
          topic: { type: 'string', example: 'Deadlock detection algorithms and Banker algorithm' },
          subject: { type: 'string', example: 'Operating Systems' },
          count: { type: 'integer', minimum: 1, maximum: 5, example: 3 },
        },
      },
    },
  },
  security: [
    { ApiKeyAuth: [] },
    { BearerAuth: [] },
  ],
  paths: {
    '/resources': {
      get: {
        summary: 'List Academic Resources (Paginated)',
        description: 'Retrieve verified study notes, cheat sheets, and past question papers with optional filtering by subject, semester, or search query.',
        tags: ['Academic Resources'],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Full-text query across title, description, and subject' },
          { name: 'subject', in: 'query', schema: { type: 'string' }, description: 'Filter by academic subject' },
          { name: 'semester', in: 'query', schema: { type: 'integer' }, description: 'Filter by university semester (1-8)' },
          { name: 'resource_type', in: 'query', schema: { type: 'string' }, description: 'Filter by resource type (notes, cheatsheet, past_paper)' },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['latest', 'upvotes', 'downloads'] }, description: 'Sort order' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Page number' },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 }, description: 'Items per page' },
        ],
        responses: {
          200: {
            description: 'Paginated list of academic resources',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Resource' } },
                    pagination: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      post: {
        summary: 'Upload / Create Academic Resource',
        description: 'Publish a new lecture note or study guide to the platform.',
        tags: ['Academic Resources'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'subject'],
                properties: {
                  title: { type: 'string', example: 'Distributed Systems Raft Consensus Guide' },
                  description: { type: 'string', example: 'Leader election, log replication, and safety properties.' },
                  subject: { type: 'string', example: 'Distributed Systems' },
                  semester: { type: 'integer', example: 6 },
                  resource_type: { type: 'string', example: 'cheatsheet' },
                  file_url: { type: 'string', example: '/uploads/sample_raft_guide.pdf' },
                  file_name: { type: 'string', example: 'raft_consensus.pdf' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Resource created successfully' },
          400: { description: 'Invalid input' },
        },
      },
    },
    '/resources/{id}': {
      get: {
        summary: 'Get Resource By ID',
        tags: ['Academic Resources'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Resource detail' },
          404: { description: 'Resource not found' },
        },
      },
      delete: {
        summary: 'Delete Resource',
        tags: ['Academic Resources'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Resource deleted' },
          403: { description: 'Permission denied' },
          404: { description: 'Not found' },
        },
      },
    },
    '/groups': {
      get: {
        summary: 'List Course Study Circles',
        tags: ['Study Groups'],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'subject', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: { description: 'List of available public study groups' },
        },
      },
    },
    '/groups/{id}': {
      get: {
        summary: 'Get Group Workspace Details',
        tags: ['Study Groups'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Group details with member & resource counts' },
          404: { description: 'Group not found' },
        },
      },
    },
    '/study-sessions': {
      get: {
        summary: 'List Upcoming Scheduled Study Sessions',
        tags: ['Study Sessions'],
        responses: {
          200: { description: 'List of live group study meetings and Google Meet links' },
        },
      },
    },
    '/ai/explain': {
      post: {
        summary: 'Gemini AI: Explain Academic Concept',
        description: 'Direct integration with Google Gemini API (gemini-2.5-flash) to provide step-by-step academic breakdowns and code examples.',
        tags: ['Gemini AI Study Assistant'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AiExplainRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Generated structured explanation' },
          400: { description: 'Missing question' },
          500: { description: 'Gemini API processing failure' },
        },
      },
    },
    '/ai/summarize': {
      post: {
        summary: 'Gemini AI: Summarize Notes & Cheatsheets',
        description: 'Distill lecture slides and text notes into high-yield exam preparation summaries.',
        tags: ['Gemini AI Study Assistant'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AiSummarizeRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Generated note summary' },
          400: { description: 'Missing notes text' },
        },
      },
    },
    '/ai/quiz': {
      post: {
        summary: 'Gemini AI: Generate Practice Quiz',
        description: 'Generate verified multiple-choice test questions with answer keys and explanations.',
        tags: ['Gemini AI Study Assistant'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AiQuizRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Structured JSON questions array' },
          400: { description: 'Missing topic' },
        },
      },
    },
    '/api-keys': {
      get: {
        summary: 'List Developer API Keys',
        description: 'Returns masked representations of API keys owned by authenticated user.',
        tags: ['API Key Authentication'],
        responses: {
          200: { description: 'List of active API keys' },
        },
      },
      post: {
        summary: 'Generate New API Key',
        description: 'Generates a secure 32-byte API key with `bs_live_` prefix. Note: The full raw key is ONLY revealed in this initial response.',
        tags: ['API Key Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Production Bot Key' },
                  scopes: { type: 'array', items: { type: 'string' }, example: ['read', 'write'] },
                  expires_in_days: { type: 'integer', example: 90 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Key generated successfully with one-time raw secret' },
        },
      },
    },
    '/api-keys/{id}/revoke': {
      patch: {
        summary: 'Revoke API Key',
        tags: ['API Key Authentication'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'API key deactivated' },
        },
      },
    },
    '/webhooks': {
      get: {
        summary: 'List Subscribed Webhooks',
        tags: ['Webhooks Engine'],
        responses: {
          200: { description: 'List of active webhooks' },
        },
      },
      post: {
        summary: 'Register New Webhook Endpoint',
        tags: ['Webhooks Engine'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['url'],
                properties: {
                  url: { type: 'string', example: 'https://webhook.site/my-endpoint' },
                  description: { type: 'string', example: 'College LMS Syncer' },
                  events: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['resource.created', 'discussion.created', 'session.scheduled'],
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Webhook registered with auto-generated signing secret' },
        },
      },
    },
    '/webhooks/{id}/test': {
      post: {
        summary: 'Dispatch Test Ping Event',
        description: 'Sends an immediate ping event to verify destination connectivity and HMAC signature.',
        tags: ['Webhooks Engine'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Test ping dispatched' },
        },
      },
    },
    '/webhooks/{id}/deliveries': {
      get: {
        summary: 'View Webhook Delivery & Retry Audit Logs',
        tags: ['Webhooks Engine'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Historical delivery logs' },
        },
      },
    },
    '/stats': {
      get: {
        summary: 'Platform Academic KPI Statistics',
        tags: ['System & Metadata'],
        responses: {
          200: { description: 'Platform counters for users, groups, downloads, and karma' },
        },
      },
    },
  },
};

export default swaggerDocument;
