import React, { useState, useRef } from 'react';
import { Upload, X, AlertCircle, CheckCircle, FileText, AlertTriangle, Lock } from 'lucide-react';
import { parseOpenAPIFile, ParseResult } from '../utils/openapi-parser';
import { OpenAPISpec } from '../types/openapi';
import { useAuth } from '../hooks/useAuth';
import { LoginDialog } from './auth/LoginDialog';

interface ImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (spec: OpenAPISpec) => void;
}

export const ImportDialog: React.FC<ImportDialogProps> = ({
  isOpen,
  onClose,
  onImport
}) => {
  const { authState } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = (file: File) => {
    if (!authState.isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }

    setSelectedFile(file);
    setParseResult(null);
    processFile(file);
  };

  const processFile = async (file: File) => {
    setIsProcessing(true);
    try {
      const result = await parseOpenAPIFile(file);
      setParseResult(result);
    } catch (error) {
      setParseResult({
        success: false,
        error: `Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleImport = () => {
    if (parseResult?.success && parseResult.data) {
      onImport(parseResult.data);
      onClose();
      resetDialog();
    }
  };

  const resetDialog = () => {
    setSelectedFile(null);
    setParseResult(null);
    setIsProcessing(false);
    setIsDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    onClose();
    resetDialog();
  };

  const getFileIcon = (fileName: string) => {
    if (fileName.endsWith('.json')) {
      return <FileText className="w-8 h-8 text-blue-500" />;
    } else if (fileName.endsWith('.yaml') || fileName.endsWith('.yml')) {
      return <FileText className="w-8 h-8 text-green-500" />;
    }
    return <FileText className="w-8 h-8 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <Upload className="w-5 h-5 mr-2 text-blue-600" />
              Import OpenAPI Specification
              {!authState.isAuthenticated && (
                <Lock className="w-4 h-4 ml-2 text-gray-400" />
              )}
            </h2>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Authentication Notice */}
            {!authState.isAuthenticated && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Lock className="w-5 h-5 text-blue-600 mr-2" />
                  <div>
                    <h4 className="font-medium text-blue-900">Sign In Required</h4>
                    <p className="text-sm text-blue-800 mt-1">
                      Please sign in to import OpenAPI specifications. Your imported APIs will be saved securely.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLoginDialog(true)}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  Sign In to Import
                </button>
              </div>
            )}

            {/* File Upload Area */}
            {!selectedFile && (
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  !authState.isAuthenticated
                    ? 'border-gray-200 bg-gray-50 opacity-50'
                    : isDragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
                onDragOver={authState.isAuthenticated ? handleDragOver : undefined}
                onDragLeave={authState.isAuthenticated ? handleDragLeave : undefined}
                onDrop={authState.isAuthenticated ? handleDrop : undefined}
              >
                <Upload className={`w-12 h-12 mx-auto mb-4 ${
                  authState.isAuthenticated ? 'text-gray-400' : 'text-gray-300'
                }`} />
                <h3 className={`text-lg font-medium mb-2 ${
                  authState.isAuthenticated ? 'text-gray-900' : 'text-gray-500'
                }`}>
                  Upload OpenAPI File
                </h3>
                <p className={`mb-4 ${
                  authState.isAuthenticated ? 'text-gray-600' : 'text-gray-400'
                }`}>
                  {authState.isAuthenticated 
                    ? 'Drag and drop your OpenAPI YAML or JSON file here, or click to browse'
                    : 'Sign in to upload and import OpenAPI specifications'
                  }
                </p>
                <button
                  onClick={() => authState.isAuthenticated ? fileInputRef.current?.click() : setShowLoginDialog(true)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    authState.isAuthenticated
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {authState.isAuthenticated ? 'Choose File' : 'Sign In Required'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.yaml,.yml"
                  onChange={handleFileInputChange}
                  className="hidden"
                  disabled={!authState.isAuthenticated}
                />
                <div className={`mt-4 text-sm ${
                  authState.isAuthenticated ? 'text-gray-500' : 'text-gray-400'
                }`}>
                  <p>Supported formats: JSON (.json), YAML (.yaml, .yml)</p>
                  <p>Maximum file size: 10MB</p>
                  <p>OpenAPI versions: 3.0.x, 3.1.x</p>
                </div>
              </div>
            )}

            {/* Selected File Info */}
            {selectedFile && (
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  {getFileIcon(selectedFile.name)}
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{selectedFile.name}</h4>
                    <p className="text-sm text-gray-600">
                      {formatFileSize(selectedFile.size)} • {selectedFile.type || 'Unknown type'}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      setParseResult(null);
                    }}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              </div>
            )}

            {/* Processing State */}
            {isProcessing && (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Processing file...</span>
              </div>
            )}

            {/* Parse Results */}
            {parseResult && !isProcessing && (
              <div className="space-y-4">
                {parseResult.success ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                      <h4 className="font-medium text-green-900">File parsed successfully!</h4>
                    </div>
                    {parseResult.data && (
                      <div className="mt-3 text-sm text-green-800">
                        <p><strong>API:</strong> {parseResult.data.info.title}</p>
                        <p><strong>Version:</strong> {parseResult.data.info.version}</p>
                        <p><strong>OpenAPI:</strong> {parseResult.data.openapi}</p>
                        <p><strong>Paths:</strong> {Object.keys(parseResult.data.paths).length}</p>
                        <p><strong>Schemas:</strong> {Object.keys(parseResult.data.components?.schemas || {}).length}</p>
                      </div>
                    )}
                    {parseResult.warnings && parseResult.warnings.length > 0 && (
                      <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                        <div className="flex items-center mb-2">
                          <AlertTriangle className="w-4 h-4 text-yellow-600 mr-1" />
                          <span className="text-sm font-medium text-yellow-800">Warnings:</span>
                        </div>
                        <ul className="text-xs text-yellow-700 space-y-1">
                          {parseResult.warnings.map((warning, index) => (
                            <li key={index}>• {warning}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                      <h4 className="font-medium text-red-900">Import failed</h4>
                    </div>
                    <p className="mt-2 text-sm text-red-800 whitespace-pre-line">
                      {parseResult.error}
                    </p>
                  </div>
                )}
              </div>
            )}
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
              onClick={handleImport}
              disabled={!parseResult?.success || isProcessing || !authState.isAuthenticated}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              Import API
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