import yaml from 'js-yaml';
import { OpenAPISpec } from '../types/openapi';

export interface ParseResult {
  success: boolean;
  data?: OpenAPISpec;
  error?: string;
  warnings?: string[];
}

export interface ValidationError {
  path: string;
  message: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit
const SUPPORTED_VERSIONS = ['3.0.0', '3.0.1', '3.0.2', '3.0.3', '3.1.0'];

// Security: Sanitize input to prevent injection attacks
const sanitizeString = (str: string): string => {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>]/g, '').trim();
};

const sanitizeObject = (obj: any): any => {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const sanitizedKey = sanitizeString(key);
      if (sanitizedKey) {
        sanitized[sanitizedKey] = sanitizeObject(value);
      }
    }
    return sanitized;
  }
  
  return obj;
};

const validateOpenAPIVersion = (spec: any): ValidationError[] => {
  const errors: ValidationError[] = [];
  
  if (!spec.openapi) {
    errors.push({
      path: 'openapi',
      message: 'Missing required field: openapi version'
    });
  } else if (!SUPPORTED_VERSIONS.includes(spec.openapi)) {
    errors.push({
      path: 'openapi',
      message: `Unsupported OpenAPI version: ${spec.openapi}. Supported versions: ${SUPPORTED_VERSIONS.join(', ')}`
    });
  }
  
  return errors;
};

const validateInfo = (spec: any): ValidationError[] => {
  const errors: ValidationError[] = [];
  
  if (!spec.info) {
    errors.push({
      path: 'info',
      message: 'Missing required field: info'
    });
    return errors;
  }
  
  if (!spec.info.title) {
    errors.push({
      path: 'info.title',
      message: 'Missing required field: info.title'
    });
  }
  
  if (!spec.info.version) {
    errors.push({
      path: 'info.version',
      message: 'Missing required field: info.version'
    });
  }
  
  return errors;
};

const validatePaths = (spec: any): ValidationError[] => {
  const errors: ValidationError[] = [];
  
  if (!spec.paths) {
    errors.push({
      path: 'paths',
      message: 'Missing required field: paths'
    });
    return errors;
  }
  
  if (typeof spec.paths !== 'object') {
    errors.push({
      path: 'paths',
      message: 'Paths must be an object'
    });
    return errors;
  }
  
  // Validate path patterns
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    if (!path.startsWith('/')) {
      errors.push({
        path: `paths.${path}`,
        message: 'Path must start with /'
      });
    }
    
    if (typeof pathItem === 'object' && pathItem !== null) {
      const httpMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head', 'trace'];
      const pathObj = pathItem as any;
      
      for (const [method, operation] of Object.entries(pathObj)) {
        if (httpMethods.includes(method) && typeof operation === 'object' && operation !== null) {
          const op = operation as any;
          if (op.responses && typeof op.responses !== 'object') {
            errors.push({
              path: `paths.${path}.${method}.responses`,
              message: 'Operation responses must be an object'
            });
          }
        }
      }
    }
  }
  
  return errors;
};

const validateSchema = (spec: any): ValidationError[] => {
  const errors: ValidationError[] = [];
  
  errors.push(...validateOpenAPIVersion(spec));
  errors.push(...validateInfo(spec));
  errors.push(...validatePaths(spec));
  
  return errors;
};

const normalizeSpec = (spec: any): OpenAPISpec => {
  // Ensure required structure exists
  const normalized: OpenAPISpec = {
    openapi: spec.openapi || '3.0.0',
    info: {
      title: spec.info?.title || 'Imported API',
      version: spec.info?.version || '1.0.0',
      description: spec.info?.description,
      contact: spec.info?.contact,
      license: spec.info?.license
    },
    paths: spec.paths || {},
    components: spec.components || {}
  };
  
  // Ensure components.schemas exists
  if (!normalized.components.schemas) {
    normalized.components.schemas = {};
  }
  
  // Add servers if they exist
  if (spec.servers && Array.isArray(spec.servers)) {
    normalized.servers = spec.servers;
  }
  
  return normalized;
};

export const parseOpenAPIFile = async (file: File): Promise<ParseResult> => {
  try {
    // File size validation
    if (file.size > MAX_FILE_SIZE) {
      return {
        success: false,
        error: `File size exceeds limit. Maximum allowed size is ${MAX_FILE_SIZE / 1024 / 1024}MB`
      };
    }
    
    // File type validation
    const allowedTypes = [
      'application/json',
      'application/x-yaml',
      'application/yaml',
      'text/yaml',
      'text/x-yaml',
      'text/plain'
    ];
    
    const isValidType = allowedTypes.includes(file.type) || 
                       file.name.endsWith('.json') || 
                       file.name.endsWith('.yaml') || 
                       file.name.endsWith('.yml');
    
    if (!isValidType) {
      return {
        success: false,
        error: 'Invalid file type. Please upload a JSON or YAML file.'
      };
    }
    
    // Read file content
    const content = await file.text();
    
    if (!content.trim()) {
      return {
        success: false,
        error: 'File is empty'
      };
    }
    
    let parsedSpec: any;
    const warnings: string[] = [];
    
    try {
      // Try parsing as JSON first
      if (file.name.endsWith('.json') || content.trim().startsWith('{')) {
        parsedSpec = JSON.parse(content);
      } else {
        // Parse as YAML
        parsedSpec = yaml.load(content, { 
          schema: yaml.JSON_SCHEMA,
          onWarning: (warning) => {
            warnings.push(`YAML parsing warning: ${warning.message}`);
          }
        });
      }
    } catch (parseError) {
      return {
        success: false,
        error: `Failed to parse file: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`
      };
    }
    
    if (!parsedSpec || typeof parsedSpec !== 'object') {
      return {
        success: false,
        error: 'Invalid file format. Expected JSON or YAML object.'
      };
    }
    
    // Sanitize input for security
    const sanitizedSpec = sanitizeObject(parsedSpec);
    
    // Validate OpenAPI specification
    const validationErrors = validateSchema(sanitizedSpec);
    
    if (validationErrors.length > 0) {
      const errorMessages = validationErrors.map(err => `${err.path}: ${err.message}`);
      return {
        success: false,
        error: `Invalid OpenAPI specification:\n${errorMessages.join('\n')}`
      };
    }
    
    // Normalize and return the specification
    const normalizedSpec = normalizeSpec(sanitizedSpec);
    
    return {
      success: true,
      data: normalizedSpec,
      warnings: warnings.length > 0 ? warnings : undefined
    };
    
  } catch (error) {
    return {
      success: false,
      error: `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
};

export const validateOpenAPISpec = (spec: any): { isValid: boolean; errors: ValidationError[] } => {
  const errors = validateSchema(spec);
  return {
    isValid: errors.length === 0,
    errors
  };
};