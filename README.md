# OpenAPI Visual Editor

A comprehensive visual editor for OpenAPI 3.0 specifications with OAuth authentication, AI generation, and real-time collaboration features.

## Features

### Core Features
- 🎨 **Visual API Design** - Design APIs with an intuitive visual interface
- 📝 **Real-time Code Sync** - Seamlessly switch between visual and code editing
- 🤖 **AI Generation** - Generate APIs using natural language with multiple LLM providers
- 📊 **Live Documentation** - Beautiful, interactive API documentation
- 🔄 **Import/Export** - Support for JSON and YAML formats
- 🧪 **Mock Server** - Built-in mock server for testing

### Authentication & Sync
- 🔐 **OAuth Login** - Sign in with Google or GitHub
- ☁️ **Cloud Sync** - Save and sync specifications across devices
- 👤 **User Profiles** - Personalized experience with user accounts
- 🔒 **Secure Storage** - Encrypted cloud storage for your APIs

### Advanced Features
- 🎯 **Schema Validation** - Real-time OpenAPI specification validation
- 🔧 **Parameter Management** - Advanced parameter and response handling
- 📱 **Responsive Design** - Works perfectly on all devices
- 🎨 **Multiple Themes** - Customizable documentation themes

## Quick Start

### 1. Clone and Install
```bash
git clone <repository-url>
cd openapi-visual-editor
npm install
```

### 2. Environment Setup
Copy the example environment file and configure OAuth:
```bash
cp .env.example .env
```

Edit `.env` with your OAuth credentials:
```env
# Google OAuth (get from Google Cloud Console)
VITE_GOOGLE_CLIENT_ID=your_google_client_id

# GitHub OAuth (get from GitHub Developer Settings)
VITE_GITHUB_CLIENT_ID=your_github_client_id
```

### 3. Start Development
```bash
# Start the main application
npm run dev

# Start the mock server (optional)
npm run mock-server

# Start the auth server (for OAuth)
npm run auth-server
```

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

## Architecture

### Frontend Components
- **AuthProvider** - Manages authentication state and OAuth flows
- **Header** - Navigation with user menu and login button
- **Sidebar** - API structure navigation and management
- **MainEditor** - Visual editing interface for API components
- **CodeEditor** - Monaco-based code editor with real-time sync
- **PreviewPanel** - Live documentation preview

### Authentication Flow
1. User clicks "Sign In" button
2. Redirected to OAuth provider (Google/GitHub)
3. User authorizes the application
4. Redirected back with authorization code
5. Code exchanged for access token
6. User profile fetched and stored
7. Authentication state persisted in localStorage

### Data Synchronization
- **Visual → Code**: Changes in visual editor update code editor
- **Code → Visual**: Code changes validate and update visual editor
- **Conflict Resolution**: Timestamp-based conflict resolution
- **Real-time Validation**: Continuous OpenAPI specification validation

## API Endpoints

### Authentication Server (`http://localhost:3002`)
- `POST /api/auth/token` - Exchange OAuth code for access token
- `GET /api/auth/user/:provider` - Get user profile information
- `GET /health` - Health check and configuration status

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
│   ├── auth/           # Authentication components
│   ├── editors/        # Visual editors for different OpenAPI components
│   └── ...            # Other UI components
├── hooks/             # React hooks for state management
├── types/             # TypeScript type definitions
├── utils/             # Utility functions and services
├── server/            # Authentication server
└── mock-server/       # Mock API server
```

### Key Technologies
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Monaco Editor** - Code editing
- **Vite** - Build tool
- **Express** - Backend servers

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

# Server Configuration (if using custom auth server)
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_SECRET=your_github_client_secret
```

### Build for Production
```bash
npm run build
```

## Security Considerations

- OAuth state parameter validation prevents CSRF attacks
- Secure token storage in localStorage with automatic cleanup
- Input sanitization for OpenAPI specifications
- CORS configuration for cross-origin requests
- Environment variable separation for sensitive data

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details