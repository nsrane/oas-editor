import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = process.env.MOCK_PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for mock configurations
const mockConfigurations = new Map();
const apiKeys = new Set();

// Generate API key
const generateApiKey = () => {
  return `mock_${uuidv4().replace(/-/g, '')}`;
};

// Middleware for API key validation
const validateApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;
  
  if (!apiKey) {
    return res.status(401).json({
      error: 'API key required',
      message: 'Please provide an API key in the X-API-Key header or apiKey query parameter'
    });
  }
  
  if (!apiKeys.has(apiKey)) {
    return res.status(403).json({
      error: 'Invalid API key',
      message: 'The provided API key is not valid'
    });
  }
  
  req.apiKey = apiKey;
  next();
};

// Generate realistic mock data based on schema
const generateMockData = (schema, examples = {}) => {
  if (!schema) {
    return { message: 'Success' };
  }
  
  // Use provided examples first
  if (schema.example !== undefined) {
    return schema.example;
  }
  
  if (examples && Object.keys(examples).length > 0) {
    const exampleKey = Object.keys(examples)[0];
    return examples[exampleKey].value || examples[exampleKey];
  }
  
  // Generate based on type
  switch (schema.type) {
    case 'string':
      if (schema.format === 'email') return 'user@example.com';
      if (schema.format === 'date') return new Date().toISOString().split('T')[0];
      if (schema.format === 'date-time') return new Date().toISOString();
      if (schema.format === 'uuid') return uuidv4();
      if (schema.format === 'uri') return 'https://example.com';
      if (schema.enum) return schema.enum[0];
      return schema.pattern ? 'sample-string' : 'Example string';
      
    case 'number':
    case 'integer':
      if (schema.minimum !== undefined) return schema.minimum;
      if (schema.maximum !== undefined) return Math.min(schema.maximum, 100);
      return schema.type === 'integer' ? 42 : 42.5;
      
    case 'boolean':
      return true;
      
    case 'array':
      const itemData = generateMockData(schema.items);
      return [itemData, itemData];
      
    case 'object':
      if (!schema.properties) return {};
      
      const obj = {};
      Object.entries(schema.properties).forEach(([key, propSchema]) => {
        obj[key] = generateMockData(propSchema);
      });
      return obj;
      
    default:
      return null;
  }
};

// Generate mock response for an operation
const generateMockResponse = (operation, statusCode = '200') => {
  const response = operation.responses?.[statusCode] || operation.responses?.['200'] || operation.responses?.default;
  
  if (!response) {
    return {
      status: parseInt(statusCode),
      data: { message: 'Success' }
    };
  }
  
  // Get content type (prefer JSON)
  const content = response.content;
  if (!content) {
    return {
      status: parseInt(statusCode),
      data: { message: response.description || 'Success' }
    };
  }
  
  const jsonContent = content['application/json'] || content['*/*'] || Object.values(content)[0];
  if (!jsonContent) {
    return {
      status: parseInt(statusCode),
      data: { message: response.description || 'Success' }
    };
  }
  
  const schema = jsonContent.schema;
  const examples = jsonContent.examples;
  
  return {
    status: parseInt(statusCode),
    data: generateMockData(schema, examples)
  };
};

// Create mock endpoints from OpenAPI spec
const createMockEndpoints = (spec, apiKey) => {
  const router = express.Router();
  
  // Add API key validation to all routes
  router.use(validateApiKey);
  
  Object.entries(spec.paths || {}).forEach(([path, pathItem]) => {
    const httpMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];
    
    httpMethods.forEach(method => {
      const operation = pathItem[method];
      if (!operation) return;
      
      // Convert OpenAPI path parameters to Express format
      const expressPath = path.replace(/{([^}]+)}/g, ':$1');
      
      router[method](expressPath, (req, res) => {
        try {
          // Add delay to simulate network latency
          const delay = Math.random() * 500 + 100; // 100-600ms
          
          setTimeout(() => {
            // Check for error simulation
            const forceError = req.query._error || req.headers['x-force-error'];
            if (forceError) {
              const errorCode = parseInt(forceError) || 500;
              const mockError = generateMockResponse(operation, errorCode.toString());
              return res.status(errorCode).json(mockError.data);
            }
            
            // Generate successful response
            const mockResponse = generateMockResponse(operation);
            
            // Add mock headers
            res.set({
              'X-Mock-Server': 'true',
              'X-Mock-Operation': operation.operationId || `${method}_${path}`,
              'X-Mock-Generated': new Date().toISOString()
            });
            
            res.status(mockResponse.status).json(mockResponse.data);
          }, delay);
          
        } catch (error) {
          console.error('Mock generation error:', error);
          res.status(500).json({
            error: 'Mock generation failed',
            message: error.message
          });
        }
      });
    });
  });
  
  return router;
};

// API Management Endpoints

// Create new mock API
app.post('/api/mock/create', (req, res) => {
  try {
    const { spec, name } = req.body;
    
    if (!spec || !spec.openapi) {
      return res.status(400).json({
        error: 'Invalid OpenAPI specification',
        message: 'Please provide a valid OpenAPI 3.0+ specification'
      });
    }
    
    const apiKey = generateApiKey();
    const mockId = uuidv4();
    
    // Store configuration
    mockConfigurations.set(mockId, {
      id: mockId,
      name: name || spec.info?.title || 'Unnamed API',
      spec,
      apiKey,
      createdAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
      requestCount: 0
    });
    
    apiKeys.add(apiKey);
    
    // Create and mount router
    const router = createMockEndpoints(spec, apiKey);
    app.use(`/mock/${mockId}`, router);
    
    res.json({
      success: true,
      mockId,
      apiKey,
      baseUrl: `http://localhost:${PORT}/mock/${mockId}`,
      endpoints: Object.keys(spec.paths || {}).length,
      message: 'Mock API created successfully'
    });
    
  } catch (error) {
    console.error('Error creating mock:', error);
    res.status(500).json({
      error: 'Failed to create mock API',
      message: error.message
    });
  }
});

// List mock APIs
app.get('/api/mock/list', (req, res) => {
  const mocks = Array.from(mockConfigurations.values()).map(config => ({
    id: config.id,
    name: config.name,
    baseUrl: `http://localhost:${PORT}/mock/${config.id}`,
    createdAt: config.createdAt,
    lastUsed: config.lastUsed,
    requestCount: config.requestCount,
    endpoints: Object.keys(config.spec.paths || {}).length
  }));
  
  res.json({ mocks });
});

// Get mock API details
app.get('/api/mock/:mockId', (req, res) => {
  const { mockId } = req.params;
  const config = mockConfigurations.get(mockId);
  
  if (!config) {
    return res.status(404).json({
      error: 'Mock API not found',
      message: 'The specified mock API does not exist'
    });
  }
  
  res.json({
    id: config.id,
    name: config.name,
    spec: config.spec,
    baseUrl: `http://localhost:${PORT}/mock/${mockId}`,
    createdAt: config.createdAt,
    lastUsed: config.lastUsed,
    requestCount: config.requestCount
  });
});

// Delete mock API
app.delete('/api/mock/:mockId', (req, res) => {
  const { mockId } = req.params;
  const config = mockConfigurations.get(mockId);
  
  if (!config) {
    return res.status(404).json({
      error: 'Mock API not found',
      message: 'The specified mock API does not exist'
    });
  }
  
  // Remove from storage
  mockConfigurations.delete(mockId);
  apiKeys.delete(config.apiKey);
  
  res.json({
    success: true,
    message: 'Mock API deleted successfully'
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    activeMocks: mockConfigurations.size,
    uptime: process.uptime()
  });
});

// Documentation endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'OpenAPI Mock Server',
    version: '1.0.0',
    description: 'Auto-generates mock endpoints from OpenAPI specifications',
    endpoints: {
      'POST /api/mock/create': 'Create a new mock API from OpenAPI spec',
      'GET /api/mock/list': 'List all mock APIs',
      'GET /api/mock/:mockId': 'Get mock API details',
      'DELETE /api/mock/:mockId': 'Delete a mock API',
      'GET /health': 'Health check'
    },
    usage: {
      createMock: 'POST /api/mock/create with { spec: {...}, name: "My API" }',
      accessMock: 'Use returned baseUrl with X-API-Key header',
      forceError: 'Add ?_error=404 or X-Force-Error header to simulate errors'
    }
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Mock Server running on http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}`);
  console.log(`💡 Create your first mock: POST http://localhost:${PORT}/api/mock/create`);
});

export default app;