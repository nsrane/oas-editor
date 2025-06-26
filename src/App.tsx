import { useState } from 'react';
import { useOpenAPIEditor } from './hooks/useOpenAPIEditor';
import { AuthProvider } from './components/auth/AuthProvider';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MainEditor } from './components/MainEditor';
import { PreviewPanel } from './components/PreviewPanel';
import { CodeEditor } from './components/CodeEditor';
import { ImportDialog } from './components/ImportDialog';
import { GenerateDialog } from './components/GenerateDialog';
import { MockServerPanel } from './components/MockServerPanel';
import { CloudStoragePanel } from './components/CloudStorage/CloudStoragePanel';

function AppContent() {
  const {
    spec,
    editorState,
    setEditorState,
    syncEngine,
    onSpecFromCode,
    importSpec,
    resetSpec,
    updateInfo,
    addPath,
    removePath,
    addOperation,
    removeOperation,
    updateOperation,
    addSchema,
    removeSchema,
    updateSchema
  } = useOpenAPIEditor();

  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showCodeEditor, setShowCodeEditor] = useState(false);
  const [showMockServer, setShowMockServer] = useState(false);
  const [showCloudStorage, setShowCloudStorage] = useState(false);

  const handleAddOperation = (path: string, method: any) => {
    addOperation(path, method, {
      summary: `${method.toUpperCase()} ${path}`,
      responses: {
        '200': {
          description: 'Successful response'
        }
      }
    });
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset the API specification? This will remove all current data.')) {
      resetSpec();
    }
  };

  const handleGenerate = (generatedSpec: any) => {
    importSpec(generatedSpec);
    setEditorState({ selectedType: 'info' });
  };

  const handleLoadSpec = (loadedSpec: any) => {
    importSpec(loadedSpec);
    setEditorState({ selectedType: 'info' });
  };

  return (
    <div className="h-screen bg-gray-100 flex flex-col" data-testid="app-container">
      <Header />
      
      <div className="flex-1 flex">
        <Sidebar
          spec={spec}
          editorState={editorState}
          onEditorStateChange={setEditorState}
          onAddPath={addPath}
          onRemovePath={removePath}
          onAddOperation={handleAddOperation}
          onRemoveOperation={removeOperation}
          onAddSchema={(name) => addSchema(name, { type: 'object', properties: {} })}
          onRemoveSchema={removeSchema}
          onImportClick={() => setShowImportDialog(true)}
          onGenerateClick={() => setShowGenerateDialog(true)}
          onResetClick={handleReset}
          onCodeEditorToggle={() => setShowCodeEditor(!showCodeEditor)}
          showCodeEditor={showCodeEditor}
          onMockServerToggle={() => setShowMockServer(!showMockServer)}
          showMockServer={showMockServer}
          onCloudStorageToggle={() => setShowCloudStorage(!showCloudStorage)}
          showCloudStorage={showCloudStorage}
        />
        
        <div className="flex-1 flex">
          <MainEditor
            spec={spec}
            editorState={editorState}
            onUpdateInfo={updateInfo}
            onUpdateOperation={updateOperation}
            onUpdateSchema={updateSchema}
          />
          
          {showCodeEditor && syncEngine && (
            <div className="w-1/2 border-l border-gray-200">
              <CodeEditor
                syncEngine={syncEngine}
                onSpecChange={onSpecFromCode}
              />
            </div>
          )}
        </div>
        
        {showCloudStorage ? (
          <CloudStoragePanel
            currentSpec={spec}
            onLoadSpec={handleLoadSpec}
            onSpecSaved={(specId) => {
              console.log('Specification saved with ID:', specId);
            }}
          />
        ) : showMockServer ? (
          <MockServerPanel spec={spec} />
        ) : (
          <PreviewPanel spec={spec} />
        )}

        <ImportDialog
          isOpen={showImportDialog}
          onClose={() => setShowImportDialog(false)}
          onImport={importSpec}
        />

        <GenerateDialog
          isOpen={showGenerateDialog}
          onClose={() => setShowGenerateDialog(false)}
          onGenerate={handleGenerate}
        />
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;