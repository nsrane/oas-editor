import React, { useState, useEffect } from 'react';
import { 
  Wand2, 
  X, 
  Settings, 
  Play, 
  AlertCircle, 
  CheckCircle, 
  Loader2,
  Eye,
  EyeOff,
  TestTube,
  Sparkles,
  Brain,
  Zap,
  Lock,
  Crown
} from 'lucide-react';
import { LLMConfig, LLM_PROVIDERS, GenerationRequest } from '../types/llm';
import { llmService } from '../utils/llm-service';
import { OpenAPISpec } from '../types/openapi';
import { useAuth } from '../hooks/useAuth';
import { LoginDialog } from './auth/LoginDialog';

interface GenerateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (spec: OpenAPISpec) => void;
}

const EXAMPLE_PROMPTS = [
  "Create a REST API for a blog platform with posts, comments, and users",
  "Design an e-commerce API with products, orders, and customer management",
  "Build a task management API with projects, tasks, and team collaboration",
  "Create a social media API with posts, likes, follows, and messaging",
  "Design a booking system API for hotels with rooms, reservations, and payments"
];

export const GenerateDialog: React.FC<GenerateDialogProps> = ({
  isOpen,
  onClose,
  onGenerate
}) => {
  const { authState } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [config, setConfig] = useState<LLMConfig>({
    provider: 'openai',
    apiKey: '',
    model: 'gpt-4'
  });
  const [showConfig, setShowConfig] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  // Load saved config from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem('llm-config');
    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig);
        setConfig(parsed);
      } catch (error) {
        console.error('Failed to load saved LLM config:', error);
      }
    }
  }, []);

  // Save config to localStorage
  const saveConfig = (newConfig: LLMConfig) => {
    setConfig(newConfig);
    localStorage.setItem('llm-config', JSON.stringify(newConfig));
  };

  const selectedProvider = LLM_PROVIDERS.find(p => p.id === config.provider);

  const handleProviderChange = (providerId: string) => {
    const provider = LLM_PROVIDERS.find(p => p.id === providerId);
    if (provider) {
      const newConfig = {
        ...config,
        provider: providerId,
        model: provider.defaultModel,
        baseUrl: provider.baseUrl
      };
      saveConfig(newConfig);
      setTestResult(null);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    setError(null);

    try {
      const result = await llmService.testConnection(config);
      setTestResult(result);
    } catch (error) {
      setTestResult({
        success: false,
        error: error instanceof Error ? error.message : 'Test failed'
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleGenerate = async () => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }

    if (!prompt.trim()) {
      setError('Please enter a prompt describing your API');
      return;
    }

    if (!config.apiKey && config.provider !== 'ollama') {
      setError('Please configure your API key first');
      setShowConfig(true);
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const request: GenerationRequest = {
        prompt: prompt.trim(),
        config
      };

      const result = await llmService.generateOpenAPI(request);

      if (result.success && result.spec) {
        // Validate that it's a proper OpenAPI spec
        if (!result.spec.openapi || !result.spec.info || !result.spec.paths) {
          throw new Error('Generated specification is not a valid OpenAPI document');
        }

        onGenerate(result.spec);
        onClose();
        setPrompt('');
      } else {
        setError(result.error || 'Failed to generate OpenAPI specification');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClose = () => {
    onClose();
    setPrompt('');
    setError(null);
    setTestResult(null);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <Wand2 className="w-5 h-5 mr-2 text-purple-600" />
              Generate OpenAPI with AI
              <Crown className="w-4 h-4 ml-2 text-yellow-500" />
              {!authState.isAuthenticated && (
                <Lock className="w-4 h-4 ml-2 text-gray-400" />
              )}
            </h2>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Authentication Notice */}
            {!authState.isAuthenticated && (
              <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Crown className="w-5 h-5 text-purple-600 mr-2" />
                  <div>
                    <h4 className="font-medium text-purple-900">Premium Feature - Sign In Required</h4>
                    <p className="text-sm text-purple-800 mt-1">
                      AI-powered API generation is available to authenticated users. Sign in to unlock this powerful feature.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLoginDialog(true)}
                  className="mt-3 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all text-sm"
                >
                  <Crown className="w-4 h-4 inline mr-1" />
                  Sign In to Generate
                </button>
              </div>
            )}

            {/* LLM Configuration Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Brain className="w-5 h-5 text-blue-600" />
                <span className="font-medium text-gray-900">
                  Provider: {selectedProvider?.name}
                </span>
                {testResult?.success && (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                )}
              </div>
              <button
                onClick={() => setShowConfig(!showConfig)}
                disabled={!authState.isAuthenticated}
                className={`flex items-center px-3 py-2 text-sm rounded-lg transition-colors ${
                  authState.isAuthenticated
                    ? 'bg-gray-100 hover:bg-gray-200'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                <Settings className="w-4 h-4 mr-1" />
                Configure
              </button>
            </div>

            {/* LLM Configuration Panel */}
            {showConfig && authState.isAuthenticated && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
                <h3 className="font-medium text-gray-900">LLM Configuration</h3>
                
                {/* Provider Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Provider
                  </label>
                  <select
                    value={config.provider}
                    onChange={(e) => handleProviderChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {LLM_PROVIDERS.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name}
                      </option>
                    ))}
                  </select>
                  
                  {/* Provider-specific info */}
                  {config.provider === 'groq' && (
                    <p className="mt-1 text-xs text-gray-600">
                      Groq offers fast inference with competitive models. Get your API key from{' '}
                      <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        console.groq.com
                      </a>
                    </p>
                  )}
                  {config.provider === 'ollama' && (
                    <p className="mt-1 text-xs text-gray-600">
                      Make sure Ollama is running locally with: <code className="bg-gray-200 px-1 rounded">ollama serve</code>
                    </p>
                  )}
                </div>

                {/* Model Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Model
                  </label>
                  <select
                    value={config.model}
                    onChange={(e) => saveConfig({ ...config, model: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {selectedProvider?.models.map(model => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                  
                  {/* Model-specific info for Groq */}
                  {config.provider === 'groq' && (
                    <div className="mt-1 text-xs text-gray-600">
                      {config.model === 'llama3-70b-8192' && 'Recommended: Best balance of quality and speed'}
                      {config.model === 'llama3-8b-8192' && 'Fastest inference, good for simple tasks'}
                      {config.model === 'mixtral-8x7b-32768' && 'Large context window, good for complex APIs'}
                      {config.model === 'gemma-7b-it' && 'Google\'s Gemma model, good alternative'}
                    </div>
                  )}
                </div>

                {/* API Key */}
                {selectedProvider?.apiKeyRequired && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      API Key
                    </label>
                    <div className="relative">
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        value={config.apiKey}
                        onChange={(e) => saveConfig({ ...config, apiKey: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter your API key"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Base URL for custom providers */}
                {(config.provider === 'custom' || config.provider === 'ollama') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Base URL
                    </label>
                    <input
                      type="url"
                      value={config.baseUrl || ''}
                      onChange={(e) => saveConfig({ ...config, baseUrl: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder={selectedProvider?.baseUrl || 'https://api.example.com'}
                    />
                  </div>
                )}

                {/* Test Connection */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={handleTestConnection}
                    disabled={isTesting || (!config.apiKey && config.provider !== 'ollama')}
                    className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <TestTube className="w-4 h-4 mr-1" />
                        Test Connection
                      </>
                    )}
                  </button>

                  {testResult && (
                    <div className={`flex items-center text-sm ${
                      testResult.success ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {testResult.success ? (
                        <>
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Connection successful
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 mr-1" />
                          {testResult.error}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Prompt Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Describe your API
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                disabled={!authState.isAuthenticated}
                className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  !authState.isAuthenticated ? 'bg-gray-100 text-gray-500' : ''
                }`}
                placeholder={authState.isAuthenticated 
                  ? "Describe the API you want to create. Be specific about endpoints, data models, and functionality..."
                  : "Sign in to use AI generation..."
                }
              />
            </div>

            {/* Example Prompts */}
            {authState.isAuthenticated && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                  <Sparkles className="w-4 h-4 mr-1" />
                  Example Prompts
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {EXAMPLE_PROMPTS.map((example, index) => (
                    <button
                      key={index}
                      onClick={() => setPrompt(example)}
                      className="text-left p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors text-sm"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                  <span className="text-sm text-red-800">{error}</span>
                </div>
              </div>
            )}

            {/* Generation Tips */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2 flex items-center">
                <Zap className="w-4 h-4 mr-1" />
                Tips for better results
              </h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Be specific about the domain and use case</li>
                <li>• Mention key entities and their relationships</li>
                <li>• Specify authentication requirements if needed</li>
                <li>• Include any special features or constraints</li>
                <li>• Mention if you need specific HTTP methods or status codes</li>
              </ul>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim() || (!config.apiKey && config.provider !== 'ollama') || !authState.isAuthenticated}
              className="flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Generate API
                </>
              )}
            </button>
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