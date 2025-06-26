import React, { useState } from 'react';
import { 
  Info, 
  Map, 
  Database, 
  Plus, 
  ChevronDown, 
  ChevronRight, 
  Trash2,
  Edit3,
  Globe,
  Upload,
  RotateCcw,
  Code,
  Eye,
  Server,
  Wand2,
  Lock
} from 'lucide-react';
import { OpenAPISpec, HTTPMethod, EditorState } from '../types/openapi';
import { FeatureGate } from './auth/FeatureGate';
import { useAuth } from '../hooks/useAuth';
import { LoginDialog } from './auth/LoginDialog';

interface SidebarProps {
  spec: OpenAPISpec;
  editorState: EditorState;
  onEditorStateChange: (state: EditorState) => void;
  onAddPath: (path: string) => void;
  onRemovePath: (path: string) => void;
  onAddOperation: (path: string, method: HTTPMethod) => void;
  onRemoveOperation: (path: string, method: HTTPMethod) => void;
  onAddSchema: (name: string) => void;
  onRemoveSchema: (name: string) => void;
  onImportClick: () => void;
  onGenerateClick: () => void;
  onResetClick: () => void;
  onCodeEditorToggle: () => void;
  showCodeEditor: boolean;
  onMockServerToggle: () => void;
  showMockServer: boolean;
}

const HTTP_METHODS: HTTPMethod[] = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head', 'trace'];

const METHOD_COLORS = {
  get: 'bg-blue-100 text-blue-800',
  post: 'bg-green-100 text-green-800',
  put: 'bg-yellow-100 text-yellow-800',
  delete: 'bg-red-100 text-red-800',
  patch: 'bg-purple-100 text-purple-800',
  options: 'bg-gray-100 text-gray-800',
  head: 'bg-indigo-100 text-indigo-800',
  trace: 'bg-pink-100 text-pink-800'
};

export const Sidebar: React.FC<SidebarProps> = ({
  spec,
  editorState,
  onEditorStateChange,
  onAddPath,
  onRemovePath,
  onAddOperation,
  onRemoveOperation,
  onAddSchema,
  onRemoveSchema,
  onImportClick,
  onGenerateClick,
  onResetClick,
  onCodeEditorToggle,
  showCodeEditor,
  onMockServerToggle,
  showMockServer
}) => {
  const { authState } = useAuth();
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['info', 'paths', 'schemas']));
  const [newPathName, setNewPathName] = useState('');
  const [newSchemaName, setNewSchemaName] = useState('');
  const [showNewPath, setShowNewPath] = useState(false);
  const [showNewSchema, setShowNewSchema] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  const togglePathExpansion = (path: string) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedPaths(newExpanded);
  };

  const toggleSectionExpansion = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const handleAddPath = () => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }
    
    if (newPathName.trim()) {
      const path = newPathName.startsWith('/') ? newPathName : `/${newPathName}`;
      onAddPath(path);
      setNewPathName('');
      setShowNewPath(false);
    }
  };

  const handleAddSchema = () => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }
    
    if (newSchemaName.trim()) {
      onAddSchema(newSchemaName);
      setNewSchemaName('');
      setShowNewSchema(false);
    }
  };

  const handleAddOperation = (path: string, method: HTTPMethod) => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }
    
    onAddOperation(path, method);
  };

  const handleProtectedAction = (action: () => void) => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }
    action();
  };

  // Protected action wrapper
  const ProtectedButton: React.FC<{
    onClick: () => void;
    children: React.ReactNode;
    className?: string;
    title?: string;
    disabled?: boolean;
    requireAuth?: boolean;
  }> = ({ onClick, children, className, title, disabled, requireAuth = true }) => {
    const handleClick = () => {
      if (requireAuth && !authState.isAuthenticated) {
        setShowLoginDialog(true);
        return;
      }
      onClick();
    };

    return (
      <button
        onClick={handleClick}
        disabled={disabled}
        className={`${className} ${requireAuth && !authState.isAuthenticated ? 'relative group' : ''}`}
        title={requireAuth && !authState.isAuthenticated ? "Sign in required" : title}
      >
        {children}
        {requireAuth && !authState.isAuthenticated && (
          <Lock className="w-3 h-3 absolute -top-1 -right-1 text-gray-400" />
        )}
      </button>
    );
  };

  return (
    <>
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center mb-3">
            <Globe className="w-5 h-5 mr-2 text-blue-600" />
            API Structure
          </h2>
          
          {/* Action Buttons */}
          <div className="space-y-2">
            <div className="flex space-x-2">
              <FeatureGate
                feature="AI Generation"
                description="Generate APIs using natural language with advanced AI models"
                icon={<Wand2 className="w-6 h-6 text-white" />}
                premium
              >
                <button
                  onClick={onGenerateClick}
                  className="flex-1 flex items-center justify-center px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                >
                  <Wand2 className="w-4 h-4 mr-1" />
                  Generate
                </button>
              </FeatureGate>
              
              <FeatureGate
                feature="Import/Export"
                description="Import existing OpenAPI specifications and export your work"
                icon={<Upload className="w-6 h-6 text-white" />}
              >
                <button
                  onClick={onImportClick}
                  className="flex-1 flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  <Upload className="w-4 h-4 mr-1" />
                  Import
                </button>
              </FeatureGate>
              
              <button
                onClick={onResetClick}
                className="flex items-center justify-center px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                title="Reset to default"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            
            {/* View Toggle Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <FeatureGate
                feature="Code Editor"
                description="Real-time code synchronization with visual editor"
                icon={<Code className="w-6 h-6 text-white" />}
              >
                <button
                  onClick={onCodeEditorToggle}
                  className={`flex items-center justify-center px-3 py-2 rounded-lg transition-colors text-sm ${
                    showCodeEditor
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {showCodeEditor ? (
                    <>
                      <Eye className="w-4 h-4 mr-1" />
                      Hide Code
                    </>
                  ) : (
                    <>
                      <Code className="w-4 h-4 mr-1" />
                      Show Code
                    </>
                  )}
                </button>
              </FeatureGate>
              
              <FeatureGate
                feature="Mock Server"
                description="Generate realistic mock APIs for testing and development"
                icon={<Server className="w-6 h-6 text-white" />}
                premium
              >
                <button
                  onClick={onMockServerToggle}
                  className={`flex items-center justify-center px-3 py-2 rounded-lg transition-colors text-sm ${
                    showMockServer
                      ? 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {showMockServer ? (
                    <>
                      <Eye className="w-4 h-4 mr-1" />
                      Hide Mock
                    </>
                  ) : (
                    <>
                      <Server className="w-4 h-4 mr-1" />
                      Mock Server
                    </>
                  )}
                </button>
              </FeatureGate>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Info Section */}
          <div className="border-b border-gray-200">
            <button
              onClick={() => toggleSectionExpansion('info')}
              className="w-full p-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center">
                <Info className="w-4 h-4 mr-2 text-gray-600" />
                <span className="font-medium text-gray-900">API Info</span>
              </div>
              {expandedSections.has('info') ? (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-500" />
              )}
            </button>
            
            {expandedSections.has('info') && (
              <div className="pb-2">
                <button
                  onClick={() => onEditorStateChange({ selectedType: 'info' })}
                  className={`w-full px-6 py-2 text-left text-sm hover:bg-gray-50 transition-colors ${
                    editorState.selectedType === 'info' ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-600' : 'text-gray-700'
                  }`}
                >
                  <Edit3 className="w-3 h-3 mr-2 inline" />
                  Edit API Information
                </button>
              </div>
            )}
          </div>

          {/* Paths Section */}
          <div className="border-b border-gray-200">
            <button
              onClick={() => toggleSectionExpansion('paths')}
              className="w-full p-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center">
                <Map className="w-4 h-4 mr-2 text-gray-600" />
                <span className="font-medium text-gray-900">Paths</span>
              </div>
              <div className="flex items-center">
                <ProtectedButton
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowNewPath(true);
                  }}
                  className="mr-2 p-1 hover:bg-gray-200 rounded transition-colors"
                  title="Add Path"
                >
                  <Plus className="w-3 h-3 text-gray-600" />
                </ProtectedButton>
                {expandedSections.has('paths') ? (
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-500" />
                )}
              </div>
            </button>

            {expandedSections.has('paths') && (
              <div className="pb-2">
                {showNewPath && authState.isAuthenticated && (
                  <div className="px-6 py-2 bg-gray-50">
                    <input
                      type="text"
                      value={newPathName}
                      onChange={(e) => setNewPathName(e.target.value)}
                      placeholder="/new-path"
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => e.key === 'Enter' && handleAddPath()}
                      onBlur={() => {
                        if (!newPathName.trim()) setShowNewPath(false);
                      }}
                      autoFocus
                    />
                  </div>
                )}

                {Object.keys(spec.paths).map((path) => (
                  <div key={path} className="border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center justify-between px-6 py-2 hover:bg-gray-50">
                      <button
                        onClick={() => togglePathExpansion(path)}
                        className="flex-1 flex items-center text-left"
                      >
                        {expandedPaths.has(path) ? (
                          <ChevronDown className="w-3 h-3 mr-1 text-gray-500" />
                        ) : (
                          <ChevronRight className="w-3 h-3 mr-1 text-gray-500" />
                        )}
                        <span className="text-sm font-mono text-gray-800">{path}</span>
                      </button>
                      <ProtectedButton
                        onClick={() => onRemovePath(path)}
                        className="p-1 hover:bg-red-100 rounded transition-colors"
                        title="Remove Path"
                      >
                        <Trash2 className="w-3 h-3 text-red-600" />
                      </ProtectedButton>
                    </div>

                    {expandedPaths.has(path) && (
                      <div className="pl-8 pb-2">
                        {HTTP_METHODS.map((method) => {
                          const operation = spec.paths[path]?.[method];
                          return (
                            <div key={method} className="flex items-center justify-between py-1">
                              {operation ? (
                                <button
                                  onClick={() => onEditorStateChange({
                                    selectedType: 'operation',
                                    selectedPath: path,
                                    selectedMethod: method
                                  })}
                                  className={`flex-1 text-left px-2 py-1 rounded text-xs font-medium transition-colors ${
                                    METHOD_COLORS[method]
                                  } ${
                                    editorState.selectedType === 'operation' &&
                                    editorState.selectedPath === path &&
                                    editorState.selectedMethod === method
                                      ? 'ring-2 ring-blue-500'
                                      : ''
                                  }`}
                                >
                                  {method.toUpperCase()}
                                </button>
                              ) : (
                                <ProtectedButton
                                  onClick={() => handleAddOperation(path, method)}
                                  className="flex-1 text-left px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors border border-dashed border-gray-300"
                                >
                                  + {method.toUpperCase()}
                                </ProtectedButton>
                              )}
                              {operation && (
                                <ProtectedButton
                                  onClick={() => onRemoveOperation(path, method)}
                                  className="ml-2 p-1 hover:bg-red-100 rounded transition-colors"
                                  title="Remove Operation"
                                >
                                  <Trash2 className="w-3 h-3 text-red-600" />
                                </ProtectedButton>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Schemas Section */}
          <div>
            <button
              onClick={() => toggleSectionExpansion('schemas')}
              className="w-full p-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center">
                <Database className="w-4 h-4 mr-2 text-gray-600" />
                <span className="font-medium text-gray-900">Schemas</span>
              </div>
              <div className="flex items-center">
                <ProtectedButton
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowNewSchema(true);
                  }}
                  className="mr-2 p-1 hover:bg-gray-200 rounded transition-colors"
                  title="Add Schema"
                >
                  <Plus className="w-3 h-3 text-gray-600" />
                </ProtectedButton>
                {expandedSections.has('schemas') ? (
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-500" />
                )}
              </div>
            </button>

            {expandedSections.has('schemas') && (
              <div className="pb-2">
                {showNewSchema && authState.isAuthenticated && (
                  <div className="px-6 py-2 bg-gray-50">
                    <input
                      type="text"
                      value={newSchemaName}
                      onChange={(e) => setNewSchemaName(e.target.value)}
                      placeholder="SchemaName"
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => e.key === 'Enter' && handleAddSchema()}
                      onBlur={() => {
                        if (!newSchemaName.trim()) setShowNewSchema(false);
                      }}
                      autoFocus
                    />
                  </div>
                )}

                {spec.components?.schemas && Object.keys(spec.components.schemas).map((schemaName) => (
                  <div key={schemaName} className="flex items-center justify-between px-6 py-2 hover:bg-gray-50">
                    <button
                      onClick={() => onEditorStateChange({
                        selectedType: 'schema',
                        selectedSchema: schemaName
                      })}
                      className={`flex-1 text-left text-sm transition-colors ${
                        editorState.selectedType === 'schema' && editorState.selectedSchema === schemaName
                          ? 'text-blue-700 font-medium'
                          : 'text-gray-800'
                      }`}
                    >
                      {schemaName}
                    </button>
                    <ProtectedButton
                      onClick={() => onRemoveSchema(schemaName)}
                      className="p-1 hover:bg-red-100 rounded transition-colors"
                      title="Remove Schema"
                    >
                      <Trash2 className="w-3 h-3 text-red-600" />
                    </ProtectedButton>
                  </div>
                ))}
              </div>
            )}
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