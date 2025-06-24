import React, { useMemo, useState, useEffect } from 'react';
import { 
  FileText, 
  ExternalLink, 
  Download, 
  Eye, 
  Code2, 
  Palette,
  RefreshCw,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { OpenAPISpec, OperationObject, SchemaObject } from '../types/openapi';

interface DocumentationRendererProps {
  spec: OpenAPISpec;
  renderStyle: 'swagger' | 'redoc' | 'custom';
  onStyleChange: (style: 'swagger' | 'redoc' | 'custom') => void;
}

interface RenderedOperation {
  path: string;
  method: string;
  operation: OperationObject;
  methodColor: string;
}

export const DocumentationRenderer: React.FC<DocumentationRendererProps> = ({
  spec,
  renderStyle,
  onStyleChange
}) => {
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isGenerating, setIsGenerating] = useState(false);

  // Update timestamp when spec changes
  useEffect(() => {
    setLastUpdated(new Date());
  }, [spec]);

  // Process operations for rendering
  const operations = useMemo((): RenderedOperation[] => {
    const ops: RenderedOperation[] = [];
    
    Object.entries(spec.paths).forEach(([path, pathItem]) => {
      if (!pathItem) return;
      
      const httpMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head', 'trace'];
      
      httpMethods.forEach(method => {
        const operation = pathItem[method as keyof typeof pathItem] as OperationObject;
        if (operation && typeof operation === 'object') {
          const methodColors = {
            get: 'bg-blue-100 text-blue-800 border-blue-200',
            post: 'bg-green-100 text-green-800 border-green-200',
            put: 'bg-yellow-100 text-yellow-800 border-yellow-200',
            delete: 'bg-red-100 text-red-800 border-red-200',
            patch: 'bg-purple-100 text-purple-800 border-purple-200',
            options: 'bg-gray-100 text-gray-800 border-gray-200',
            head: 'bg-indigo-100 text-indigo-800 border-indigo-200',
            trace: 'bg-pink-100 text-pink-800 border-pink-200'
          };
          
          ops.push({
            path,
            method,
            operation,
            methodColor: methodColors[method as keyof typeof methodColors] || methodColors.get
          });
        }
      });
    });
    
    return ops;
  }, [spec]);

  // Generate static HTML documentation
  const generateStaticDocs = async () => {
    setIsGenerating(true);
    
    try {
      // Simulate generation process
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const htmlContent = generateHTMLDocumentation();
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${spec.info.title.replace(/\s+/g, '-').toLowerCase()}-docs.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate complete HTML documentation
  const generateHTMLDocumentation = (): string => {
    const css = `
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f8fafc; }
        .container { max-width: 1200px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .header { padding: 32px; border-bottom: 1px solid #e2e8f0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 8px 8px 0 0; }
        .title { font-size: 2.5rem; font-weight: bold; margin: 0 0 8px 0; }
        .version { font-size: 1rem; opacity: 0.9; margin: 0 0 16px 0; }
        .description { font-size: 1.1rem; opacity: 0.95; line-height: 1.6; }
        .content { padding: 32px; }
        .section { margin-bottom: 48px; }
        .section-title { font-size: 1.5rem; font-weight: 600; margin: 0 0 24px 0; color: #1a202c; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
        .endpoint { margin-bottom: 32px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
        .endpoint-header { padding: 16px; background: #f7fafc; border-bottom: 1px solid #e2e8f0; }
        .method-badge { display: inline-block; padding: 4px 12px; border-radius: 4px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; margin-right: 12px; }
        .path { font-family: 'Monaco', 'Menlo', monospace; font-size: 1rem; color: #2d3748; }
        .endpoint-body { padding: 24px; }
        .summary { font-size: 1.1rem; font-weight: 500; margin: 0 0 8px 0; color: #2d3748; }
        .endpoint-description { color: #4a5568; line-height: 1.6; margin-bottom: 16px; }
        .parameters { margin-top: 16px; }
        .parameter { padding: 12px; border: 1px solid #e2e8f0; border-radius: 4px; margin-bottom: 8px; background: #f7fafc; }
        .parameter-name { font-weight: 600; color: #2d3748; }
        .parameter-type { font-size: 0.875rem; color: #718096; margin-left: 8px; }
        .required { color: #e53e3e; }
        .responses { margin-top: 16px; }
        .response { padding: 12px; border-left: 4px solid #48bb78; background: #f0fff4; margin-bottom: 8px; border-radius: 0 4px 4px 0; }
        .status-code { font-weight: 600; font-family: monospace; }
        .schema-section { margin-top: 32px; }
        .schema { margin-bottom: 24px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
        .schema-header { padding: 16px; background: #f7fafc; border-bottom: 1px solid #e2e8f0; }
        .schema-name { font-size: 1.1rem; font-weight: 600; color: #2d3748; }
        .schema-body { padding: 16px; }
        .property { padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
        .property:last-child { border-bottom: none; }
        .property-name { font-weight: 500; color: #2d3748; }
        .property-type { color: #718096; margin-left: 8px; font-size: 0.875rem; }
        .property-description { color: #4a5568; font-size: 0.875rem; margin-top: 4px; }
        .get { background: #dbeafe; color: #1e40af; border-color: #93c5fd; }
        .post { background: #dcfce7; color: #166534; border-color: #86efac; }
        .put { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
        .delete { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
        .patch { background: #f3e8ff; color: #6b21a8; border-color: #c4b5fd; }
        .options { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
        .head { background: #e0e7ff; color: #3730a3; border-color: #a5b4fc; }
        .trace { background: #fce7f3; color: #be185d; border-color: #f9a8d4; }
        .footer { padding: 24px; text-align: center; color: #718096; border-top: 1px solid #e2e8f0; background: #f7fafc; }
        .generated-time { font-size: 0.875rem; }
      </style>
    `;

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${spec.info.title} - API Documentation</title>
        ${css}
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="title">${spec.info.title}</h1>
            <p class="version">Version ${spec.info.version}</p>
            ${spec.info.description ? `<p class="description">${spec.info.description}</p>` : ''}
          </div>
          
          <div class="content">
            ${operations.length > 0 ? `
              <div class="section">
                <h2 class="section-title">API Endpoints</h2>
                ${operations.map(op => `
                  <div class="endpoint">
                    <div class="endpoint-header">
                      <span class="method-badge ${op.method}">${op.method.toUpperCase()}</span>
                      <span class="path">${op.path}</span>
                    </div>
                    <div class="endpoint-body">
                      ${op.operation.summary ? `<h3 class="summary">${op.operation.summary}</h3>` : ''}
                      ${op.operation.description ? `<p class="endpoint-description">${op.operation.description}</p>` : ''}
                      
                      ${op.operation.parameters && op.operation.parameters.length > 0 ? `
                        <div class="parameters">
                          <h4>Parameters</h4>
                          ${op.operation.parameters.map(param => `
                            <div class="parameter">
                              <span class="parameter-name">${param.name}</span>
                              <span class="parameter-type">(${param.in})</span>
                              ${param.required ? '<span class="required">*</span>' : ''}
                              ${param.description ? `<div class="property-description">${param.description}</div>` : ''}
                            </div>
                          `).join('')}
                        </div>
                      ` : ''}
                      
                      <div class="responses">
                        <h4>Responses</h4>
                        ${Object.entries(op.operation.responses).map(([status, response]) => `
                          <div class="response">
                            <span class="status-code">${status}</span> - ${response.description}
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            
            ${spec.components?.schemas && Object.keys(spec.components.schemas).length > 0 ? `
              <div class="section">
                <h2 class="section-title">Data Models</h2>
                ${Object.entries(spec.components.schemas).map(([name, schema]) => `
                  <div class="schema">
                    <div class="schema-header">
                      <h3 class="schema-name">${name}</h3>
                    </div>
                    <div class="schema-body">
                      ${schema.description ? `<p class="endpoint-description">${schema.description}</p>` : ''}
                      ${schema.properties ? `
                        <div class="properties">
                          ${Object.entries(schema.properties).map(([propName, prop]) => `
                            <div class="property">
                              <span class="property-name">${propName}</span>
                              <span class="property-type">${prop.type || 'any'}</span>
                              ${schema.required?.includes(propName) ? '<span class="required">*</span>' : ''}
                              ${prop.description ? `<div class="property-description">${prop.description}</div>` : ''}
                            </div>
                          `).join('')}
                        </div>
                      ` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
          
          <div class="footer">
            <p class="generated-time">Generated on ${new Date().toLocaleString()}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return html;
  };

  // Custom documentation renderer
  const renderCustomDocs = () => (
    <div className="space-y-8">
      {/* API Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-lg">
        <h1 className="text-3xl font-bold mb-2">{spec.info.title}</h1>
        <p className="text-blue-100 mb-4">Version {spec.info.version}</p>
        {spec.info.description && (
          <p className="text-blue-50 leading-relaxed">{spec.info.description}</p>
        )}
        
        {/* Contact & License Info */}
        {(spec.info.contact || spec.info.license) && (
          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            {spec.info.contact?.email && (
              <a 
                href={`mailto:${spec.info.contact.email}`}
                className="text-blue-200 hover:text-white transition-colors"
              >
                Contact: {spec.info.contact.email}
              </a>
            )}
            {spec.info.license?.name && (
              <span className="text-blue-200">
                License: {spec.info.license.name}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Server Information */}
      {spec.servers && spec.servers.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Base URLs</h2>
          <div className="space-y-2">
            {spec.servers.map((server, index) => (
              <div key={index} className="flex items-center space-x-3">
                <code className="bg-gray-100 px-3 py-1 rounded font-mono text-sm">
                  {server.url}
                </code>
                {server.description && (
                  <span className="text-gray-600 text-sm">{server.description}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* API Endpoints */}
      {operations.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">API Endpoints</h2>
            <p className="text-gray-600 mt-1">{operations.length} endpoints available</p>
          </div>
          
          <div className="divide-y divide-gray-200">
            {operations.map((op, index) => (
              <div key={`${op.path}-${op.method}`} className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <span className={`px-3 py-1 rounded-md text-sm font-semibold ${op.methodColor}`}>
                    {op.method.toUpperCase()}
                  </span>
                  <code className="bg-gray-100 px-3 py-1 rounded font-mono text-sm flex-1">
                    {op.path}
                  </code>
                </div>
                
                {op.operation.summary && (
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {op.operation.summary}
                  </h3>
                )}
                
                {op.operation.description && (
                  <p className="text-gray-700 mb-4 leading-relaxed">
                    {op.operation.description}
                  </p>
                )}
                
                {/* Parameters */}
                {op.operation.parameters && op.operation.parameters.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-900 mb-3">Parameters</h4>
                    <div className="space-y-2">
                      {op.operation.parameters.map((param, paramIndex) => (
                        <div key={paramIndex} className="bg-gray-50 p-3 rounded border">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-gray-900">{param.name}</span>
                            <span className="text-xs bg-gray-200 px-2 py-1 rounded">
                              {param.in}
                            </span>
                            <span className="text-xs text-gray-600">
                              {param.schema?.type || 'string'}
                            </span>
                            {param.required && (
                              <span className="text-xs text-red-600 font-medium">required</span>
                            )}
                          </div>
                          {param.description && (
                            <p className="text-sm text-gray-600">{param.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Responses */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Responses</h4>
                  <div className="space-y-2">
                    {Object.entries(op.operation.responses).map(([status, response]) => (
                      <div key={status} className="flex items-start space-x-3 p-3 bg-green-50 border border-green-200 rounded">
                        <span className={`font-mono text-sm px-2 py-1 rounded ${
                          status.startsWith('2') ? 'bg-green-100 text-green-800' :
                          status.startsWith('4') ? 'bg-yellow-100 text-yellow-800' :
                          status.startsWith('5') ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {status}
                        </span>
                        <span className="text-sm text-gray-700">{response.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Models */}
      {spec.components?.schemas && Object.keys(spec.components.schemas).length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Data Models</h2>
            <p className="text-gray-600 mt-1">
              {Object.keys(spec.components.schemas).length} schemas defined
            </p>
          </div>
          
          <div className="divide-y divide-gray-200">
            {Object.entries(spec.components.schemas).map(([name, schema]) => (
              <div key={name} className="p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-2">{name}</h3>
                
                {schema.description && (
                  <p className="text-gray-700 mb-4">{schema.description}</p>
                )}
                
                <div className="bg-gray-50 p-4 rounded border">
                  <div className="text-sm text-gray-600 mb-2">
                    Type: <span className="font-mono">{schema.type || 'object'}</span>
                  </div>
                  
                  {schema.properties && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Properties</h4>
                      <div className="space-y-2">
                        {Object.entries(schema.properties).map(([propName, prop]) => (
                          <div key={propName} className="flex items-start space-x-3">
                            <span className="font-mono text-sm text-gray-900 min-w-0 flex-shrink-0">
                              {propName}
                            </span>
                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              {prop.type || 'any'}
                            </span>
                            {schema.required?.includes(propName) && (
                              <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                                required
                              </span>
                            )}
                            {prop.description && (
                              <span className="text-sm text-gray-600 flex-1">
                                {prop.description}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Swagger UI renderer (placeholder - would integrate with swagger-ui-react)
  const renderSwaggerDocs = () => (
    <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Swagger UI Integration</h3>
        <p className="text-gray-600 mb-4">
          Swagger UI would render here with full interactive documentation, 
          including try-it-out functionality and schema exploration.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded p-4 text-left">
          <h4 className="font-medium text-blue-900 mb-2">Features Include:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Interactive API explorer</li>
            <li>• Request/response examples</li>
            <li>• Authentication testing</li>
            <li>• Schema validation</li>
            <li>• Code generation</li>
          </ul>
        </div>
      </div>
    </div>
  );

  // Redoc renderer (placeholder)
  const renderRedocDocs = () => (
    <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <FileText className="w-8 h-8 text-purple-600" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Redoc Integration</h3>
        <p className="text-gray-600 mb-4">
          Redoc would render here with beautiful, responsive documentation 
          optimized for reading and navigation.
        </p>
        <div className="bg-purple-50 border border-purple-200 rounded p-4 text-left">
          <h4 className="font-medium text-purple-900 mb-2">Features Include:</h4>
          <ul className="text-sm text-purple-800 space-y-1">
            <li>• Clean, modern design</li>
            <li>• Three-panel layout</li>
            <li>• Advanced search</li>
            <li>• Code samples</li>
            <li>• Mobile responsive</li>
          </ul>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <FileText className="w-5 h-5 text-gray-600" />
          <h3 className="font-medium text-gray-900">Documentation</h3>
          <div className="flex items-center space-x-1 text-green-600">
            <RefreshCw className="w-4 h-4" />
            <span className="text-sm">Live Preview</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Render Style Toggle */}
          <div className="flex rounded-md bg-gray-100 p-1">
            <button
              onClick={() => onStyleChange('custom')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                renderStyle === 'custom'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Palette className="w-4 h-4 mr-1 inline" />
              Custom
            </button>
            <button
              onClick={() => onStyleChange('swagger')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                renderStyle === 'swagger'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Code2 className="w-4 h-4 mr-1 inline" />
              Swagger
            </button>
            <button
              onClick={() => onStyleChange('redoc')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                renderStyle === 'redoc'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText className="w-4 h-4 mr-1 inline" />
              Redoc
            </button>
          </div>

          {/* Export Button */}
          <button
            onClick={generateStaticDocs}
            disabled={isGenerating}
            className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors text-sm"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-1" />
                Export HTML
              </>
            )}
          </button>
        </div>
      </div>

      {/* Documentation Content */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        <div className="p-6">
          {renderStyle === 'custom' && renderCustomDocs()}
          {renderStyle === 'swagger' && renderSwaggerDocs()}
          {renderStyle === 'redoc' && renderRedocDocs()}
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between p-3 border-t border-gray-200 bg-white text-sm">
        <div className="flex items-center space-x-4">
          <span className="text-gray-600">
            Endpoints: <span className="font-medium">{operations.length}</span>
          </span>
          <span className="text-gray-600">
            Schemas: <span className="font-medium">
              {Object.keys(spec.components?.schemas || {}).length}
            </span>
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
          <span className="text-gray-500">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </span>
          <div className="flex items-center space-x-1 text-green-600">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>Auto-refresh enabled</span>
          </div>
        </div>
      </div>
    </div>
  );
};