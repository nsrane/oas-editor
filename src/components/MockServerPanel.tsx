import React, { useState, useEffect } from 'react';
import { Server, Play, Store as Stop, Copy, Check, ExternalLink, Key, Clock, Activity, AlertCircle, CheckCircle, RefreshCw, Trash2, Settings, Code, Globe, Lock, Crown } from 'lucide-react';
import { OpenAPISpec } from '../types/openapi';
import { useAuth } from '../hooks/useAuth';
import { LoginDialog } from './auth/LoginDialog';

interface MockServerPanelProps {
  spec: OpenAPISpec;
}

interface MockAPI {
  id: string;
  name: string;
  baseUrl: string;
  apiKey?: string;
  createdAt: string;
  lastUsed: string;
  requestCount: number;
  endpoints: number;
  status: 'active' | 'inactive' | 'error';
}

interface MockEndpoint {
  path: string;
  method: string;
  summary?: string;
  mockUrl: string;
}

export const MockServerPanel: React.FC<MockServerPanelProps> = ({ spec }) => {
  const { authState } = useAuth();
  const [mockAPIs, setMockAPIs] = useState<MockAPI[]>([]);
  const [currentMock, setCurrentMock] = useState<MockAPI | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<'online' | 'offline' | 'checking'>('checking');
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  const MOCK_SERVER_URL = 'http://localhost:3001';

  // Check server status
  const checkServerStatus = async () => {
    try {
      const response = await fetch(`${MOCK_SERVER_URL}/health`);
      setServerStatus(response.ok ? 'online' : 'offline');
    } catch {
      setServerStatus('offline');
    }
  };

  // Load mock APIs
  const loadMockAPIs = async () => {
    if (serverStatus !== 'online' || !authState.isAuthenticated) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`${MOCK_SERVER_URL}/api/mock/list`);
      if (response.ok) {
        const data = await response.json();
        setMockAPIs(data.mocks.map((mock: any) => ({
          ...mock,
          status: 'active' as const
        })));
      }
    } catch (err) {
      console.error('Failed to load mock APIs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Create mock API
  const createMockAPI = async () => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }

    setIsCreating(true);
    setError(null);
    
    try {
      const response = await fetch(`${MOCK_SERVER_URL}/api/mock/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          spec,
          name: spec.info.title
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create mock API');
      }
      
      const data = await response.json();
      const newMock: MockAPI = {
        id: data.mockId,
        name: spec.info.title,
        baseUrl: data.baseUrl,
        apiKey: data.apiKey,
        createdAt: new Date().toISOString(),
        lastUsed: new Date().toISOString(),
        requestCount: 0,
        endpoints: data.endpoints,
        status: 'active'
      };
      
      setCurrentMock(newMock);
      await loadMockAPIs();
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create mock API');
    } finally {
      setIsCreating(false);
    }
  };

  // Delete mock API
  const deleteMockAPI = async (mockId: string) => {
    if (!authState.isAuthenticated) return;

    try {
      const response = await fetch(`${MOCK_SERVER_URL}/api/mock/${mockId}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        setMockAPIs(prev => prev.filter(mock => mock.id !== mockId));
        if (currentMock?.id === mockId) {
          setCurrentMock(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete mock API:', err);
    }
  };

  // Copy to clipboard
  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(label);
      setTimeout(() => setCopiedText(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Generate mock endpoints
  const generateMockEndpoints = (): MockEndpoint[] => {
    if (!currentMock) return [];
    
    const endpoints: MockEndpoint[] = [];
    
    Object.entries(spec.paths).forEach(([path, pathItem]) => {
      const httpMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];
      
      httpMethods.forEach(method => {
        const operation = pathItem[method];
        if (operation) {
          endpoints.push({
            path,
            method: method.toUpperCase(),
            summary: operation.summary,
            mockUrl: `${currentMock.baseUrl}${path}`
          });
        }
      });
    });
    
    return endpoints;
  };

  // Generate curl examples
  const generateCurlExample = (endpoint: MockEndpoint) => {
    const method = endpoint.method.toLowerCase();
    let curl = `curl -X ${endpoint.method}`;
    
    if (currentMock?.apiKey) {
      curl += ` -H "X-API-Key: ${currentMock.apiKey}"`;
    }
    
    if (method === 'post' || method === 'put' || method === 'patch') {
      curl += ` -H "Content-Type: application/json"`;
      curl += ` -d '{"example": "data"}'`;
    }
    
    curl += ` "${endpoint.mockUrl}"`;
    
    return curl;
  };

  useEffect(() => {
    checkServerStatus();
    const interval = setInterval(checkServerStatus, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (serverStatus === 'online' && authState.isAuthenticated) {
      loadMockAPIs();
    }
  }, [serverStatus, authState.isAuthenticated]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
      case 'active':
        return 'text-green-600';
      case 'offline':
      case 'inactive':
        return 'text-red-600';
      case 'error':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
      case 'active':
        return <CheckCircle className="w-4 h-4" />;
      case 'offline':
      case 'inactive':
        return <AlertCircle className="w-4 h-4" />;
      case 'checking':
        return <RefreshCw className="w-4 h-4 animate-spin" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  const mockEndpoints = generateMockEndpoints();

  return (
    <>
      <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <Server className="w-5 h-5 mr-2 text-blue-600" />
              Mock Server
              <Crown className="w-4 h-4 ml-2 text-yellow-500" />
              {!authState.isAuthenticated && (
                <Lock className="w-4 h-4 ml-2 text-gray-400" />
              )}
            </h2>
            <button
              onClick={checkServerStatus}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
              title="Refresh Status"
            >
              <RefreshCw className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {/* Authentication Notice */}
          {!authState.isAuthenticated && (
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-3 mb-3">
              <div className="flex items-center">
                <Crown className="w-4 h-4 text-purple-600 mr-2" />
                <div>
                  <h4 className="font-medium text-purple-900 text-sm">Premium Feature</h4>
                  <p className="text-xs text-purple-800 mt-1">
                    Sign in to create and manage mock APIs for testing.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowLoginDialog(true)}
                className="mt-2 w-full px-3 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all text-sm"
              >
                <Crown className="w-4 h-4 inline mr-1" />
                Sign In for Mock Server
              </button>
            </div>
          )}

          {/* Server Status */}
          <div className={`flex items-center space-x-2 mb-3 ${getStatusColor(serverStatus)}`}>
            {getStatusIcon(serverStatus)}
            <span className="text-sm font-medium">
              Server {serverStatus === 'online' ? 'Online' : serverStatus === 'offline' ? 'Offline' : 'Checking...'}
            </span>
          </div>

          {serverStatus === 'offline' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
              <div className="flex items-center">
                <AlertCircle className="w-4 h-4 text-yellow-600 mr-2" />
                <span className="text-sm text-yellow-800">
                  Mock server is offline. Run: <code className="bg-yellow-100 px-1 rounded">npm run mock-server</code>
                </span>
              </div>
            </div>
          )}

          {/* Create Mock Button */}
          {serverStatus === 'online' && authState.isAuthenticated && (
            <button
              onClick={createMockAPI}
              disabled={isCreating || Object.keys(spec.paths).length === 0}
              className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Creating Mock...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Create Mock API
                </>
              )}
            </button>
          )}

          {error && (
            <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-center">
                <AlertCircle className="w-4 h-4 text-red-600 mr-2" />
                <span className="text-sm text-red-800">{error}</span>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {!authState.isAuthenticated ? (
            <div className="p-4 text-center">
              <Server className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Mock Server</h3>
              <p className="text-gray-600 mb-4 text-sm">
                Generate realistic mock APIs from your OpenAPI specifications for testing and development.
              </p>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center justify-center">
                  <Settings className="w-4 h-4 mr-2" />
                  Realistic data generation
                </div>
                <div className="flex items-center justify-center">
                  <Clock className="w-4 h-4 mr-2" />
                  Automatic latency simulation
                </div>
                <div className="flex items-center justify-center">
                  <Key className="w-4 h-4 mr-2" />
                  API key authentication
                </div>
              </div>
            </div>
          ) : currentMock ? (
            <div className="p-4 space-y-6">
              {/* Current Mock Info */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-green-900">Active Mock API</h3>
                  <div className="flex items-center space-x-1 text-green-600">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm">Live</span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-green-800">Base URL</label>
                    <div className="flex items-center space-x-2 mt-1">
                      <code className="flex-1 bg-green-100 text-green-800 px-2 py-1 rounded text-sm font-mono">
                        {currentMock.baseUrl}
                      </code>
                      <button
                        onClick={() => copyToClipboard(currentMock.baseUrl, 'baseUrl')}
                        className="p-1 hover:bg-green-200 rounded transition-colors"
                      >
                        {copiedText === 'baseUrl' ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <Copy className="w-4 h-4 text-green-600" />
                        )}
                      </button>
                    </div>
                  </div>

                  {currentMock.apiKey && (
                    <div>
                      <label className="text-sm font-medium text-green-800">API Key</label>
                      <div className="flex items-center space-x-2 mt-1">
                        <code className="flex-1 bg-green-100 text-green-800 px-2 py-1 rounded text-sm font-mono">
                          {currentMock.apiKey}
                        </code>
                        <button
                          onClick={() => copyToClipboard(currentMock.apiKey!, 'apiKey')}
                          className="p-1 hover:bg-green-200 rounded transition-colors"
                        >
                          {copiedText === 'apiKey' ? (
                            <Check className="w-4 h-4 text-green-600" />
                          ) : (
                            <Copy className="w-4 h-4 text-green-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-green-700">Endpoints:</span>
                      <span className="ml-1 font-medium">{currentMock.endpoints}</span>
                    </div>
                    <div>
                      <span className="text-green-700">Requests:</span>
                      <span className="ml-1 font-medium">{currentMock.requestCount}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mock Endpoints */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Available Endpoints</h4>
                <div className="space-y-2">
                  {mockEndpoints.map((endpoint, index) => {
                    const methodColor = {
                      GET: 'bg-blue-100 text-blue-800',
                      POST: 'bg-green-100 text-green-800',
                      PUT: 'bg-yellow-100 text-yellow-800',
                      DELETE: 'bg-red-100 text-red-800',
                      PATCH: 'bg-purple-100 text-purple-800'
                    }[endpoint.method] || 'bg-gray-100 text-gray-800';

                    return (
                      <div key={index} className="border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${methodColor}`}>
                            {endpoint.method}
                          </span>
                          <code className="text-sm font-mono text-gray-800">{endpoint.path}</code>
                        </div>
                        
                        {endpoint.summary && (
                          <p className="text-sm text-gray-600 mb-2">{endpoint.summary}</p>
                        )}
                        
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => copyToClipboard(endpoint.mockUrl, `url-${index}`)}
                            className="flex-1 text-left bg-gray-50 hover:bg-gray-100 px-2 py-1 rounded text-sm font-mono transition-colors"
                          >
                            {endpoint.mockUrl}
                          </button>
                          <button
                            onClick={() => copyToClipboard(endpoint.mockUrl, `url-${index}`)}
                            className="p-1 hover:bg-gray-200 rounded transition-colors"
                          >
                            {copiedText === `url-${index}` ? (
                              <Check className="w-4 h-4 text-green-600" />
                            ) : (
                              <Copy className="w-4 h-4 text-gray-600" />
                            )}
                          </button>
                          <a
                            href={endpoint.mockUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 hover:bg-gray-200 rounded transition-colors"
                            title="Open in new tab"
                          >
                            <ExternalLink className="w-4 h-4 text-gray-600" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Usage Examples */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Usage Examples</h4>
                <div className="space-y-3">
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <h5 className="text-sm font-medium text-gray-800 mb-2">JavaScript Fetch</h5>
                    <code className="block text-xs font-mono text-gray-700 whitespace-pre-wrap">
{`fetch('${currentMock.baseUrl}/example', {
  headers: {
    'X-API-Key': '${currentMock.apiKey}',
    'Content-Type': 'application/json'
  }
})`}
                    </code>
                    <button
                      onClick={() => copyToClipboard(`fetch('${currentMock.baseUrl}/example', {\n  headers: {\n    'X-API-Key': '${currentMock.apiKey}',\n    'Content-Type': 'application/json'\n  }\n})`, 'fetch')}
                      className="mt-2 text-xs text-blue-600 hover:text-blue-800"
                    >
                      {copiedText === 'fetch' ? 'Copied!' : 'Copy'}
                    </button>
                  </div>

                  {mockEndpoints.length > 0 && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                      <h5 className="text-sm font-medium text-gray-800 mb-2">cURL Example</h5>
                      <code className="block text-xs font-mono text-gray-700 whitespace-pre-wrap">
                        {generateCurlExample(mockEndpoints[0])}
                      </code>
                      <button
                        onClick={() => copyToClipboard(generateCurlExample(mockEndpoints[0]), 'curl')}
                        className="mt-2 text-xs text-blue-600 hover:text-blue-800"
                      >
                        {copiedText === 'curl' ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Advanced Features */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Advanced Features</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Settings className="w-4 h-4" />
                    <span>Add <code>?_error=404</code> to simulate error responses</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4" />
                    <span>Automatic 100-600ms latency simulation</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Code className="w-4 h-4" />
                    <span>Realistic data generation from schemas</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Key className="w-4 h-4" />
                    <span>API key authentication required</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin text-gray-400 mr-2" />
                  <span className="text-gray-600">Loading mock APIs...</span>
                </div>
              ) : mockAPIs.length > 0 ? (
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Existing Mock APIs</h4>
                  <div className="space-y-2">
                    {mockAPIs.map((mock) => (
                      <div key={mock.id} className="border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="font-medium text-gray-800">{mock.name}</h5>
                          <div className="flex items-center space-x-1">
                            <button
                              onClick={() => setCurrentMock(mock)}
                              className="p-1 hover:bg-gray-200 rounded transition-colors"
                              title="Select Mock"
                            >
                              <Play className="w-4 h-4 text-green-600" />
                            </button>
                            <button
                              onClick={() => deleteMockAPI(mock.id)}
                              className="p-1 hover:bg-red-100 rounded transition-colors"
                              title="Delete Mock"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                          </div>
                        </div>
                        <div className="text-sm text-gray-600">
                          <div>{mock.endpoints} endpoints</div>
                          <div>{mock.requestCount} requests</div>
                          <div>Created {new Date(mock.createdAt).toLocaleDateString()}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Server className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Mock APIs</h3>
                  <p className="text-gray-600 mb-4">
                    Create a mock API from your OpenAPI specification to start testing your frontend.
                  </p>
                  {Object.keys(spec.paths).length === 0 && (
                    <p className="text-sm text-yellow-600">
                      Add some paths to your API specification first.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="p-3 border-t border-gray-200 bg-gray-50 text-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">
                Mock Server: <span className={`font-medium ${getStatusColor(serverStatus)}`}>
                  {serverStatus}
                </span>
              </span>
            </div>
            <div className="flex items-center space-x-1 text-gray-500">
              <Globe className="w-4 h-4" />
              <span>localhost:3001</span>
            </div>
          </div>
        </div>
      </div>

      <LoginDialog
        isOpen={showLoginDialog}
        onClose={() => setShowLoginDialog(false)}
      />
    </>
  );
};