import React, { useState } from 'react';
import { Eye, Code, Copy, Check, FileText, Settings } from 'lucide-react';
import { OpenAPISpec } from '../types/openapi';
import { DocumentationRenderer } from './DocumentationRenderer';

interface PreviewPanelProps {
  spec: OpenAPISpec;
}

type ViewMode = 'formatted' | 'raw' | 'documentation';
type RenderStyle = 'swagger' | 'redoc' | 'custom';

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ spec }) => {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('documentation');
  const [renderStyle, setRenderStyle] = useState<RenderStyle>('custom');

  const specJson = JSON.stringify(spec, null, 2);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(specJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const renderFormattedSpec = () => {
    return (
      <div className="space-y-6">
        {/* API Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">{spec.info.title}</h3>
          <p className="text-blue-700 text-sm mb-2">Version: {spec.info.version}</p>
          {spec.info.description && (
            <p className="text-blue-800 text-sm">{spec.info.description}</p>
          )}
        </div>

        {/* Paths */}
        {Object.keys(spec.paths).length > 0 && (
          <div>
            <h4 className="text-md font-semibold text-gray-900 mb-3">Endpoints</h4>
            <div className="space-y-3">
              {Object.entries(spec.paths).map(([path, pathItem]) => (
                <div key={path} className="border border-gray-200 rounded-lg p-4">
                  <h5 className="font-mono text-sm font-medium text-gray-800 mb-3">{path}</h5>
                  <div className="space-y-2">
                    {Object.entries(pathItem).map(([method, operation]) => {
                      if (typeof operation !== 'object' || !operation) return null;
                      
                      const methodColor = {
                        get: 'bg-blue-100 text-blue-800 border-blue-200',
                        post: 'bg-green-100 text-green-800 border-green-200',
                        put: 'bg-yellow-100 text-yellow-800 border-yellow-200',
                        delete: 'bg-red-100 text-red-800 border-red-200',
                        patch: 'bg-purple-100 text-purple-800 border-purple-200',
                        options: 'bg-gray-100 text-gray-800 border-gray-200',
                        head: 'bg-indigo-100 text-indigo-800 border-indigo-200',
                        trace: 'bg-pink-100 text-pink-800 border-pink-200'
                      }[method] || 'bg-gray-100 text-gray-800 border-gray-200';

                      return (
                        <div key={method} className={`border rounded p-3 ${methodColor}`}>
                          <div className="flex items-center mb-2">
                            <span className="font-mono text-xs font-semibold uppercase mr-2">
                              {method}
                            </span>
                            {operation.summary && (
                              <span className="text-sm font-medium">{operation.summary}</span>
                            )}
                          </div>
                          {operation.description && (
                            <p className="text-sm mb-2">{operation.description}</p>
                          )}
                          {operation.parameters && operation.parameters.length > 0 && (
                            <div className="mb-2">
                              <span className="text-xs font-medium">Parameters:</span>
                              <div className="mt-1 space-y-1">
                                {operation.parameters.map((param, idx) => (
                                  <div key={idx} className="text-xs font-mono">
                                    <span className="font-semibold">{param.name}</span>
                                    <span className="text-gray-600"> ({param.in})</span>
                                    {param.required && <span className="text-red-600"> *</span>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div>
                            <span className="text-xs font-medium">Responses:</span>
                            <div className="mt-1 space-y-1">
                              {Object.entries(operation.responses).map(([status, response]) => (
                                <div key={status} className="text-xs">
                                  <span className="font-mono font-semibold">{status}</span>
                                  <span className="ml-2">{response.description}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Schemas */}
        {spec.components?.schemas && Object.keys(spec.components.schemas).length > 0 && (
          <div>
            <h4 className="text-md font-semibold text-gray-900 mb-3">Schemas</h4>
            <div className="space-y-3">
              {Object.entries(spec.components.schemas).map(([schemaName, schema]) => (
                <div key={schemaName} className="border border-gray-200 rounded-lg p-4">
                  <h5 className="font-medium text-gray-800 mb-2">{schemaName}</h5>
                  <div className="text-sm text-gray-600 mb-2">
                    Type: <span className="font-mono">{schema.type || 'object'}</span>
                  </div>
                  {schema.description && (
                    <p className="text-sm text-gray-700 mb-2">{schema.description}</p>
                  )}
                  {schema.properties && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">Properties:</span>
                      <div className="mt-1 space-y-1">
                        {Object.entries(schema.properties).map(([propName, prop]) => (
                          <div key={propName} className="text-sm font-mono text-gray-600 ml-4">
                            <span className="font-semibold">{propName}</span>
                            <span>: {prop.type || 'any'}</span>
                            {schema.required?.includes(propName) && (
                              <span className="text-red-600"> *</span>
                            )}
                            {prop.description && (
                              <span className="text-gray-500 ml-2">// {prop.description}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-96 bg-gray-50 border-l border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <Eye className="w-5 h-5 mr-2 text-gray-600" />
            Preview
          </h2>
          {viewMode === 'raw' && (
            <button
              onClick={copyToClipboard}
              className="flex items-center px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 mr-1" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-1" />
                  Copy JSON
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex rounded-md bg-gray-100 p-1">
          <button
            onClick={() => setViewMode('documentation')}
            className={`flex-1 px-3 py-1 rounded text-sm font-medium transition-colors ${
              viewMode === 'documentation'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4 mr-1 inline" />
            Docs
          </button>
          <button
            onClick={() => setViewMode('formatted')}
            className={`flex-1 px-3 py-1 rounded text-sm font-medium transition-colors ${
              viewMode === 'formatted'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Eye className="w-4 h-4 mr-1 inline" />
            Summary
          </button>
          <button
            onClick={() => setViewMode('raw')}
            className={`flex-1 px-3 py-1 rounded text-sm font-medium transition-colors ${
              viewMode === 'raw'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Code className="w-4 h-4 mr-1 inline" />
            JSON
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {viewMode === 'documentation' ? (
          <DocumentationRenderer
            spec={spec}
            renderStyle={renderStyle}
            onStyleChange={setRenderStyle}
          />
        ) : viewMode === 'formatted' ? (
          <div className="h-full overflow-y-auto p-4">
            {renderFormattedSpec()}
          </div>
        ) : (
          <div className="h-full overflow-y-auto p-4">
            <pre className="text-xs font-mono text-gray-800 whitespace-pre-wrap bg-white border border-gray-200 rounded p-4">
              {specJson}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};