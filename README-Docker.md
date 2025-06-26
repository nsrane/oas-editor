# Docker Deployment Guide

This guide explains how to deploy the OpenAPI Visual Editor using Docker.

## Quick Start

### Using Docker Compose (Recommended)

1. **Clone the repository and navigate to the project directory**
   ```bash
   git clone <repository-url>
   cd openapi-visual-editor
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env
   ```

3. **Configure OAuth (Optional but recommended)**
   Edit `.env` file and add your OAuth credentials:
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_client_id
   VITE_GITHUB_CLIENT_ID=your_github_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GITHUB_CLIENT_SECRET=your_github_client_secret
   JWT_SECRET=your-super-secret-jwt-key
   ```

4. **Start the application**
   ```bash
   docker-compose up -d
   ```

5. **Access the application**
   - Main Application: http://localhost
   - Auth Server: http://localhost:3002
   - Storage Server: http://localhost:3003
   - Mock Server: http://localhost:3001

### Using Docker Build

1. **Build the image**
   ```bash
   docker build -t openapi-editor .
   ```

2. **Run the container**
   ```bash
   docker run -d \
     --name openapi-editor \
     -p 80:80 \
     -p 3001:3001 \
     -p 3002:3002 \
     -p 3003:3003 \
     -p 27017:27017 \
     -e JWT_SECRET=your-secret-key \
     -v openapi_data:/data/db \
     -v openapi_logs:/app/logs \
     openapi-editor
   ```

## Architecture

The Docker container includes:

- **Frontend**: React application served by Nginx
- **Authentication Server**: OAuth token exchange (Port 3002)
- **Storage Server**: MongoDB-based API storage (Port 3003)
- **Mock Server**: Dynamic mock API generation (Port 3001)
- **MongoDB**: Database for specifications and user data (Port 27017)
- **Nginx**: Reverse proxy and static file server (Port 80)

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Application environment | `production` |
| `JWT_SECRET` | Secret for JWT tokens | `change-this-in-production` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/openapi-editor` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | - |
| `VITE_GITHUB_CLIENT_ID` | GitHub OAuth Client ID | - |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret | - |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth Client Secret | - |
| `AUTH_PORT` | Authentication server port | `3002` |
| `STORAGE_PORT` | Storage server port | `3003` |
| `MOCK_PORT` | Mock server port | `3001` |

### OAuth Setup

#### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost/auth/callback/google`

#### GitHub OAuth
1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Create new OAuth App
3. Set Authorization callback URL: `http://localhost/auth/callback/github`

## Monitoring

### Health Checks

- **Main Application**: `curl http://localhost/health`
- **Auth Server**: `curl http://localhost:3002/health`
- **Storage Server**: `curl http://localhost:3003/health`
- **Mock Server**: `curl http://localhost:3001/health`

### Service Status

Check all services status:
```bash
docker exec <container-name> supervisorctl status
```

### Logs

View logs for specific services:
```bash
# All logs
docker logs <container-name>

# Specific service logs
docker exec <container-name> tail -f /app/logs/auth-server.log
docker exec <container-name> tail -f /app/logs/storage-server.log
docker exec <container-name> tail -f /app/logs/mock-server.log
```

## Data Persistence

### Volumes

- **MongoDB Data**: `/data/db` - Database files
- **Application Logs**: `/app/logs` - Service logs

### Backup

Backup MongoDB data:
```bash
docker exec <container-name> mongodump --out /tmp/backup
docker cp <container-name>:/tmp/backup ./backup
```

Restore MongoDB data:
```bash
docker cp ./backup <container-name>:/tmp/backup
docker exec <container-name> mongorestore /tmp/backup
```

## Security

### Production Considerations

1. **Change default JWT secret**
   ```env
   JWT_SECRET=your-very-secure-random-secret-key
   ```

2. **Use HTTPS in production**
   - Configure SSL certificates
   - Update OAuth redirect URIs to use HTTPS

3. **Secure MongoDB**
   - Enable authentication
   - Use strong passwords
   - Restrict network access

4. **Environment Variables**
   - Never commit secrets to version control
   - Use Docker secrets or external secret management

### Network Security

The container exposes multiple ports. In production:
- Only expose port 80/443 (main application)
- Use internal networks for service communication
- Implement proper firewall rules

## Troubleshooting

### Common Issues

1. **Services not starting**
   ```bash
   # Check service status
   docker exec <container-name> supervisorctl status
   
   # Restart specific service
   docker exec <container-name> supervisorctl restart auth-server
   ```

2. **MongoDB connection issues**
   ```bash
   # Check MongoDB status
   docker exec <container-name> supervisorctl status mongodb
   
   # Check MongoDB logs
   docker exec <container-name> tail -f /var/log/mongodb.log
   ```

3. **OAuth not working**
   - Verify client IDs and secrets
   - Check redirect URIs match exactly
   - Ensure OAuth providers are properly configured

4. **Permission issues**
   ```bash
   # Fix file permissions
   docker exec <container-name> chown -R nodejs:nodejs /app
   ```

### Debug Mode

Run container with debug output:
```bash
docker run -it --rm \
  -p 80:80 -p 3001:3001 -p 3002:3002 -p 3003:3003 \
  openapi-editor \
  /bin/bash
```

## Scaling

### Horizontal Scaling

For production deployments:

1. **Separate services into different containers**
2. **Use external MongoDB cluster**
3. **Implement load balancing**
4. **Use container orchestration (Kubernetes)**

### Performance Tuning

1. **Nginx optimization**
   - Adjust worker processes
   - Configure caching
   - Enable compression

2. **MongoDB optimization**
   - Add appropriate indexes
   - Configure memory settings
   - Use replica sets

3. **Node.js optimization**
   - Adjust memory limits
   - Configure clustering
   - Optimize garbage collection

## Updates

### Updating the Application

1. **Pull latest changes**
   ```bash
   git pull origin main
   ```

2. **Rebuild and restart**
   ```bash
   docker-compose down
   docker-compose build --no-cache
   docker-compose up -d
   ```

3. **Verify services**
   ```bash
   docker-compose ps
   curl http://localhost/health
   ```

## Support

For issues and questions:
- Check the logs first
- Review this documentation
- Check the main README.md for application-specific help
- Open an issue in the repository

## License

This project is licensed under the MIT License - see the LICENSE file for details.