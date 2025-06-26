import { useState, useEffect, useCallback } from 'react';
import { storageService } from '../utils/storage-service';
import { useAuth } from './useAuth';
import { 
  APISpecification, 
  SaveSpecRequest, 
  UpdateSpecRequest, 
  SearchFilters, 
  UserQuota,
  StorageStats 
} from '../types/storage';
import { OpenAPISpec } from '../types/openapi';

export const useCloudStorage = () => {
  const { authState } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const [quota, setQuota] = useState<UserQuota | null>(null);
  const [stats, setStats] = useState<StorageStats | null>(null);

  // Check if storage service is available
  const checkConnection = useCallback(async () => {
    try {
      const healthy = await storageService.checkHealth();
      setIsOnline(healthy);
      return healthy;
    } catch {
      setIsOnline(false);
      return false;
    }
  }, []);

  // Load user quota
  const loadQuota = useCallback(async () => {
    if (!authState.isAuthenticated) return;
    
    try {
      const quotaData = await storageService.getQuota();
      setQuota(quotaData);
    } catch (error) {
      console.error('Failed to load quota:', error);
    }
  }, [authState.isAuthenticated]);

  // Load storage statistics
  const loadStats = useCallback(async () => {
    if (!authState.isAuthenticated) return;
    
    try {
      const statsData = await storageService.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }, [authState.isAuthenticated]);

  // Save specification to cloud
  const saveToCloud = useCallback(async (
    spec: OpenAPISpec,
    metadata: {
      title?: string;
      description?: string;
      tags?: string[];
      isPublic?: boolean;
      comment?: string;
    } = {}
  ): Promise<string | null> => {
    if (!authState.isAuthenticated) {
      setError('Authentication required');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const request: SaveSpecRequest = {
        title: metadata.title || spec.info.title,
        description: metadata.description || spec.info.description,
        spec,
        tags: metadata.tags || [],
        isPublic: metadata.isPublic || false,
        comment: metadata.comment
      };

      const result = await storageService.saveSpecification(request);
      await loadQuota(); // Refresh quota after save
      return result.id;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save specification';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [authState.isAuthenticated, loadQuota]);

  // Update existing specification
  const updateInCloud = useCallback(async (
    specId: string,
    spec: OpenAPISpec,
    metadata: {
      title?: string;
      description?: string;
      tags?: string[];
      isPublic?: boolean;
      comment?: string;
    } = {}
  ): Promise<boolean> => {
    if (!authState.isAuthenticated) {
      setError('Authentication required');
      return false;
    }

    setIsLoading(true);
    setError(null);

    try {
      const request: UpdateSpecRequest = {
        title: metadata.title,
        description: metadata.description,
        spec,
        tags: metadata.tags,
        isPublic: metadata.isPublic,
        comment: metadata.comment
      };

      await storageService.updateSpecification(specId, request);
      await loadQuota(); // Refresh quota after update
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update specification';
      setError(message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [authState.isAuthenticated, loadQuota]);

  // Load specifications from cloud
  const loadFromCloud = useCallback(async (
    filters?: SearchFilters
  ): Promise<APISpecification[]> => {
    if (!authState.isAuthenticated) {
      setError('Authentication required');
      return [];
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await storageService.getSpecifications(filters);
      return result.specs;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load specifications';
      setError(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [authState.isAuthenticated]);

  // Load specific specification
  const loadSpecification = useCallback(async (specId: string): Promise<APISpecification | null> => {
    if (!authState.isAuthenticated) {
      setError('Authentication required');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const spec = await storageService.getSpecification(specId);
      return spec;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load specification';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [authState.isAuthenticated]);

  // Delete specification
  const deleteFromCloud = useCallback(async (specId: string): Promise<boolean> => {
    if (!authState.isAuthenticated) {
      setError('Authentication required');
      return false;
    }

    setIsLoading(true);
    setError(null);

    try {
      await storageService.deleteSpecification(specId);
      await loadQuota(); // Refresh quota after delete
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete specification';
      setError(message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [authState.isAuthenticated, loadQuota]);

  // Create share link
  const createShareLink = useCallback(async (
    specId: string,
    options: {
      expiresIn?: number;
      maxAccess?: number;
      password?: string;
      permissions?: {
        read: boolean;
        comment: boolean;
        download: boolean;
      };
    } = {}
  ): Promise<string | null> => {
    if (!authState.isAuthenticated) {
      setError('Authentication required');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await storageService.createShareLink(specId, options);
      return result.url;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create share link';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [authState.isAuthenticated]);

  // Auto-save functionality
  const startAutoSave = useCallback((specId: string, spec: OpenAPISpec) => {
    if (authState.isAuthenticated && isOnline) {
      storageService.startAutoSave(specId, spec);
    }
  }, [authState.isAuthenticated, isOnline]);

  const updateAutoSave = useCallback((spec: OpenAPISpec) => {
    if (authState.isAuthenticated && isOnline) {
      storageService.updateAutoSave(spec);
    }
  }, [authState.isAuthenticated, isOnline]);

  const stopAutoSave = useCallback(() => {
    storageService.stopAutoSave();
  }, []);

  // Initialize connection check and load data
  useEffect(() => {
    checkConnection();
    
    if (authState.isAuthenticated) {
      loadQuota();
      loadStats();
    }
  }, [authState.isAuthenticated, checkConnection, loadQuota, loadStats]);

  // Periodic connection check
  useEffect(() => {
    const interval = setInterval(checkConnection, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [checkConnection]);

  return {
    // State
    isLoading,
    error,
    isOnline,
    quota,
    stats,
    
    // Actions
    saveToCloud,
    updateInCloud,
    loadFromCloud,
    loadSpecification,
    deleteFromCloud,
    createShareLink,
    
    // Auto-save
    startAutoSave,
    updateAutoSave,
    stopAutoSave,
    
    // Utilities
    checkConnection,
    loadQuota,
    loadStats,
    clearError: () => setError(null)
  };
};