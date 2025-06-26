import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import {
  APISpecification,
  SpecificationVersion,
  AuditLog,
  UserQuota,
  ShareLink
} from './models/APISpecification.js';

const app = express();
const PORT = process.env.STORAGE_PORT || 3003;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/openapi-editor';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(() => console.log('📦 Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Utility functions
const calculateChecksum = (data) => {
  return crypto.createHash('md5').update(JSON.stringify(data)).digest('hex');
};

const calculateSize = (data) => {
  return Buffer.byteLength(JSON.stringify(data), 'utf8');
};

const extractChanges = (oldSpec, newSpec, userId) => {
  const changes = [];
  
  // Simple change detection - in production, use a more sophisticated diff algorithm
  if (JSON.stringify(oldSpec) !== JSON.stringify(newSpec)) {
    changes.push({
      type: 'update',
      path: 'spec',
      oldValue: oldSpec,
      newValue: newSpec,
      timestamp: new Date(),
      userId
    });
  }
  
  return changes;
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Audit logging middleware
const auditLog = (action) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log the action after successful response
      if (res.statusCode < 400) {
        const log = new AuditLog({
          specId: req.params.specId || req.body.specId || 'unknown',
          userId: req.user?.id || 'anonymous',
          action,
          details: {
            userAgent: req.headers['user-agent'],
            ipAddress: req.ip || req.connection.remoteAddress,
            metadata: {
              method: req.method,
              url: req.url,
              statusCode: res.statusCode
            }
          },
          sessionId: req.headers['x-session-id']
        });
        
        log.save().catch(err => console.error('Audit log error:', err));
      }
      
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Check user quota
const checkQuota = async (req, res, next) => {
  try {
    const userId = req.user.id;
    let quota = await UserQuota.findOne({ userId });
    
    if (!quota) {
      quota = new UserQuota({ userId });
      await quota.save();
    }
    
    req.userQuota = quota;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Failed to check quota' });
  }
};

// Routes

// Get user specifications
app.get('/api/specs', authenticateToken, auditLog('read'), async (req, res) => {
  try {
    const {
      query,
      tags,
      isPublic,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
      limit = 20,
      offset = 0
    } = req.query;
    
    const userId = req.user.id;
    const filter = { userId };
    
    // Build search filter
    if (query) {
      filter.$text = { $search: query };
    }
    
    if (tags) {
      filter.tags = { $in: tags.split(',') };
    }
    
    if (isPublic !== undefined) {
      filter.isPublic = isPublic === 'true';
    }
    
    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    const specs = await APISpecification.find(filter)
      .sort(sort)
      .limit(parseInt(limit))
      .skip(parseInt(offset))
      .select('-spec'); // Exclude large spec field for list view
    
    const total = await APISpecification.countDocuments(filter);
    
    res.json({
      specs,
      total,
      hasMore: total > parseInt(offset) + parseInt(limit)
    });
  } catch (error) {
    console.error('Get specs error:', error);
    res.status(500).json({ error: 'Failed to fetch specifications' });
  }
});

// Get specific specification
app.get('/api/specs/:specId', authenticateToken, auditLog('read'), async (req, res) => {
  try {
    const { specId } = req.params;
    const userId = req.user.id;
    
    const spec = await APISpecification.findOne({
      $or: [
        { id: specId, userId },
        { id: specId, isPublic: true }
      ]
    });
    
    if (!spec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    // Update access tracking
    spec.lastAccessedAt = new Date();
    spec.accessCount += 1;
    await spec.save();
    
    res.json(spec);
  } catch (error) {
    console.error('Get spec error:', error);
    res.status(500).json({ error: 'Failed to fetch specification' });
  }
});

// Create new specification
app.post('/api/specs', authenticateToken, checkQuota, auditLog('create'), async (req, res) => {
  try {
    const { title, description, spec, tags = [], isPublic = false, comment } = req.body;
    const userId = req.user.id;
    const quota = req.userQuota;
    
    // Validate required fields
    if (!title || !spec) {
      return res.status(400).json({ error: 'Title and spec are required' });
    }
    
    // Check quota limits
    if (quota.currentSpecs >= quota.maxSpecs) {
      return res.status(429).json({ error: 'Specification limit reached' });
    }
    
    const specSize = calculateSize(spec);
    if (specSize > quota.maxSpecSize) {
      return res.status(413).json({ error: 'Specification too large' });
    }
    
    if (quota.currentStorage + specSize > quota.maxSpecs * quota.maxSpecSize) {
      return res.status(429).json({ error: 'Storage limit reached' });
    }
    
    // Create specification
    const specId = uuidv4();
    const checksum = calculateChecksum(spec);
    
    const apiSpec = new APISpecification({
      id: specId,
      userId,
      title,
      description,
      version: spec.info?.version || '1.0.0',
      spec,
      tags,
      isPublic,
      size: specSize,
      checksum
    });
    
    await apiSpec.save();
    
    // Create initial version
    const version = new SpecificationVersion({
      specId,
      version: 1,
      spec,
      changes: [{
        type: 'create',
        path: 'spec',
        newValue: spec,
        timestamp: new Date(),
        userId
      }],
      createdBy: userId,
      comment: comment || 'Initial version',
      size: specSize,
      checksum
    });
    
    await version.save();
    
    // Update quota
    quota.currentSpecs += 1;
    quota.currentStorage += specSize;
    await quota.save();
    
    res.status(201).json({
      id: specId,
      message: 'Specification created successfully'
    });
  } catch (error) {
    console.error('Create spec error:', error);
    res.status(500).json({ error: 'Failed to create specification' });
  }
});

// Update specification
app.put('/api/specs/:specId', authenticateToken, auditLog('update'), async (req, res) => {
  try {
    const { specId } = req.params;
    const { title, description, spec, tags, isPublic, comment } = req.body;
    const userId = req.user.id;
    
    const existingSpec = await APISpecification.findOne({ id: specId, userId });
    if (!existingSpec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    // Check quota for size increase
    if (spec) {
      const newSize = calculateSize(spec);
      const sizeDiff = newSize - existingSpec.size;
      
      if (sizeDiff > 0) {
        const quota = await UserQuota.findOne({ userId });
        if (quota && quota.currentStorage + sizeDiff > quota.maxSpecs * quota.maxSpecSize) {
          return res.status(429).json({ error: 'Storage limit would be exceeded' });
        }
      }
    }
    
    // Prepare updates
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (tags !== undefined) updates.tags = tags;
    if (isPublic !== undefined) updates.isPublic = isPublic;
    
    let changes = [];
    let newVersion = null;
    
    if (spec) {
      const newSize = calculateSize(spec);
      const newChecksum = calculateChecksum(spec);
      
      // Only create new version if spec actually changed
      if (newChecksum !== existingSpec.checksum) {
        changes = extractChanges(existingSpec.spec, spec, userId);
        
        // Get latest version number
        const latestVersion = await SpecificationVersion
          .findOne({ specId })
          .sort({ version: -1 });
        
        const versionNumber = (latestVersion?.version || 0) + 1;
        
        // Check version limit
        const quota = await UserQuota.findOne({ userId });
        const versionCount = await SpecificationVersion.countDocuments({ specId });
        
        if (quota && versionCount >= quota.maxVersionsPerSpec) {
          // Delete oldest version to make room
          const oldestVersion = await SpecificationVersion
            .findOne({ specId })
            .sort({ version: 1 });
          
          if (oldestVersion) {
            await SpecificationVersion.deleteOne({ _id: oldestVersion._id });
          }
        }
        
        // Create new version
        newVersion = new SpecificationVersion({
          specId,
          version: versionNumber,
          spec,
          changes,
          createdBy: userId,
          comment: comment || `Version ${versionNumber}`,
          size: newSize,
          checksum: newChecksum
        });
        
        await newVersion.save();
        
        updates.spec = spec;
        updates.size = newSize;
        updates.checksum = newChecksum;
        updates.version = spec.info?.version || existingSpec.version;
        
        // Update quota
        const quota = await UserQuota.findOne({ userId });
        if (quota) {
          quota.currentStorage += newSize - existingSpec.size;
          await quota.save();
        }
      }
    }
    
    // Update specification
    await APISpecification.updateOne({ id: specId }, updates);
    
    res.json({
      message: 'Specification updated successfully',
      version: newVersion?.version,
      changes: changes.length
    });
  } catch (error) {
    console.error('Update spec error:', error);
    res.status(500).json({ error: 'Failed to update specification' });
  }
});

// Delete specification
app.delete('/api/specs/:specId', authenticateToken, auditLog('delete'), async (req, res) => {
  try {
    const { specId } = req.params;
    const userId = req.user.id;
    
    const spec = await APISpecification.findOne({ id: specId, userId });
    if (!spec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    // Delete specification and all versions
    await APISpecification.deleteOne({ id: specId });
    await SpecificationVersion.deleteMany({ specId });
    await ShareLink.deleteMany({ specId });
    
    // Update quota
    const quota = await UserQuota.findOne({ userId });
    if (quota) {
      quota.currentSpecs -= 1;
      quota.currentStorage -= spec.size;
      await quota.save();
    }
    
    res.json({ message: 'Specification deleted successfully' });
  } catch (error) {
    console.error('Delete spec error:', error);
    res.status(500).json({ error: 'Failed to delete specification' });
  }
});

// Get specification versions
app.get('/api/specs/:specId/versions', authenticateToken, async (req, res) => {
  try {
    const { specId } = req.params;
    const userId = req.user.id;
    
    // Check if user has access to the spec
    const spec = await APISpecification.findOne({
      $or: [
        { id: specId, userId },
        { id: specId, isPublic: true }
      ]
    });
    
    if (!spec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    const versions = await SpecificationVersion
      .find({ specId })
      .sort({ version: -1 })
      .select('-spec'); // Exclude large spec field
    
    res.json(versions);
  } catch (error) {
    console.error('Get versions error:', error);
    res.status(500).json({ error: 'Failed to fetch versions' });
  }
});

// Get specific version
app.get('/api/specs/:specId/versions/:version', authenticateToken, async (req, res) => {
  try {
    const { specId, version } = req.params;
    const userId = req.user.id;
    
    // Check if user has access to the spec
    const spec = await APISpecification.findOne({
      $or: [
        { id: specId, userId },
        { id: specId, isPublic: true }
      ]
    });
    
    if (!spec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    const specVersion = await SpecificationVersion.findOne({
      specId,
      version: parseInt(version)
    });
    
    if (!specVersion) {
      return res.status(404).json({ error: 'Version not found' });
    }
    
    res.json(specVersion);
  } catch (error) {
    console.error('Get version error:', error);
    res.status(500).json({ error: 'Failed to fetch version' });
  }
});

// Create share link
app.post('/api/specs/:specId/share', authenticateToken, auditLog('share'), async (req, res) => {
  try {
    const { specId } = req.params;
    const { expiresIn, maxAccess, password, permissions } = req.body;
    const userId = req.user.id;
    
    const spec = await APISpecification.findOne({ id: specId, userId });
    if (!spec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    const shareId = uuidv4();
    let expiresAt;
    
    if (expiresIn) {
      expiresAt = new Date(Date.now() + expiresIn * 1000);
    }
    
    const shareLink = new ShareLink({
      id: shareId,
      specId,
      createdBy: userId,
      expiresAt,
      maxAccess,
      password: password ? crypto.createHash('sha256').update(password).digest('hex') : undefined,
      permissions: permissions || { read: true, comment: false, download: true }
    });
    
    await shareLink.save();
    
    res.json({
      shareId,
      url: `${req.protocol}://${req.get('host')}/shared/${shareId}`,
      expiresAt
    });
  } catch (error) {
    console.error('Create share link error:', error);
    res.status(500).json({ error: 'Failed to create share link' });
  }
});

// Get user quota
app.get('/api/quota', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    let quota = await UserQuota.findOne({ userId });
    
    if (!quota) {
      quota = new UserQuota({ userId });
      await quota.save();
    }
    
    res.json(quota);
  } catch (error) {
    console.error('Get quota error:', error);
    res.status(500).json({ error: 'Failed to fetch quota' });
  }
});

// Get audit logs
app.get('/api/specs/:specId/audit', authenticateToken, async (req, res) => {
  try {
    const { specId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    const userId = req.user.id;
    
    // Check if user has access to the spec
    const spec = await APISpecification.findOne({ id: specId, userId });
    if (!spec) {
      return res.status(404).json({ error: 'Specification not found' });
    }
    
    const logs = await AuditLog
      .find({ specId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(offset));
    
    const total = await AuditLog.countDocuments({ specId });
    
    res.json({
      logs,
      total,
      hasMore: total > parseInt(offset) + parseInt(limit)
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Get storage statistics
app.get('/api/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [
      totalSpecs,
      totalStorage,
      recentActivity,
      popularTags
    ] = await Promise.all([
      APISpecification.countDocuments({ userId }),
      APISpecification.aggregate([
        { $match: { userId } },
        { $group: { _id: null, total: { $sum: '$size' } } }
      ]),
      AuditLog.find({ userId }).sort({ timestamp: -1 }).limit(10),
      APISpecification.aggregate([
        { $match: { userId } },
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $project: { tag: '$_id', count: 1, _id: 0 } }
      ])
    ]);
    
    const avgSpecSize = totalSpecs > 0 ? (totalStorage[0]?.total || 0) / totalSpecs : 0;
    
    res.json({
      totalSpecs,
      totalStorage: totalStorage[0]?.total || 0,
      avgSpecSize,
      popularTags,
      recentActivity
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    version: '1.0.0'
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`💾 Storage Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 MongoDB URI: ${MONGODB_URI}`);
});

export default app;