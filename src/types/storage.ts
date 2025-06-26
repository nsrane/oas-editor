export interface APISpecification {
  _id?: string;
  id: string;
  userId: string;
  title: string;
  description?: string;
  version: string;
  spec: any; // OpenAPI specification object
  tags: string[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastAccessedAt: Date;
  accessCount: number;
  size: number; // Size in bytes
  checksum: string; // MD5 hash for integrity
}

export interface SpecificationVersion {
  _id?: string;
  specId: string;
  version: number;
  spec: any;
  changes: ChangeRecord[];
  createdAt: Date;
  createdBy: string;
  comment?: string;
  size: number;
  checksum: string;
}

export interface ChangeRecord {
  type: 'create' | 'update' | 'delete';
  path: string;
  oldValue?: any;
  newValue?: any;
  timestamp: Date;
  userId: string;
}

export interface AuditLog {
  _id?: string;
  specId: string;
  userId: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'share' | 'export' | 'import';
  details: {
    userAgent?: string;
    ipAddress?: string;
    changes?: ChangeRecord[];
    metadata?: Record<string, any>;
  };
  timestamp: Date;
  sessionId?: string;
}

export interface UserQuota {
  _id?: string;
  userId: string;
  maxSpecs: number;
  maxSpecSize: number; // in bytes
  maxVersionsPerSpec: number;
  currentSpecs: number;
  currentStorage: number; // in bytes
  lastReset: Date;
  plan: 'free' | 'pro' | 'enterprise';
}

export interface ShareLink {
  _id?: string;
  id: string;
  specId: string;
  createdBy: string;
  expiresAt?: Date;
  accessCount: number;
  maxAccess?: number;
  password?: string;
  permissions: {
    read: boolean;
    comment: boolean;
    download: boolean;
  };
  createdAt: Date;
  lastAccessedAt?: Date;
}

export interface StorageStats {
  totalSpecs: number;
  totalUsers: number;
  totalStorage: number;
  avgSpecSize: number;
  popularTags: Array<{ tag: string; count: number }>;
  recentActivity: AuditLog[];
}

export interface SaveSpecRequest {
  title: string;
  description?: string;
  spec: any;
  tags?: string[];
  isPublic?: boolean;
  comment?: string;
}

export interface UpdateSpecRequest {
  title?: string;
  description?: string;
  spec?: any;
  tags?: string[];
  isPublic?: boolean;
  comment?: string;
}

export interface SearchFilters {
  query?: string;
  tags?: string[];
  isPublic?: boolean;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sortBy?: 'title' | 'createdAt' | 'updatedAt' | 'accessCount';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  specs: APISpecification[];
  total: number;
  hasMore: boolean;
}