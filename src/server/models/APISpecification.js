import mongoose from 'mongoose';

const changeRecordSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['create', 'update', 'delete'],
    required: true
  },
  path: {
    type: String,
    required: true
  },
  oldValue: mongoose.Schema.Types.Mixed,
  newValue: mongoose.Schema.Types.Mixed,
  timestamp: {
    type: Date,
    default: Date.now
  },
  userId: {
    type: String,
    required: true
  }
});

const apiSpecificationSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  version: {
    type: String,
    required: true,
    default: '1.0.0'
  },
  spec: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
    maxlength: 50
  }],
  isPublic: {
    type: Boolean,
    default: false,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  },
  accessCount: {
    type: Number,
    default: 0
  },
  size: {
    type: Number,
    required: true
  },
  checksum: {
    type: String,
    required: true
  }
});

// Indexes for performance
apiSpecificationSchema.index({ userId: 1, createdAt: -1 });
apiSpecificationSchema.index({ isPublic: 1, createdAt: -1 });
apiSpecificationSchema.index({ tags: 1 });
apiSpecificationSchema.index({ title: 'text', description: 'text' });

// Update the updatedAt field before saving
apiSpecificationSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew) {
    this.updatedAt = new Date();
  }
  next();
});

const specificationVersionSchema = new mongoose.Schema({
  specId: {
    type: String,
    required: true,
    index: true
  },
  version: {
    type: Number,
    required: true
  },
  spec: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  changes: [changeRecordSchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: String,
    required: true
  },
  comment: {
    type: String,
    trim: true,
    maxlength: 500
  },
  size: {
    type: Number,
    required: true
  },
  checksum: {
    type: String,
    required: true
  }
});

// Compound index for version queries
specificationVersionSchema.index({ specId: 1, version: -1 });

const auditLogSchema = new mongoose.Schema({
  specId: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  action: {
    type: String,
    enum: ['create', 'read', 'update', 'delete', 'share', 'export', 'import'],
    required: true
  },
  details: {
    userAgent: String,
    ipAddress: String,
    changes: [changeRecordSchema],
    metadata: mongoose.Schema.Types.Mixed
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  sessionId: String
});

// TTL index to automatically delete old audit logs (keep for 1 year)
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 31536000 });

const userQuotaSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  maxSpecs: {
    type: Number,
    default: 10
  },
  maxSpecSize: {
    type: Number,
    default: 1024 * 1024 // 1MB
  },
  maxVersionsPerSpec: {
    type: Number,
    default: 10
  },
  currentSpecs: {
    type: Number,
    default: 0
  },
  currentStorage: {
    type: Number,
    default: 0
  },
  lastReset: {
    type: Date,
    default: Date.now
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free'
  }
});

const shareLinkSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  specId: {
    type: String,
    required: true,
    index: true
  },
  createdBy: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    index: true
  },
  accessCount: {
    type: Number,
    default: 0
  },
  maxAccess: Number,
  password: String,
  permissions: {
    read: {
      type: Boolean,
      default: true
    },
    comment: {
      type: Boolean,
      default: false
    },
    download: {
      type: Boolean,
      default: true
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastAccessedAt: Date
});

// TTL index for expired share links
shareLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const APISpecification = mongoose.model('APISpecification', apiSpecificationSchema);
export const SpecificationVersion = mongoose.model('SpecificationVersion', specificationVersionSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const UserQuota = mongoose.model('UserQuota', userQuotaSchema);
export const ShareLink = mongoose.model('ShareLink', shareLinkSchema);