import swaggerUi from 'swagger-ui-express';

export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'BrainSync Student Study & Resource Platform API',
    version: '1.0.0',
    description: `Official REST API documentation for BrainSync: Course study groups, peer-reviewed notes library, live discussions, study sessions, external developer API keys, webhooks, and Google Gemini AI integration.`,
  },
  servers: [
    { url: '/api', description: 'Student Application API' },
    { url: '/api/v1', description: 'Developer REST API v1' },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Platform Health Check',
        responses: { 200: { description: 'Platform is online and operational.' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Student Registration',
        responses: { 201: { description: 'Student account registered.' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Student Authentication',
        responses: { 200: { description: 'Authenticated with JWT token.' } },
      },
    },
    '/groups': {
      get: {
        summary: 'List Study Groups',
        responses: { 200: { description: 'List of active study groups.' } },
      },
      post: {
        summary: 'Create Study Group',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Study group created.' } },
      },
    },
    '/resources': {
      get: {
        summary: 'List Academic Resources',
        responses: { 200: { description: 'Resources list.' } },
      },
      post: {
        summary: 'Upload Academic Material',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Material uploaded.' } },
      },
    },
    '/v1/ai/tutor': {
      post: {
        summary: 'Google Gemini AI Study Assistant',
        responses: { 200: { description: 'AI pedagogical explanation returned.' } },
      },
    },
    '/v1/export/groups': {
      get: {
        summary: 'Export Study Groups Data',
        security: [{ ApiKeyAuth: [] }],
        responses: { 200: { description: 'Exported groups JSON.' } },
      },
    },
  },
};

export function setupSwagger(app) {
  app.get('/api/docs/swagger.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'BrainSync API Documentation',
  }));
}
