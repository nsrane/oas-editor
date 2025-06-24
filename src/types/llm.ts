export interface LLMProvider {
  id: string;
  name: string;
  apiKeyRequired: boolean;
  models: string[];
  defaultModel: string;
  baseUrl?: string;
}

export interface LLMConfig {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface GenerationRequest {
  prompt: string;
  config: LLMConfig;
  context?: string;
}

export interface GenerationResponse {
  success: boolean;
  spec?: any;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export const LLM_PROVIDERS: LLMProvider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    apiKeyRequired: true,
    models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    defaultModel: 'gpt-4'
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    apiKeyRequired: true,
    models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
    defaultModel: 'claude-3-sonnet-20240229'
  },
  {
    id: 'groq',
    name: 'Groq',
    apiKeyRequired: true,
    models: ['llama3-8b-8192', 'llama3-70b-8192', 'mixtral-8x7b-32768', 'gemma-7b-it'],
    defaultModel: 'llama3-70b-8192',
    baseUrl: 'https://api.groq.com/openai'
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    apiKeyRequired: false,
    models: ['llama2', 'codellama', 'mistral', 'mixtral'],
    defaultModel: 'llama2',
    baseUrl: 'http://localhost:11434'
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    apiKeyRequired: true,
    models: ['custom-model'],
    defaultModel: 'custom-model'
  }
];