import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  Save, 
  Upload, 
  Download, 
  Share2, 
  Trash2, 
  Clock, 
  Eye,
  Lock,
  Globe,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Search,
  Filter,
  Plus,
  MoreVertical
} from 'lucide-react';
import { useCloudStorage } from '../../hooks/useCloudStorage';
import { useAuth } from '../../hooks/useAuth';
import { APISpecification, SearchFilters } from '../../types/storage';
import { OpenAPISpec } from '../../types/openapi';

interface CloudStoragePanelProps {
  currentSpec: OpenAPISpec;
  onLoadSpec: (spec: OpenAPISpec) => void;
  onSpecSaved?: (specId: string) => void;
}

export const CloudStoragePanel: React.FC<CloudStoragePanelProps> = ({
  currentSpec,
  onLoadSpec,
  onSpecSaved
}) => {
  const { authState } = useAuth();
  const {
    isLoading,
    error,
    isOnline,
    quota,
    saveToCloud,
    updateInCloud,
    loadFromCloud,
    deleteFromCloud,
    createShareLink,
    clearError
  } = useCloudStorage();

  const [specifications, setSpecifications] = useState<APISpecification[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showPublicOnly, setShowPublicOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'title' | 'createdAt' | 'updatedAt' | 'accessCount'>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState<string | null>(null);
  const [selectedSpec, setSelectedSpec] = useState<APISpecification | null>(null);

  // Load specifications
  const loadSpecs = async () => {
    const filters: SearchFilters = {
      query: searchQuery || undefined,
      tags: selectedTags.length > 0 ? selectedTags : undefined,
      isPublic: showPublicOnly ? true : undefined,
      sortBy,
      sortOrder,
      limit: 50
    };

    const specs = await loadFromCloud(filters);
    setSpecifications(specs);
  };

  // Load specs on mount and when filters change
  useEffect(() => {
    if (authState.isAuthenticated && isOnline) {
      loadSpecs();
    }
  }, [authState.isAuthenticated, isOnline, searchQuery, selectedTags, showPublicOnly, sortBy, sortOrder]);

  // Save current specification
  const handleSave = async (metadata: {
    title: string;
    description?: string;
    tags: string[];
    isPublic: boolean;
    comment?: string;
  }) => {
    const specId = await saveToCloud(currentSpec, metadata);
    if (specId) {
      setShowSaveDialog(false);
      await loadSpecs();
      onSpecSaved?.(specId);
    }
  };

  // Load specification
  const handleLoad = async (spec: APISpecification) => {
    onLoadSpec(spec.spec);
    setSelectedSpec(spec);
  };

  // Delete specification
  const handleDelete = async (specId: string) => {
    if (confirm('Are you sure you want to delete this specification?')) {
      const success = await deleteFromCloud(specId);
      if (success) {
        await loadSpecs();
      }
    }
  };

  // Share specification
  const handleShare = async (specId: string, options: any) => {
    const shareUrl = await createShareLink(specId, options);
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
      setShowShareDialog(null);
      // Show success message
    }
  };

  // Format file size
  const formatSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Format date
  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!authState.isAuthenticated) {
    return (
      <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
        <div className="p-6 text-center">
          <Cloud className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Cloud Storage</h3>
          <p className="text-gray-600 text-sm">
            Sign in to save and sync your API specifications across devices.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-96 bg-white border-l border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <Cloud className="w-5 h-5 mr-2 text-blue-600" />
            Cloud Storage
          </h2>
          <div className="flex items-center space-x-1">
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-xs text-gray-600">
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Quota Information */}
        {quota && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-blue-900">Storage Usage</span>
              <span className="text-xs text-blue-700">{quota.plan.toUpperCase()}</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-blue-800">
                <span>Specifications: {quota.currentSpecs}/{quota.maxSpecs}</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full" 
                  style={{ width: `${(quota.currentSpecs / quota.maxSpecs) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-blue-800">
                <span>Storage: {formatSize(quota.currentStorage)}</span>
                <span>{formatSize(quota.maxSpecs * quota.maxSpecSize)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={() => setShowSaveDialog(true)}
            disabled={isLoading || !isOnline}
            className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            <Save className="w-4 h-4 mr-2" />
            Save to Cloud
          </button>
          
          <button
            onClick={loadSpecs}
            disabled={isLoading}
            className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <AlertCircle className="w-4 h-4 text-red-600 mr-2" />
                <span className="text-sm text-red-800">{error}</span>
              </div>
              <button
                onClick={clearError}
                className="text-red-600 hover:text-red-800"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      <div className="p-4 border-b border-gray-200">
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search specifications..."
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="flex-1 text-xs border border-gray-300 rounded px-2 py-1"
            >
              <option value="updatedAt">Last Modified</option>
              <option value="createdAt">Created</option>
              <option value="title">Title</option>
              <option value="accessCount">Most Accessed</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-2 py-1 border border-gray-300 rounded text-xs"
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>
      </div>

      {/* Specifications List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin text-gray-400 mr-2" />
            <span className="text-gray-600">Loading specifications...</span>
          </div>
        ) : specifications.length === 0 ? (
          <div className="text-center py-8">
            <Cloud className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Specifications</h3>
            <p className="text-gray-600 text-sm mb-4">
              Save your first API specification to get started.
            </p>
            <button
              onClick={() => setShowSaveDialog(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mx-auto"
            >
              <Plus className="w-4 h-4 mr-2" />
              Save Current Spec
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {specifications.map((spec) => (
              <div key={spec.id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 truncate">{spec.title}</h4>
                    <p className="text-sm text-gray-600 truncate">{spec.description}</p>
                  </div>
                  <div className="flex items-center space-x-1 ml-2">
                    {spec.isPublic ? (
                      <Globe className="w-4 h-4 text-green-600" title="Public" />
                    ) : (
                      <Lock className="w-4 h-4 text-gray-400" title="Private" />
                    )}
                    <button
                      onClick={() => setShowShareDialog(spec.id)}
                      className="p-1 hover:bg-gray-200 rounded"
                      title="Share"
                    >
                      <Share2 className="w-3 h-3 text-gray-600" />
                    </button>
                    <button
                      onClick={() => handleDelete(spec.id)}
                      className="p-1 hover:bg-red-100 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3 text-red-600" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                  <span>v{spec.version}</span>
                  <span>{formatSize(spec.size)}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span className="flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {formatDate(spec.updatedAt)}
                  </span>
                  <span className="flex items-center">
                    <Eye className="w-3 h-3 mr-1" />
                    {spec.accessCount}
                  </span>
                </div>

                {spec.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {spec.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                      >
                        {tag}
                      </span>
                    ))}
                    {spec.tags.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                        +{spec.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}

                <button
                  onClick={() => handleLoad(spec)}
                  className="w-full flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Load Specification
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <SaveSpecDialog
          currentSpec={currentSpec}
          onSave={handleSave}
          onClose={() => setShowSaveDialog(false)}
        />
      )}

      {/* Share Dialog */}
      {showShareDialog && (
        <ShareSpecDialog
          specId={showShareDialog}
          onShare={handleShare}
          onClose={() => setShowShareDialog(null)}
        />
      )}
    </div>
  );
};

// Save Specification Dialog
const SaveSpecDialog: React.FC<{
  currentSpec: OpenAPISpec;
  onSave: (metadata: any) => void;
  onClose: () => void;
}> = ({ currentSpec, onSave, onClose }) => {
  const [title, setTitle] = useState(currentSpec.info.title);
  const [description, setDescription] = useState(currentSpec.info.description || '');
  const [tags, setTags] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(false);
  const [comment, setComment] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ title, description, tags, isPublic, comment });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Save to Cloud</h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tags.join(', ')}
                onChange={(e) => setTags(e.target.value.split(',').map(t => t.trim()).filter(Boolean))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="api, rest, documentation"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Comment
              </label>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="What changed in this version?"
              />
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="isPublic" className="text-sm text-gray-700">
                Make this specification public
              </label>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Share Specification Dialog
const ShareSpecDialog: React.FC<{
  specId: string;
  onShare: (specId: string, options: any) => void;
  onClose: () => void;
}> = ({ specId, onShare, onClose }) => {
  const [expiresIn, setExpiresIn] = useState<number | undefined>(undefined);
  const [maxAccess, setMaxAccess] = useState<number | undefined>(undefined);
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState({
    read: true,
    comment: false,
    download: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onShare(specId, {
      expiresIn: expiresIn ? expiresIn * 24 * 60 * 60 : undefined, // Convert days to seconds
      maxAccess,
      password: password || undefined,
      permissions
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Share Specification</h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expires in (days)
              </label>
              <input
                type="number"
                value={expiresIn || ''}
                onChange={(e) => setExpiresIn(e.target.value ? parseInt(e.target.value) : undefined)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Never expires"
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Maximum access count
              </label>
              <input
                type="number"
                value={maxAccess || ''}
                onChange={(e) => setMaxAccess(e.target.value ? parseInt(e.target.value) : undefined)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Unlimited"
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password (optional)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Leave empty for no password"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permissions
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={permissions.read}
                    onChange={(e) => setPermissions({ ...permissions, read: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Read access</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={permissions.comment}
                    onChange={(e) => setPermissions({ ...permissions, comment: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Comment access</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={permissions.download}
                    onChange={(e) => setPermissions({ ...permissions, download: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Download access</span>
                </label>
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Link
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};