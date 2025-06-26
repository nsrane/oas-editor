import { 
  APISpecification, 
  SaveSpecRequest, 
  UpdateSpecRequest, 
  SearchFilters, 
  SearchResult,
  StorageStats,
  UserQuota,
  AuditLog
} from '../types/storage';

const STORAGE_API_BASE = 'http://localhost:3003/api';

class StorageService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
      'X-Session-Id': this.getSessionId()
    };
  }

  private getSessionId(): string {
    let sessionId = sessionStorage.getItem('session_id');
    if (!sessionId) {
      sessionId = Math.random().toString(36).substring(2, 15) + 
                  Math.random().toString(36).substring(2, 15);
      sessionStorage.setItem('session_id', sessionId);
    }
    return sessionId;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }
    return response.json();
  }

  // Save a new specification
  async saveSpecification(request: SaveSpecRequest): Promise<{ id: string; message: string }> {
    const response = await fetch(`${STORAGE_API_BASE}/specs`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(request)
    });
    
    return this.handleResponse(response);
  }

  // Update an existing specification
  async updateSpecification(specId: string, request: UpdateSpecRequest): Promise<{ message: string; version?: number; changes: number }> {
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(request)
    });
    
    return this.handleResponse(response);
  }

  // Get user's specifications
  async getSpecifications(filters?: SearchFilters): Promise<SearchResult> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            params.append(key, value.join(','));
          } else {
            params.append(key, value.toString());
          }
        }
      });
    }
    
    const response = await fetch(`${STORAGE_API_BASE}/specs?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Get a specific specification
  async getSpecification(specId: string): Promise<APISpecification> {
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Delete a specification
  async deleteSpecification(specId: string): Promise<{ message: string }> {
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Get specification versions
  async getVersions(specId: string): Promise<any[]> {
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}/versions`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Get a specific version
  async getVersion(specId: string, version: number): Promise<any> {
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}/versions/${version}`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Create a share link
  async createShareLink(specId: string, options: {
    expiresIn?: number; // seconds
    maxAccess?: number;
    password?: string;
    permissions?: {
      read: boolean;
      comment: boolean;
      download: boolean;
    };
  }): Promise<{ shareId: string; url: string; expiresAt?: Date }> {
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}/share`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(options)
    });
    
    return this.handleResponse(response);
  }

  // Get user quota information
  async getQuota(): Promise<UserQuota> {
    const response = await fetch(`${STORAGE_API_BASE}/quota`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Get audit logs for a specification
  async getAuditLogs(specId: string, options?: {
    limit?: number;
    offset?: number;
  }): Promise<{ logs: AuditLog[]; total: number; hasMore: boolean }> {
    const params = new URLSearchParams();
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());
    
    const response = await fetch(`${STORAGE_API_BASE}/specs/${specId}/audit?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Get storage statistics
  async getStats(): Promise<StorageStats> {
    const response = await fetch(`${STORAGE_API_BASE}/stats`, {
      headers: this.getAuthHeaders()
    });
    
    return this.handleResponse(response);
  }

  // Check if storage service is available
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${STORAGE_API_BASE.replace('/api', '')}/health`);
      const health = await response.json();
      return health.status === 'healthy' && health.database === 'connected';
    } catch {
      return false;
    }
  }

  // Auto-save functionality
  private autoSaveTimer: NodeJS.Timeout | null = null;
  private pendingChanges: { specId: string; spec: any } | null = null;

  startAutoSave(specId: string, spec: any, intervalMs: number = 30000) {
    this.stopAutoSave();
    
    this.pendingChanges = { specId, spec };
    
    this.autoSaveTimer = setInterval(async () => {
      if (this.pendingChanges) {
        try {
          await this.updateSpecification(this.pendingChanges.specId, {
            spec: this.pendingChanges.spec,
            comment: 'Auto-save'
          });
          console.log('Auto-saved specification');
        } catch (error) {
          console.error('Auto-save failed:', error);
        }
      }
    }, intervalMs);
  }

  updateAutoSave(spec: any) {
    if (this.pendingChanges) {
      this.pendingChanges.spec = spec;
    }
  }

  stopAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    this.pendingChanges = null;
  }
}

export const storageService = new StorageService();