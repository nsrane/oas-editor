import React, { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Code, FileText, AlertCircle, CheckCircle, RotateCcw } from 'lucide-react';
import { SyncEngine, SyncState, SyncFormat, ValidationError } from '../utils/sync-engine';

interface CodeEditorProps {
  syncEngine: SyncEngine;
  onSpecChange: (spec: any, timestamp: number) => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  syncEngine,
  onSpecChange
}) => {
  const [syncState, setSyncState] = useState<SyncState>(syncEngine.getState());
  const [isEditorReady, setIsEditorReady] = useState(false);
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const lastUpdateRef = useRef<number>(0);

  // Subscribe to sync engine changes
  useEffect(() => {
    const unsubscribe = syncEngine.subscribe((state) => {
      setSyncState(state);
      
      // Update editor content if it changed externally
      if (editorRef.current && state.lastModified > lastUpdateRef.current) {
        const currentValue = editorRef.current.getValue();
        if (currentValue !== state.content) {
          editorRef.current.setValue(state.content);
        }
      }
    });

    return unsubscribe;
  }, [syncEngine]);

  // Setup Monaco editor
  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setIsEditorReady(true);

    // Configure JSON schema validation for OpenAPI
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      schemas: [{
        uri: 'http://json-schema.org/draft-07/schema#',
        fileMatch: ['*'],
        schema: {
          type: 'object',
          properties: {
            openapi: {
              type: 'string',
              pattern: '^3\\.(0|1)\\.[0-9]+$'
            },
            info: {
              type: 'object',
              required: ['title', 'version'],
              properties: {
                title: { type: 'string' },
                version: { type: 'string' },
                description: { type: 'string' }
              }
            },
            paths: {
              type: 'object',
              patternProperties: {
                '^/': {
                  type: 'object'
                }
              }
            }
          },
          required: ['openapi', 'info', 'paths']
        }
      }]
    });

    // Setup change handler with debouncing
    let changeTimer: NodeJS.Timeout;
    editor.onDidChangeModelContent(() => {
      clearTimeout(changeTimer);
      changeTimer = setTimeout(() => {
        const content = editor.getValue();
        const timestamp = Date.now();
        lastUpdateRef.current = timestamp;
        
        // Update sync engine and get validation result
        const result = syncEngine.updateFromText(content, timestamp);
        
        // If valid, notify parent component
        if (result && result.success && result.spec) {
          onSpecChange(result.spec, timestamp);
        }
      }, 300);
    });

    // Setup custom error markers
    updateErrorMarkers();
  };

  // Update error markers in editor
  const updateErrorMarkers = () => {
    if (!editorRef.current || !monacoRef.current) return;

    const markers = syncState.errors.map((error: ValidationError) => ({
      startLineNumber: error.line,
      startColumn: error.column,
      endLineNumber: error.line,
      endColumn: error.column + 10,
      message: error.message,
      severity: error.severity === 'error' 
        ? monacoRef.current.MarkerSeverity.Error
        : error.severity === 'warning'
        ? monacoRef.current.MarkerSeverity.Warning
        : monacoRef.current.MarkerSeverity.Info
    }));

    monacoRef.current.editor.setModelMarkers(
      editorRef.current.getModel(),
      'openapi-validation',
      markers
    );
  };

  // Update markers when errors change
  useEffect(() => {
    if (isEditorReady) {
      updateErrorMarkers();
    }
  }, [syncState.errors, isEditorReady]);

  const handleFormatSwitch = (format: SyncFormat) => {
    syncEngine.switchFormat(format);
  };

  const handleFormatDocument = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.action.formatDocument').run();
    }
  };

  const getLanguage = () => {
    return syncState.format === 'json' ? 'json' : 'yaml';
  };

  const getStatusColor = () => {
    if (syncState.isValid) return 'text-green-600';
    if (syncState.errors.some(e => e.severity === 'error')) return 'text-red-600';
    return 'text-yellow-600';
  };

  const getStatusIcon = () => {
    if (syncState.isValid) return <CheckCircle className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-3">
          <Code className="w-5 h-5 text-gray-600" />
          <h3 className="font-medium text-gray-900">Code Editor</h3>
          <div className={`flex items-center space-x-1 ${getStatusColor()}`}>
            {getStatusIcon()}
            <span className="text-sm">
              {syncState.isValid ? 'Valid' : `${syncState.errors.length} errors`}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Format Toggle */}
          <div className="flex rounded-md bg-gray-100 p-1">
            <button
              onClick={() => handleFormatSwitch('yaml')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                syncState.format === 'yaml'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              YAML
            </button>
            <button
              onClick={() => handleFormatSwitch('json')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                syncState.format === 'json'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              JSON
            </button>
          </div>

          {/* Format Document */}
          <button
            onClick={handleFormatDocument}
            className="p-2 hover:bg-gray-200 rounded transition-colors"
            title="Format Document"
          >
            <FileText className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 relative">
        <Editor
          height="100%"
          language={getLanguage()}
          value={syncState.content}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            roundedSelection: false,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            insertSpaces: true,
            wordWrap: 'on',
            folding: true,
            foldingStrategy: 'indentation',
            showFoldingControls: 'always',
            bracketPairColorization: { enabled: true },
            guides: {
              indentation: true,
              bracketPairs: true
            },
            suggest: {
              showKeywords: true,
              showSnippets: true
            },
            quickSuggestions: {
              other: true,
              comments: false,
              strings: true
            }
          }}
          theme="vs"
        />
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between p-2 border-t border-gray-200 bg-gray-50 text-xs">
        <div className="flex items-center space-x-4">
          <span className="text-gray-600">
            Format: <span className="font-medium">{syncState.format.toUpperCase()}</span>
          </span>
          <span className="text-gray-600">
            Lines: <span className="font-medium">{syncState.content.split('\n').length}</span>
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
          {syncState.warnings && syncState.warnings.length > 0 && (
            <span className="text-yellow-600">
              {syncState.warnings.length} warnings
            </span>
          )}
          <span className="text-gray-500">
            Last modified: {new Date(syncState.lastModified).toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Error Panel */}
      {syncState.errors.length > 0 && (
        <div className="border-t border-gray-200 bg-red-50 max-h-32 overflow-y-auto">
          <div className="p-3">
            <h4 className="text-sm font-medium text-red-900 mb-2">Validation Errors</h4>
            <div className="space-y-1">
              {syncState.errors.map((error, index) => (
                <div key={index} className="text-xs text-red-800">
                  <span className="font-mono">Line {error.line}:{error.column}</span>
                  <span className="ml-2">{error.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Warnings Panel */}
      {syncState.warnings && syncState.warnings.length > 0 && (
        <div className="border-t border-gray-200 bg-yellow-50 max-h-24 overflow-y-auto">
          <div className="p-3">
            <h4 className="text-sm font-medium text-yellow-900 mb-2">Warnings</h4>
            <div className="space-y-1">
              {syncState.warnings.map((warning, index) => (
                <div key={index} className="text-xs text-yellow-800">
                  {warning}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};