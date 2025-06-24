import { useState, useCallback, useRef, useEffect } from 'react';
import { OpenAPISpec, PathItemObject, OperationObject, SchemaObject, HTTPMethod, EditorState } from '../types/openapi';
import { createSyncEngine, SyncEngine } from '../utils/sync-engine';

const defaultSpec: OpenAPISpec = {
  openapi: '3.0.0',
  info: {
    title: 'My API',
    description: 'A sample API',
    version: '1.0.0'
  },
  paths: {},
  components: {
    schemas: {}
  }
};

export const useOpenAPIEditor = () => {
  const [spec, setSpec] = useState<OpenAPISpec>(defaultSpec);
  const [editorState, setEditorState] = useState<EditorState>({
    selectedType: 'info'
  });
  
  const syncEngineRef = useRef<SyncEngine | null>(null);
  const lastUpdateTimestamp = useRef<number>(0);

  // Initialize sync engine
  useEffect(() => {
    syncEngineRef.current = createSyncEngine(spec);
    return () => {
      syncEngineRef.current?.dispose();
    };
  }, []);

  // Update sync engine when spec changes from visual editor
  const updateSyncEngine = useCallback((newSpec: OpenAPISpec) => {
    if (syncEngineRef.current) {
      const timestamp = Date.now();
      lastUpdateTimestamp.current = timestamp;
      syncEngineRef.current.updateFromSpec(newSpec, timestamp);
    }
  }, []);

  // Handle spec updates from code editor
  const handleSpecFromCode = useCallback((newSpec: OpenAPISpec, timestamp: number) => {
    // Prevent circular updates
    if (timestamp <= lastUpdateTimestamp.current) {
      return;
    }
    
    lastUpdateTimestamp.current = timestamp;
    setSpec(newSpec);
  }, []);

  const importSpec = useCallback((importedSpec: OpenAPISpec) => {
    setSpec(importedSpec);
    updateSyncEngine(importedSpec);
    // Reset editor state to info when importing
    setEditorState({ selectedType: 'info' });
  }, [updateSyncEngine]);

  const resetSpec = useCallback(() => {
    setSpec(defaultSpec);
    updateSyncEngine(defaultSpec);
    setEditorState({ selectedType: 'info' });
  }, [updateSyncEngine]);

  const updateInfo = useCallback((info: Partial<OpenAPISpec['info']>) => {
    const newSpec = {
      ...spec,
      info: { ...spec.info, ...info }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const addPath = useCallback((path: string) => {
    const newSpec = {
      ...spec,
      paths: {
        ...spec.paths,
        [path]: {}
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const removePath = useCallback((path: string) => {
    const newPaths = { ...spec.paths };
    delete newPaths[path];
    const newSpec = { ...spec, paths: newPaths };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const updatePath = useCallback((oldPath: string, newPath: string, pathItem: PathItemObject) => {
    const newPaths = { ...spec.paths };
    if (oldPath !== newPath) {
      delete newPaths[oldPath];
    }
    newPaths[newPath] = pathItem;
    const newSpec = { ...spec, paths: newPaths };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const addOperation = useCallback((path: string, method: HTTPMethod, operation: OperationObject) => {
    // Ensure default responses based on method
    const defaultResponses = operation.responses || {};
    
    // Add default response if none exist
    if (Object.keys(defaultResponses).length === 0) {
      if (method === 'post') {
        defaultResponses['201'] = { description: 'Created' };
      } else if (method === 'delete') {
        defaultResponses['204'] = { description: 'No Content' };
      } else {
        defaultResponses['200'] = { description: 'Successful response' };
      }
    }

    const newOperation = {
      ...operation,
      responses: defaultResponses
    };

    const newSpec = {
      ...spec,
      paths: {
        ...spec.paths,
        [path]: {
          ...spec.paths[path],
          [method]: newOperation
        }
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const removeOperation = useCallback((path: string, method: HTTPMethod) => {
    const pathItem = { ...spec.paths[path] };
    delete pathItem[method];
    const newSpec = {
      ...spec,
      paths: {
        ...spec.paths,
        [path]: pathItem
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const updateOperation = useCallback((path: string, method: HTTPMethod, operation: OperationObject) => {
    const newSpec = {
      ...spec,
      paths: {
        ...spec.paths,
        [path]: {
          ...spec.paths[path],
          [method]: operation
        }
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const addSchema = useCallback((name: string, schema: SchemaObject) => {
    const newSpec = {
      ...spec,
      components: {
        ...spec.components,
        schemas: {
          ...spec.components?.schemas,
          [name]: schema
        }
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const removeSchema = useCallback((name: string) => {
    const newSchemas = { ...spec.components?.schemas };
    delete newSchemas[name];
    const newSpec = {
      ...spec,
      components: {
        ...spec.components,
        schemas: newSchemas
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  const updateSchema = useCallback((name: string, schema: SchemaObject) => {
    const newSpec = {
      ...spec,
      components: {
        ...spec.components,
        schemas: {
          ...spec.components?.schemas,
          [name]: schema
        }
      }
    };
    setSpec(newSpec);
    updateSyncEngine(newSpec);
  }, [spec, updateSyncEngine]);

  return {
    spec,
    editorState,
    setEditorState,
    syncEngine: syncEngineRef.current,
    onSpecFromCode: handleSpecFromCode,
    importSpec,
    resetSpec,
    updateInfo,
    addPath,
    removePath,
    updatePath,
    addOperation,
    removeOperation,
    updateOperation,
    addSchema,
    removeSchema,
    updateSchema
  };
};