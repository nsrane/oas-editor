# OpenAPI Visual Editor

A comprehensive visual editor for OpenAPI 3.0 specifications with OAuth authentication, AI generation, cloud storage, and real-time collaboration features.

## Features

### Core Features
- 🎨 **Visual API Design** - Design APIs with an intuitive visual interface
- 📝 **Real-time Code Sync** - Seamlessly switch between visual and code editing
- 🤖 **AI Generation** - Generate APIs using natural language with multiple LLM providers
- 📊 **Live Documentation** - Beautiful, interactive API documentation
- 🔄 **Import/Export** - Support for JSON and YAML formats
- 🧪 **Mock Server** - Built-in mock server for testing

### Authentication & Cloud Storage
- 🔐 **OAuth Login** - Sign in with Google or GitHub
- ☁️ **Cloud Storage** - Save and sync specifications with MongoDB
- 📚 **Version Control** - Full version history with audit trails
- 👥 **Sharing** - Create secure share links with permissions
- 📊 **Usage Analytics** - Track access patterns and usage statistics
- 🔒 **Secure Storage** - Encrypted cloud storage with user quotas

### Advanced Features
- 🎯 **Schema Validation** - Real-time OpenAPI specification validation
- 🔧 **Parameter Management** - Advanced parameter and response handling
- 📱 **Responsive Design** - Works perfectly on all devices
- 🎨 **Multiple Themes** - Customizable documentation themes
- 🔄 **Auto-save** - Automatic cloud synchronization
- 📈 **Audit Logs** - Complete activity tracking

## Quick Start

### 1. Clone and Install
```bash
git clone <repository-url>
cd openapi-visual-editor
npm install
```

### 2. Database Setup
Install and start MongoDB:
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or install MongoDB locally
# https://docs.mongodb.com/manual/installation/
```

### 3. Environment Setup
Copy the example environment file and configure:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
# OAuth Configuration
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_GITHUB_CLIENT_ID=your_github_client_id

# MongoDB
MONGODB_URI=mongodb://localhost:27017/openapi-editor

# JWT Secret (change in production!)
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Server Ports
AUTH_PORT=3002
STORAGE_PORT=3003
MOCK_PORT=3001
```

### 4. Start All Services
```bash
# Terminal 1: Main application
npm run dev

# Terminal 2: Authentication server
npm run auth-server

# Terminal 3: Storage server (MongoDB required)
npm run storage-server

# Terminal 4: Mock server (optional)
npm run mock-server
```

## Architecture

### Frontend Components
- **AuthProvider** - Manages authentication state and OAuth flows
- **CloudStoragePanel** - Cloud storage interface with search and management
- **Header** - Navigation with user menu and login button
- **Sidebar** - API structure navigation and management
- **MainEditor** - Visual editing interface for API components
- **CodeEditor** - Monaco-based code editor with real-time sync
- **PreviewPanel** - Live documentation preview

### Backend Services

#### Authentication Server (Port 3002)
- OAuth token exchange for Google and GitHub
- User profile management
- JWT token generation

#### Storage Server (Port 3003)
- MongoDB-based specification storage
- Version control and audit logging
- User quota management
- Share link generation
- Search and filtering

#### Mock Server (Port 3001)
- Dynamic mock API generation
- Realistic data generation from schemas
- Request/response simulation

### Database Schema

#### Collections
- **apispecifications** - Main specification documents
- **specificationversions** - Version history
- **auditlogs** - Activity tracking (TTL: 1 year)
- **userquotas** - User limits and usage
- **sharelinks** - Secure sharing with expiration

#### Key Features
- **Automatic Indexing** - Optimized queries for performance
- **TTL Indexes** - Automatic cleanup of old data
- **Audit Trail** - Complete activity logging
- **Quota Management** - Per-user limits and tracking
- **Version Control** - Full history with change tracking

## OAuth Setup

### Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client IDs"
5. Set authorized redirect URIs:
   - `http://localhost:5173/auth/callback/google` (development)
   - `https://yourdomain.com/auth/callback/google` (production)
6. Copy the Client ID to your `.env` file

### GitHub OAuth Setup
1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in the application details:
   - **Application name**: OpenAPI Visual Editor
   - **Homepage URL**: `http://localhost:5173` (development)
   - **Authorization callback URL**: `http://localhost:5173/auth/callback/github`
4. Copy the Client ID to your `.env` file

## Cloud Storage Features

### Specification Management
- **Save to Cloud** - Store specifications with metadata
- **Version Control** - Automatic versioning with comments
- **Search & Filter** - Find specifications by title, tags, or content
- **Public/Private** - Control specification visibility
- **Bulk Operations** - Manage multiple specifications

### Sharing & Collaboration
- **Share Links** - Generate secure, time-limited links
- **Access Control** - Fine-grained permissions (read, comment, download)
- **Password Protection** - Optional password-protected shares
- **Usage Tracking** - Monitor share link access

### Audit & Analytics
- **Activity Logs** - Complete audit trail of all actions
- **Usage Statistics** - Track access patterns and popular content
- **Storage Analytics** - Monitor quota usage and trends
- **Security Monitoring** - Track authentication and access events

### User Quotas
- **Free Tier**: 10 specifications, 1MB each, 10 versions per spec
- **Pro Tier**: 100 specifications, 10MB each, 50 versions per spec
- **Enterprise**: Unlimited with custom limits

## API Endpoints

### Authentication Server (`http://localhost:3002`)
- `POST /api/auth/token` - Exchange OAuth code for access token
- `GET /api/auth/user/:provider` - Get user profile information
- `GET /health` - Health check and configuration status

### Storage Server (`http://localhost:3003`)
- `GET /api/specs` - List user specifications
- `POST /api/specs` - Create new specification
- `GET /api/specs/:id` - Get specific specification
- `PUT /api/specs/:id` - Update specification
- `DELETE /api/specs/:id` - Delete specification
- `GET /api/specs/:id/versions` - Get version history
- `POST /api/specs/:id/share` - Create share link
- `GET /api/quota` - Get user quota information
- `GET /api/stats` - Get usage statistics
- `GET /health` - Health check and database status

### Mock Server (`http://localhost:3001`)
- `POST /api/mock/create` - Create mock API from OpenAPI spec
- `GET /api/mock/list` - List all mock APIs
- `DELETE /api/mock/:id` - Delete mock API
- `GET /health` - Mock server health check

## Development

### Project Structure
```
src/
├── components/
│   ├── auth/              # Authentication components
│   ├── CloudStorage/      # Cloud storage interface
│   ├── editors/           # Visual editors for OpenAPI components
│   └── ...               # Other UI components
├── hooks/                # React hooks for state management
├── server/               # Backend servers
│   ├── models/           # MongoDB models
│   ├── auth-server.js    # OAuth authentication
│   └── storage-server.js # Cloud storage API
├── types/                # TypeScript type definitions
├── utils/                # Utility functions and services
└── mock-server/          # Mock API server
```

### Key Technologies
- **Frontend**: React 18, TypeScript, Tailwind CSS, Monaco Editor
- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Authentication**: OAuth 2.0, JWT
- **Build Tool**: Vite
- **Testing**: Cypress

### Database Indexes
```javascript
// Performance optimizations
{ userId: 1, createdAt: -1 }     // User specifications
{ isPublic: 1, createdAt: -1 }   // Public specifications
{ tags: 1 }                      // Tag-based search
{ title: 'text', description: 'text' } // Full-text search
{ timestamp: 1 }                 // TTL for audit logs
```

### Testing
```bash
# Run Cypress tests
npm run cypress:open

# Run headless tests
npm run test:e2e
```

## Deployment

### Environment Variables for Production
```env
# OAuth Configuration
VITE_GOOGLE_CLIENT_ID=your_production_google_client_id
VITE_GITHUB_CLIENT_ID=your_production_github_client_id

# Database
MONGODB_URI=mongodb://your-production-mongodb-uri

# Security
JWT_SECRET=your-super-secure-production-jwt-secret

# Server Configuration
AUTH_PORT=3002
STORAGE_PORT=3003
MOCK_PORT=3001
```

### Build for Production
```bash
npm run build
```

### MongoDB Production Setup
```bash
# Create database and user
use openapi-editor
db.createUser({
  user: "api-editor",
  pwd: "secure-password",
  roles: ["readWrite"]
})

# Create indexes for performance
db.apispecifications.createIndex({ userId: 1, createdAt: -1 })
db.apispecifications.createIndex({ isPublic: 1, createdAt: -1 })
db.apispecifications.createIndex({ tags: 1 })
db.apispecifications.createIndex({ title: "text", description: "text" })
db.auditlogs.createIndex({ timestamp: 1 }, { expireAfterSeconds: 31536000 })
```

## Security Considerations

- **OAuth State Validation** - Prevents CSRF attacks
- **JWT Token Security** - Secure token storage and validation
- **Input Sanitization** - All user inputs are sanitized
- **Rate Limiting** - API endpoints have rate limits
- **Audit Logging** - Complete activity tracking
- **Data Encryption** - Sensitive data encrypted at rest
- **Access Control** - Fine-grained permissions system
- **Secure Sharing** - Time-limited, password-protected links

## Monitoring & Analytics

### Built-in Analytics
- **Usage Statistics** - Track API access patterns
- **Storage Metrics** - Monitor quota usage
- **Popular Content** - Identify trending specifications
- **User Activity** - Track engagement metrics

### Audit Trail
- **Complete Logging** - All actions are logged
- **Security Events** - Authentication and access tracking
- **Change History** - Full version control with diffs
- **Compliance Ready** - Audit logs for compliance requirements

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details