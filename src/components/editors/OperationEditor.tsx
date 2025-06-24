import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { OperationObject, ParameterObject, HTTPMethod, RequestBodyObject, MediaTypeObject } from '../../types/openapi';

interface OperationEditorProps {
  operation: OperationObject;
  method: HTTPMethod;
  path: string;
  availableSchemas: string[];
  onUpdate: (operation: OperationObject) => void;
}

const PARAMETER_LOCATIONS = ['query', 'header', 'path', 'cookie'] as const;
const PARAMETER_TYPES = ['string', 'number', 'integer', 'boolean'] as const;
const CONTENT_TYPES = ['application/json', 'application/xml', 'text/plain', 'multipart/form-data'] as const;

export const OperationEditor: React.FC<OperationEditorProps> = ({
  operation,
  method,
  path,
  availableSchemas,
  onUpdate
}) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['basic', 'parameters', 'requestBody', 'responses']));

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const updateBasicInfo = (field: string, value: string) => {
    onUpdate({ ...operation, [field]: value });
  };

  const addParameter = () => {
    const newParam: ParameterObject = {
      name: 'newParam',
      in: 'query',
      description: '',
      required: false,
      schema: { type: 'string' }
    };
    
    onUpdate({
      ...operation,
      parameters: [...(operation.parameters || []), newParam]
    });
  };

  const updateParameter = (index: number, param: ParameterObject) => {
    const newParams = [...(operation.parameters || [])];
    newParams[index] = param;
    onUpdate({ ...operation, parameters: newParams });
  };

  const removeParameter = (index: number) => {
    const newParams = (operation.parameters || []).filter((_, i) => i !== index);
    onUpdate({ ...operation, parameters: newParams });
  };

  // Request Body Management
  const addRequestBody = () => {
    const newRequestBody: RequestBodyObject = {
      description: 'Request body',
      required: true,
      content: {
        'application/json': {
          schema: { type: 'object' }
        }
      }
    };
    
    onUpdate({ ...operation, requestBody: newRequestBody });
  };

  const updateRequestBody = (requestBody: RequestBodyObject) => {
    onUpdate({ ...operation, requestBody });
  };

  const removeRequestBody = () => {
    const newOperation = { ...operation };
    delete newOperation.requestBody;
    onUpdate(newOperation);
  };

  const addRequestBodyContent = (contentType: string) => {
    if (!operation.requestBody) return;
    
    const newContent = {
      ...operation.requestBody.content,
      [contentType]: {
        schema: { type: 'object' }
      }
    };
    
    updateRequestBody({
      ...operation.requestBody,
      content: newContent
    });
  };

  const updateRequestBodyContent = (contentType: string, mediaType: MediaTypeObject) => {
    if (!operation.requestBody) return;
    
    const newContent = {
      ...operation.requestBody.content,
      [contentType]: mediaType
    };
    
    updateRequestBody({
      ...operation.requestBody,
      content: newContent
    });
  };

  const removeRequestBodyContent = (contentType: string) => {
    if (!operation.requestBody) return;
    
    const newContent = { ...operation.requestBody.content };
    delete newContent[contentType];
    
    updateRequestBody({
      ...operation.requestBody,
      content: newContent
    });
  };

  // Response Management
  const addResponse = (statusCode: string) => {
    onUpdate({
      ...operation,
      responses: {
        ...operation.responses,
        [statusCode]: {
          description: 'Response description',
          content: {
            'application/json': {
              schema: { type: 'object' }
            }
          }
        }
      }
    });
  };

  const updateResponse = (statusCode: string, field: string, value: any) => {
    const currentResponse = operation.responses[statusCode];
    onUpdate({
      ...operation,
      responses: {
        ...operation.responses,
        [statusCode]: {
          ...currentResponse,
          [field]: value
        }
      }
    });
  };

  const addResponseContent = (statusCode: string, contentType: string) => {
    const currentResponse = operation.responses[statusCode];
    const newContent = {
      ...(currentResponse.content || {}),
      [contentType]: {
        schema: { type: 'object' }
      }
    };
    
    updateResponse(statusCode, 'content', newContent);
  };

  const updateResponseContent = (statusCode: string, contentType: string, mediaType: MediaTypeObject) => {
    const currentResponse = operation.responses[statusCode];
    const newContent = {
      ...(currentResponse.content || {}),
      [contentType]: mediaType
    };
    
    updateResponse(statusCode, 'content', newContent);
  };

  const removeResponseContent = (statusCode: string, contentType: string) => {
    const currentResponse = operation.responses[statusCode];
    if (!currentResponse.content) return;
    
    const newContent = { ...currentResponse.content };
    delete newContent[contentType];
    
    updateResponse(statusCode, 'content', Object.keys(newContent).length > 0 ? newContent : undefined);
  };

  const removeResponse = (statusCode: string) => {
    const newResponses = { ...operation.responses };
    delete newResponses[statusCode];
    onUpdate({ ...operation, responses: newResponses });
  };

  // Schema Reference Helper
  const renderSchemaSelector = (
    currentSchema: any,
    onSchemaChange: (schema: any) => void,
    label: string = "Schema"
  ) => {
    const isReference = currentSchema && currentSchema.$ref;
    const schemaType = isReference ? 'reference' : (currentSchema?.type || 'object');
    
    return (
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {label} Type
          </label>
          <select
            value={isReference ? 'reference' : schemaType}
            onChange={(e) => {
              if (e.target.value === 'reference') {
                onSchemaChange({ $ref: availableSchemas.length > 0 ? `#/components/schemas/${availableSchemas[0]}` : '' });
              } else {
                onSchemaChange({ type: e.target.value });
              }
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="object">Object</option>
            <option value="array">Array</option>
            <option value="string">String</option>
            <option value="number">Number</option>
            <option value="integer">Integer</option>
            <option value="boolean">Boolean</option>
            {availableSchemas.length > 0 && <option value="reference">Reference Schema</option>}
          </select>
        </div>

        {isReference && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Referenced Schema
            </label>
            <select
              value={currentSchema.$ref?.replace('#/components/schemas/', '') || ''}
              onChange={(e) => onSchemaChange({ $ref: `#/components/schemas/${e.target.value}` })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {availableSchemas.map(schemaName => (
                <option key={schemaName} value={schemaName}>
                  {schemaName}
                </option>
              ))}
            </select>
          </div>
        )}

        {schemaType === 'array' && !isReference && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Array Items
            </label>
            <select
              value={currentSchema.items?.$ref ? 'reference' : (currentSchema.items?.type || 'string')}
              onChange={(e) => {
                if (e.target.value === 'reference') {
                  onSchemaChange({
                    ...currentSchema,
                    items: { $ref: availableSchemas.length > 0 ? `#/components/schemas/${availableSchemas[0]}` : '' }
                  });
                } else {
                  onSchemaChange({
                    ...currentSchema,
                    items: { type: e.target.value }
                  });
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="string">String</option>
              <option value="number">Number</option>
              <option value="integer">Integer</option>
              <option value="boolean">Boolean</option>
              <option value="object">Object</option>
              {availableSchemas.length > 0 && <option value="reference">Reference Schema</option>}
            </select>
            
            {currentSchema.items?.$ref && (
              <select
                value={currentSchema.items.$ref?.replace('#/components/schemas/', '') || ''}
                onChange={(e) => onSchemaChange({
                  ...currentSchema,
                  items: { $ref: `#/components/schemas/${e.target.value}` }
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mt-2"
              >
                {availableSchemas.map(schemaName => (
                  <option key={schemaName} value={schemaName}>
                    {schemaName}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>
    );
  };

  const methodColor = {
    get: 'bg-blue-100 text-blue-800',
    post: 'bg-green-100 text-green-800',
    put: 'bg-yellow-100 text-yellow-800',
    delete: 'bg-red-100 text-red-800',
    patch: 'bg-purple-100 text-purple-800',
    options: 'bg-gray-100 text-gray-800',
    head: 'bg-indigo-100 text-indigo-800',
    trace: 'bg-pink-100 text-pink-800'
  }[method];

  const supportsRequestBody = ['post', 'put', 'patch'].includes(method);

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <span className={`px-3 py-1 rounded text-sm font-medium ${methodColor}`}>
          {method.toUpperCase()}
        </span>
        <span className="font-mono text-gray-800">{path}</span>
      </div>

      {/* Basic Information */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('basic')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <h4 className="font-medium text-gray-900">Basic Information</h4>
          {expandedSections.has('basic') ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
        </button>

        {expandedSections.has('basic') && (
          <div className="px-4 pb-4 space-y-4 border-t border-gray-200">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Summary
              </label>
              <input
                type="text"
                value={operation.summary || ''}
                onChange={(e) => updateBasicInfo('summary', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Brief description of the operation"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={operation.description || ''}
                onChange={(e) => updateBasicInfo('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Detailed description of the operation"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Operation ID
              </label>
              <input
                type="text"
                value={operation.operationId || ''}
                onChange={(e) => updateBasicInfo('operationId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="uniqueOperationId"
              />
            </div>
          </div>
        )}
      </div>

      {/* Parameters */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('parameters')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center">
            <h4 className="font-medium text-gray-900">Parameters</h4>
            <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
              {operation.parameters?.length || 0}
            </span>
          </div>
          <div className="flex items-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                addParameter();
              }}
              className="mr-2 p-1 hover:bg-gray-200 rounded transition-colors"
              title="Add Parameter"
            >
              <Plus className="w-4 h-4 text-gray-600" />
            </button>
            {expandedSections.has('parameters') ? (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-500" />
            )}
          </div>
        </button>

        {expandedSections.has('parameters') && (
          <div className="border-t border-gray-200">
            {operation.parameters?.map((param, index) => (
              <div key={index} className="p-4 border-b border-gray-100 last:border-b-0">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      value={param.name}
                      onChange={(e) => updateParameter(index, { ...param, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Parameter Name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <select
                      value={param.in}
                      onChange={(e) => updateParameter(index, { ...param, in: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {PARAMETER_LOCATIONS.map(location => (
                        <option key={location} value={location}>
                          {location}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={param.schema?.type || 'string'}
                      onChange={(e) => updateParameter(index, {
                        ...param,
                        schema: { ...param.schema, type: e.target.value as any }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {PARAMETER_TYPES.map(type => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <label className="flex items-center mr-4">
                      <input
                        type="checkbox"
                        checked={param.required || false}
                        onChange={(e) => updateParameter(index, { ...param, required: e.target.checked })}
                        className="mr-1"
                      />
                      <span className="text-sm text-gray-700">Required</span>
                    </label>
                    <button
                      onClick={() => removeParameter(index)}
                      className="p-2 hover:bg-red-100 rounded transition-colors"
                      title="Remove Parameter"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={param.description || ''}
                    onChange={(e) => updateParameter(index, { ...param, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Parameter description"
                  />
                </div>
              </div>
            ))}

            {(!operation.parameters || operation.parameters.length === 0) && (
              <div className="p-4 text-center text-gray-500">
                No parameters defined. Click the + button to add one.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Request Body */}
      {supportsRequestBody && (
        <div className="border border-gray-200 rounded-lg">
          <button
            onClick={() => toggleSection('requestBody')}
            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center">
              <h4 className="font-medium text-gray-900">Request Body</h4>
              {operation.requestBody && (
                <span className="ml-2 bg-green-100 text-green-600 px-2 py-1 rounded-full text-xs">
                  Configured
                </span>
              )}
            </div>
            <div className="flex items-center">
              {!operation.requestBody && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addRequestBody();
                  }}
                  className="mr-2 p-1 hover:bg-gray-200 rounded transition-colors"
                  title="Add Request Body"
                >
                  <Plus className="w-4 h-4 text-gray-600" />
                </button>
              )}
              {expandedSections.has('requestBody') ? (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-500" />
              )}
            </div>
          </button>

          {expandedSections.has('requestBody') && (
            <div className="border-t border-gray-200">
              {operation.requestBody ? (
                <div className="p-4 space-y-4">
                  {/* Request Body Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={operation.requestBody.description || ''}
                        onChange={(e) => updateRequestBody({
                          ...operation.requestBody,
                          description: e.target.value
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Request body description"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center mr-4">
                        <input
                          type="checkbox"
                          checked={operation.requestBody.required || false}
                          onChange={(e) => updateRequestBody({
                            ...operation.requestBody,
                            required: e.target.checked
                          })}
                          className="mr-1"
                        />
                        <span className="text-sm text-gray-700">Required</span>
                      </label>
                      <button
                        onClick={removeRequestBody}
                        className="p-2 hover:bg-red-100 rounded transition-colors"
                        title="Remove Request Body"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  </div>

                  {/* Content Types */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="font-medium text-gray-800">Content Types</h5>
                      <select
                        onChange={(e) => {
                          if (e.target.value && !operation.requestBody?.content[e.target.value]) {
                            addRequestBodyContent(e.target.value);
                          }
                          e.target.value = '';
                        }}
                        className="text-sm px-2 py-1 border border-gray-300 rounded"
                      >
                        <option value="">Add Content Type</option>
                        {CONTENT_TYPES.filter(ct => !operation.requestBody?.content[ct]).map(contentType => (
                          <option key={contentType} value={contentType}>
                            {contentType}
                          </option>
                        ))}
                      </select>
                    </div>

                    {Object.entries(operation.requestBody.content).map(([contentType, mediaType]) => (
                      <div key={contentType} className="border border-gray-200 rounded p-3 mb-3">
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-mono text-sm text-gray-700">{contentType}</span>
                          <button
                            onClick={() => removeRequestBodyContent(contentType)}
                            className="p-1 hover:bg-red-100 rounded transition-colors"
                            title="Remove Content Type"
                          >
                            <Trash2 className="w-3 h-3 text-red-600" />
                          </button>
                        </div>
                        
                        {renderSchemaSelector(
                          mediaType.schema,
                          (schema) => updateRequestBodyContent(contentType, { ...mediaType, schema }),
                          "Request Schema"
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 text-center text-gray-500">
                  No request body defined. Click the + button to add one.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Responses */}
      <div className="border border-gray-200 rounded-lg">
        <button
          onClick={() => toggleSection('responses')}
          className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center">
            <h4 className="font-medium text-gray-900">Responses</h4>
            <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
              {Object.keys(operation.responses).length}
            </span>
          </div>
          <div className="flex items-center">
            <select
              onChange={(e) => {
                if (e.target.value) {
                  addResponse(e.target.value);
                }
                e.target.value = '';
              }}
              className="mr-2 text-sm px-2 py-1 border border-gray-300 rounded"
            >
              <option value="">Add Response</option>
              <option value="200">200 - OK</option>
              <option value="201">201 - Created</option>
              <option value="204">204 - No Content</option>
              <option value="400">400 - Bad Request</option>
              <option value="401">401 - Unauthorized</option>
              <option value="403">403 - Forbidden</option>
              <option value="404">404 - Not Found</option>
              <option value="500">500 - Internal Server Error</option>
            </select>
            {expandedSections.has('responses') ? (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-500" />
            )}
          </div>
        </button>

        {expandedSections.has('responses') && (
          <div className="border-t border-gray-200">
            {Object.entries(operation.responses).map(([statusCode, response]) => (
              <div key={statusCode} className="p-4 border-b border-gray-100 last:border-b-0">
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2 py-1 rounded font-mono text-sm ${
                    statusCode.startsWith('2') ? 'bg-green-100 text-green-800' :
                    statusCode.startsWith('4') ? 'bg-yellow-100 text-yellow-800' :
                    statusCode.startsWith('5') ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {statusCode}
                  </span>
                  <button
                    onClick={() => removeResponse(statusCode)}
                    className="p-1 hover:bg-red-100 rounded transition-colors"
                    title="Remove Response"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={response.description}
                      onChange={(e) => updateResponse(statusCode, 'description', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Response description"
                    />
                  </div>

                  {/* Response Content */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h6 className="text-sm font-medium text-gray-700">Response Content</h6>
                      <select
                        onChange={(e) => {
                          if (e.target.value && !response.content?.[e.target.value]) {
                            addResponseContent(statusCode, e.target.value);
                          }
                          e.target.value = '';
                        }}
                        className="text-xs px-2 py-1 border border-gray-300 rounded"
                      >
                        <option value="">Add Content Type</option>
                        {CONTENT_TYPES.filter(ct => !response.content?.[ct]).map(contentType => (
                          <option key={contentType} value={contentType}>
                            {contentType}
                          </option>
                        ))}
                      </select>
                    </div>

                    {response.content && Object.entries(response.content).map(([contentType, mediaType]) => (
                      <div key={contentType} className="border border-gray-200 rounded p-3 mb-2">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono text-xs text-gray-600">{contentType}</span>
                          <button
                            onClick={() => removeResponseContent(statusCode, contentType)}
                            className="p-1 hover:bg-red-100 rounded transition-colors"
                            title="Remove Content Type"
                          >
                            <Trash2 className="w-3 h-3 text-red-600" />
                          </button>
                        </div>
                        
                        {renderSchemaSelector(
                          mediaType.schema,
                          (schema) => updateResponseContent(statusCode, contentType, { ...mediaType, schema }),
                          "Response Schema"
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};