import yaml from 'js-yaml';
import { OpenAPISpec } from '../types/openapi';

export type SyncFormat = 'json' | 'yaml';

export interface SyncState {
  content: string;
  format: SyncFormat;
  lastModified: number;
  isValid: boolean;
  errors: ValidationError[];
  warnings: string[];
}

export interface ValidationError {
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface SyncResult {
  success: boolean;
  spec?: OpenAPISpec;
  errors?: ValidationError[];
  warnings?: string[];
}

// CRDT-like timestamp for conflict resolution
let lastUpdateTimestamp = 0;

export class SyncEngine {
  private listeners: Set<(state: SyncState) => void> = new Set();
  private currentState: SyncState;
  private debounceTimer: NodeJS.Timeout | null = null;
  private readonly debounceDelay = 300; // ms

  constructor(initialSpec: OpenAPISpec, format: SyncFormat = 'yaml') {
    this.currentState = {
      content: this.specToString(initialSpec, format),
      format,
      lastModified: Date.now(),
      isValid: true,
      errors: [],
      warnings: []
    };
  }

  // Subscribe to sync state changes
  subscribe(listener: (state: SyncState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Get current sync state
  getState(): SyncState {
    return { ...this.currentState };
  }

  // Update from visual editor (spec -> text)
  updateFromSpec(spec: OpenAPISpec, timestamp?: number): void {
    const updateTime = timestamp || Date.now();
    
    // Prevent circular updates using timestamp comparison
    if (updateTime <= lastUpdateTimestamp) {
      return;
    }
    
    lastUpdateTimestamp = updateTime;
    
    const content = this.specToString(spec, this.currentState.format);
    const validation = this.validateContent(content, this.currentState.format);
    
    this.currentState = {
      content,
      format: this.currentState.format,
      lastModified: updateTime,
      isValid: validation.success,
      errors: validation.errors || [],
      warnings: validation.warnings || []
    };
    
    this.notifyListeners();
  }

  // Update from text editor (text -> spec)
  updateFromText(content: string, timestamp?: number): SyncResult {
    const updateTime = timestamp || Date.now();
    
    // Debounce text updates to prevent excessive parsing
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    
    return new Promise((resolve) => {
      this.debounceTimer = setTimeout(() => {
        const result = this.processTextUpdate(content, updateTime);
        resolve(result);
      }, this.debounceDelay);
    }) as any;
  }

  private processTextUpdate(content: string, timestamp: number): SyncResult {
    lastUpdateTimestamp = timestamp;
    
    const validation = this.validateContent(content, this.currentState.format);
    
    this.currentState = {
      content,
      format: this.currentState.format,
      lastModified: timestamp,
      isValid: validation.success,
      errors: validation.errors || [],
      warnings: validation.warnings || []
    };
    
    this.notifyListeners();
    
    return validation;
  }

  // Switch between JSON and YAML formats
  switchFormat(newFormat: SyncFormat): void {
    if (newFormat === this.currentState.format) return;
    
    try {
      // Parse current content
      const parsed = this.parseContent(this.currentState.content, this.currentState.format);
      if (!parsed) {
        throw new Error('Cannot switch format: current content is invalid');
      }
      
      // Convert to new format
      const newContent = this.specToString(parsed, newFormat);
      const validation = this.validateContent(newContent, newFormat);
      
      this.currentState = {
        content: newContent,
        format: newFormat,
        lastModified: Date.now(),
        isValid: validation.success,
        errors: validation.errors || [],
        warnings: validation.warnings || []
      };
      
      this.notifyListeners();
    } catch (error) {
      console.error('Format switch failed:', error);
    }
  }

  // Convert spec to string representation
  private specToString(spec: OpenAPISpec, format: SyncFormat): string {
    try {
      if (format === 'json') {
        return JSON.stringify(spec, null, 2);
      } else {
        return yaml.dump(spec, {
          indent: 2,
          lineWidth: 120,
          noRefs: true,
          sortKeys: false
        });
      }
    } catch (error) {
      console.error('Failed to convert spec to string:', error);
      return '';
    }
  }

  // Parse content to OpenAPI spec
  private parseContent(content: string, format: SyncFormat): OpenAPISpec | null {
    try {
      if (format === 'json') {
        return JSON.parse(content);
      } else {
        return yaml.load(content, { schema: yaml.JSON_SCHEMA }) as OpenAPISpec;
      }
    } catch {
      return null;
    }
  }

  // Validate content and return detailed errors
  private validateContent(content: string, format: SyncFormat): SyncResult {
    const errors: ValidationError[] = [];
    const warnings: string[] = [];
    
    if (!content.trim()) {
      return {
        success: false,
        errors: [{
          line: 1,
          column: 1,
          message: 'Content is empty',
          severity: 'error'
        }]
      };
    }
    
    try {
      // Parse syntax
      let parsed: any;
      if (format === 'json') {
        try {
          parsed = JSON.parse(content);
        } catch (parseError: any) {
          const match = parseError.message.match(/at position (\d+)/);
          const position = match ? parseInt(match[1]) : 0;
          const lines = content.substring(0, position).split('\n');
          
          errors.push({
            line: lines.length,
            column: lines[lines.length - 1].length + 1,
            message: `JSON syntax error: ${parseError.message}`,
            severity: 'error'
          });
          
          return { success: false, errors };
        }
      } else {
        try {
          parsed = yaml.load(content, { 
            schema: yaml.JSON_SCHEMA,
            onWarning: (warning) => {
              warnings.push(`YAML warning: ${warning.message}`);
            }
          });
        } catch (parseError: any) {
          const line = parseError.mark?.line ? parseError.mark.line + 1 : 1;
          const column = parseError.mark?.column ? parseError.mark.column + 1 : 1;
          
          errors.push({
            line,
            column,
            message: `YAML syntax error: ${parseError.message}`,
            severity: 'error'
          });
          
          return { success: false, errors };
        }
      }
      
      // Validate OpenAPI structure
      const structuralErrors = this.validateOpenAPIStructure(parsed);
      errors.push(...structuralErrors);
      
      if (errors.length > 0) {
        return { success: false, errors, warnings };
      }
      
      return { 
        success: true, 
        spec: parsed as OpenAPISpec,
        warnings: warnings.length > 0 ? warnings : undefined
      };
      
    } catch (error) {
      errors.push({
        line: 1,
        column: 1,
        message: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      });
      
      return { success: false, errors };
    }
  }

  // Validate OpenAPI specification structure
  private validateOpenAPIStructure(spec: any): ValidationError[] {
    const errors: ValidationError[] = [];
    
    // Required fields validation
    if (!spec.openapi) {
      errors.push({
        line: 1,
        column: 1,
        message: 'Missing required field: openapi',
        severity: 'error'
      });
    } else if (!spec.openapi.startsWith('3.')) {
      errors.push({
        line: 1,
        column: 1,
        message: 'Unsupported OpenAPI version. Expected 3.x.x',
        severity: 'error'
      });
    }
    
    if (!spec.info) {
      errors.push({
        line: 1,
        column: 1,
        message: 'Missing required field: info',
        severity: 'error'
      });
    } else {
      if (!spec.info.title) {
        errors.push({
          line: 1,
          column: 1,
          message: 'Missing required field: info.title',
          severity: 'error'
        });
      }
      
      if (!spec.info.version) {
        errors.push({
          line: 1,
          column: 1,
          message: 'Missing required field: info.version',
          severity: 'error'
        });
      }
    }
    
    if (!spec.paths) {
      errors.push({
        line: 1,
        column: 1,
        message: 'Missing required field: paths',
        severity: 'error'
      });
    } else if (typeof spec.paths !== 'object') {
      errors.push({
        line: 1,
        column: 1,
        message: 'Field "paths" must be an object',
        severity: 'error'
      });
    }
    
    // Path validation
    if (spec.paths && typeof spec.paths === 'object') {
      for (const [path, pathItem] of Object.entries(spec.paths)) {
        if (!path.startsWith('/')) {
          errors.push({
            line: 1,
            column: 1,
            message: `Path "${path}" must start with /`,
            severity: 'error'
          });
        }
        
        if (typeof pathItem === 'object' && pathItem !== null) {
          const httpMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head', 'trace'];
          const pathObj = pathItem as any;
          
          for (const [method, operation] of Object.entries(pathObj)) {
            if (httpMethods.includes(method) && typeof operation === 'object' && operation !== null) {
              const op = operation as any;
              if (!op.responses) {
                errors.push({
                  line: 1,
                  column: 1,
                  message: `Operation ${method.toUpperCase()} ${path} is missing required field: responses`,
                  severity: 'error'
                });
              }
            }
          }
        }
      }
    }
    
    return errors;
  }

  // Notify all listeners of state changes
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener(this.currentState);
      } catch (error) {
        console.error('Sync listener error:', error);
      }
    });
  }

  // Clean up resources
  dispose(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.listeners.clear();
  }
}

// Global sync engine instance
let globalSyncEngine: SyncEngine | null = null;

export const createSyncEngine = (spec: OpenAPISpec, format: SyncFormat = 'yaml'): SyncEngine => {
  if (globalSyncEngine) {
    globalSyncEngine.dispose();
  }
  globalSyncEngine = new SyncEngine(spec, format);
  return globalSyncEngine;
};

export const getSyncEngine = (): SyncEngine | null => {
  return globalSyncEngine;
};