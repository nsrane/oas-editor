import { LLMConfig, GenerationRequest, GenerationResponse } from '../types/llm';

const SYSTEM_PROMPT = `You are an expert API designer. Generate valid OpenAPI 3.0 specifications based on user prompts.

Rules:
1. Always return valid JSON that conforms to OpenAPI 3.0 specification
2. Include realistic examples and descriptions
3. Use appropriate HTTP methods and status codes
4. Include proper schema definitions in components/schemas
5. Add meaningful parameter descriptions and examples
6. Include error responses (400, 404, 500)
7. Use consistent naming conventions
8. Add contact and license information when appropriate

Return ONLY the JSON specification, no additional text or formatting.`;

export class LLMService {
  private async callOpenAI(config: LLMConfig, prompt: string): Promise<GenerationResponse> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 4000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'OpenAI API request failed');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content received from OpenAI');
    }

    try {
      const spec = JSON.parse(content);
      return {
        success: true,
        spec,
        usage: data.usage
      };
    } catch (parseError) {
      throw new Error('Invalid JSON response from OpenAI');
    }
  }

  private async callAnthropic(config: LLMConfig, prompt: string): Promise<GenerationResponse> {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': config.apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 4000,
        temperature: 0.3,
        system: SYSTEM_PROMPT,
        messages: [
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Anthropic API request failed');
    }

    const data = await response.json();
    const content = data.content[0]?.text;
    
    if (!content) {
      throw new Error('No content received from Anthropic');
    }

    try {
      const spec = JSON.parse(content);
      return {
        success: true,
        spec,
        usage: data.usage
      };
    } catch (parseError) {
      throw new Error('Invalid JSON response from Anthropic');
    }
  }

  private async callGroq(config: LLMConfig, prompt: string): Promise<GenerationResponse> {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 4000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Groq API request failed');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content received from Groq');
    }

    try {
      const spec = JSON.parse(content);
      return {
        success: true,
        spec,
        usage: data.usage
      };
    } catch (parseError) {
      throw new Error('Invalid JSON response from Groq');
    }
  }

  private async callOllama(config: LLMConfig, prompt: string): Promise<GenerationResponse> {
    const baseUrl = config.baseUrl || 'http://localhost:11434';
    
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.model,
        prompt: `${SYSTEM_PROMPT}\n\nUser request: ${prompt}`,
        stream: false,
        options: {
          temperature: 0.3,
          num_predict: 4000
        }
      })
    });

    if (!response.ok) {
      throw new Error('Ollama API request failed');
    }

    const data = await response.json();
    const content = data.response;
    
    if (!content) {
      throw new Error('No content received from Ollama');
    }

    try {
      // Extract JSON from response (Ollama might include extra text)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in Ollama response');
      }
      
      const spec = JSON.parse(jsonMatch[0]);
      return {
        success: true,
        spec
      };
    } catch (parseError) {
      throw new Error('Invalid JSON response from Ollama');
    }
  }

  private async callCustom(config: LLMConfig, prompt: string): Promise<GenerationResponse> {
    if (!config.baseUrl) {
      throw new Error('Base URL is required for custom provider');
    }

    const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 4000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Custom API request failed');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content received from custom provider');
    }

    try {
      const spec = JSON.parse(content);
      return {
        success: true,
        spec,
        usage: data.usage
      };
    } catch (parseError) {
      throw new Error('Invalid JSON response from custom provider');
    }
  }

  async generateOpenAPI(request: GenerationRequest): Promise<GenerationResponse> {
    try {
      const { prompt, config } = request;
      
      if (!prompt.trim()) {
        throw new Error('Prompt is required');
      }

      if (!config.apiKey && config.provider !== 'ollama') {
        throw new Error('API key is required for this provider');
      }

      switch (config.provider) {
        case 'openai':
          return await this.callOpenAI(config, prompt);
        case 'anthropic':
          return await this.callAnthropic(config, prompt);
        case 'groq':
          return await this.callGroq(config, prompt);
        case 'ollama':
          return await this.callOllama(config, prompt);
        case 'custom':
          return await this.callCustom(config, prompt);
        default:
          throw new Error(`Unsupported provider: ${config.provider}`);
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  async testConnection(config: LLMConfig): Promise<{ success: boolean; error?: string }> {
    try {
      const testPrompt = "Generate a simple OpenAPI spec for a hello world API with one GET endpoint that returns a greeting message.";
      const result = await this.generateOpenAPI({ prompt: testPrompt, config });
      return { success: result.success, error: result.error };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection test failed'
      };
    }
  }
}

export const llmService = new LLMService();