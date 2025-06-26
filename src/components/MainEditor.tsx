import React, { useState } from 'react';
import { FileText } from 'lucide-react';
import { OpenAPISpec, EditorState, HTTPMethod } from '../types/openapi';
import { InfoEditor } from './editors/InfoEditor';
import { OperationEditor } from './editors/OperationEditor';
import { SchemaEditor } from './editors/SchemaEditor';
import { useAuth } from '../hooks/useAuth';
import { LoginDialog } from './auth/LoginDialog';

interface MainEditorProps {
  spec: OpenAPISpec;
  editorState: EditorState;
  onUpdateInfo: (info: Partial<OpenAPISpec['info']>) => void;
  onUpdateOperation: (path: string, method: HTTPMethod, operation: any) => void;
  onUpdateSchema: (name: string, schema: any) => void;
}

export const MainEditor: React.FC<MainEditorProps> = ({
  spec,
  editorState,
  onUpdateInfo,
  onUpdateOperation,
  onUpdateSchema
}) => {
  const { authState } = useAuth();
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  // Get available schemas for reference in operations
  const availableSchemas = Object.keys(spec.components?.schemas || {});

  // Wrapper function to require authentication for editing
  const requireAuth = <T extends any[]>(fn: (...args: T) => void) => {
    return (...args: T) => {
      if (!authState.isAuthenticated) {
        setShowLoginDialog(true);
        return;
      }
      fn(...args);
    };
  };

  const renderEditor = () => {
    switch (editorState.selectedType) {
      case 'info':
        return (
          <InfoEditor
            info={spec.info}
            onUpdate={requireAuth(onUpdateInfo)}
          />
        );

      case 'operation':
        if (!editorState.selectedPath || !editorState.selectedMethod) {
          return <div className="text-gray-500">No operation selected</div>;
        }
        
        const operation = spec.paths[editorState.selectedPath]?.[editorState.selectedMethod];
        if (!operation) {
          return <div className="text-gray-500">Operation not found</div>;
        }

        return (
          <OperationEditor
            operation={operation}
            method={editorState.selectedMethod}
            path={editorState.selectedPath}
            availableSchemas={availableSchemas}
            onUpdate={requireAuth((updatedOperation) => 
              onUpdateOperation(editorState.selectedPath!, editorState.selectedMethod!, updatedOperation)
            )}
          />
        );

      case 'schema':
        if (!editorState.selectedSchema) {
          return <div className="text-gray-500">No schema selected</div>;
        }

        const schema = spec.components?.schemas?.[editorState.selectedSchema];
        if (!schema) {
          return <div className="text-gray-500">Schema not found</div>;
        }

        return (
          <SchemaEditor
            schema={schema}
            schemaName={editorState.selectedSchema}
            onUpdate={requireAuth((updatedSchema) => 
              onUpdateSchema(editorState.selectedSchema!, updatedSchema)
            )}
          />
        );

      default:
        return (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <FileText className="w-16 h-16 mb-4 text-gray-300" />
            <p className="text-lg font-medium mb-2">Welcome to the Visual API Editor</p>
            <p className="text-sm text-center max-w-md">
              Select an item from the sidebar to start editing your OpenAPI specification. 
              You can add paths, operations, and schemas to build your API documentation.
            </p>
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg max-w-md">
              <h3 className="font-medium text-blue-900 mb-2">Quick Start Tips:</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Start by updating your API information</li>
                <li>• Add paths for your endpoints</li>
                <li>• Create schemas for your data models</li>
                <li>• Use schemas in request/response bodies</li>
                <li>• Generate APIs with AI using the Generate button</li>
              </ul>
            </div>
          </div>
        );
    }
  };

  return (
    <>
      <div className="flex-1 bg-white overflow-y-auto">
        <div className="p-6">
          {renderEditor()}
        </div>
      </div>

      <LoginDialog
        isOpen={showLoginDialog}
        onClose={() => setShowLoginDialog(false)}
      />
    </>
  );
};
}