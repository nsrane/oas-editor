#!/bin/bash
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting OpenAPI Visual Editor...${NC}"

# Function to wait for a service to be ready
wait_for_service() {
    local service_name=$1
    local host=$2
    local port=$3
    local max_attempts=30
    local attempt=1

    echo -e "${YELLOW}⏳ Waiting for $service_name to be ready...${NC}"
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s -f "$host:$port/health" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $service_name is ready!${NC}"
            return 0
        fi
        
        echo -e "${YELLOW}   Attempt $attempt/$max_attempts - $service_name not ready yet...${NC}"
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ $service_name failed to start within expected time${NC}"
    return 1
}

# Function to check if MongoDB is running
check_mongodb() {
    echo -e "${YELLOW}🔍 Checking MongoDB...${NC}"
    
    # Start MongoDB if not running
    if ! pgrep mongod > /dev/null; then
        echo -e "${YELLOW}📦 Starting MongoDB...${NC}"
        sudo -u mongodb mongod --dbpath /data/db --logpath /var/log/mongodb.log --fork --bind_ip_all
        sleep 5
    fi
    
    # Wait for MongoDB to be ready
    local attempt=1
    local max_attempts=30
    
    while [ $attempt -le $max_attempts ]; do
        if mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ MongoDB is ready!${NC}"
            return 0
        fi
        
        echo -e "${YELLOW}   Attempt $attempt/$max_attempts - MongoDB not ready yet...${NC}"
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ MongoDB failed to start${NC}"
    return 1
}

# Function to setup MongoDB indexes
setup_mongodb_indexes() {
    echo -e "${YELLOW}🔧 Setting up MongoDB indexes...${NC}"
    
    mongosh openapi-editor --eval "
        // Create indexes for performance
        db.apispecifications.createIndex({ userId: 1, createdAt: -1 });
        db.apispecifications.createIndex({ isPublic: 1, createdAt: -1 });
        db.apispecifications.createIndex({ tags: 1 });
        db.apispecifications.createIndex({ title: 'text', description: 'text' });
        
        // TTL index for audit logs (1 year)
        db.auditlogs.createIndex({ timestamp: 1 }, { expireAfterSeconds: 31536000 });
        
        // TTL index for expired share links
        db.sharelinks.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
        
        print('✅ MongoDB indexes created successfully');
    " || echo -e "${YELLOW}⚠️  MongoDB indexes setup skipped (may already exist)${NC}"
}

# Function to validate environment variables
validate_environment() {
    echo -e "${YELLOW}🔍 Validating environment variables...${NC}"
    
    # Check if .env file exists, if not copy from example
    if [ ! -f /app/.env ]; then
        echo -e "${YELLOW}📝 Creating .env file from example...${NC}"
        cp /app/.env.example /app/.env
    fi
    
    # Source environment variables
    if [ -f /app/.env ]; then
        export $(grep -v '^#' /app/.env | xargs)
    fi
    
    # Set default values if not provided
    export NODE_ENV=${NODE_ENV:-production}
    export AUTH_PORT=${AUTH_PORT:-3002}
    export STORAGE_PORT=${STORAGE_PORT:-3003}
    export MOCK_PORT=${MOCK_PORT:-3001}
    export MONGODB_URI=${MONGODB_URI:-mongodb://localhost:27017/openapi-editor}
    export JWT_SECRET=${JWT_SECRET:-change-this-in-production}
    
    # Warn about default JWT secret
    if [ "$JWT_SECRET" = "change-this-in-production" ]; then
        echo -e "${RED}⚠️  WARNING: Using default JWT_SECRET. Please change this in production!${NC}"
    fi
    
    # Check OAuth configuration
    if [ -z "$VITE_GOOGLE_CLIENT_ID" ] && [ -z "$VITE_GITHUB_CLIENT_ID" ]; then
        echo -e "${YELLOW}⚠️  No OAuth providers configured. Authentication will be limited.${NC}"
        echo -e "${YELLOW}   Set VITE_GOOGLE_CLIENT_ID and/or VITE_GITHUB_CLIENT_ID to enable OAuth.${NC}"
    fi
    
    echo -e "${GREEN}✅ Environment validation complete${NC}"
}

# Function to create log directories
setup_logging() {
    echo -e "${YELLOW}📝 Setting up logging...${NC}"
    
    # Create log directories
    mkdir -p /app/logs
    touch /app/logs/auth-server.log
    touch /app/logs/storage-server.log
    touch /app/logs/mock-server.log
    touch /app/logs/nginx.log
    
    echo -e "${GREEN}✅ Logging setup complete${NC}"
}

# Function to display service information
display_service_info() {
    echo -e "${BLUE}"
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                 OpenAPI Visual Editor                        ║"
    echo "║                     Service Information                      ║"
    echo "╠══════════════════════════════════════════════════════════════╣"
    echo "║ 🌐 Main Application:    http://localhost                    ║"
    echo "║ 🔐 Auth Server:         http://localhost:3002               ║"
    echo "║ 💾 Storage Server:      http://localhost:3003               ║"
    echo "║ 🧪 Mock Server:         http://localhost:3001               ║"
    echo "║ 📦 MongoDB:             mongodb://localhost:27017           ║"
    echo "╠══════════════════════════════════════════════════════════════╣"
    echo "║ 📊 Health Checks:                                           ║"
    echo "║   • Main App:           http://localhost/health             ║"
    echo "║   • Auth Server:        http://localhost:3002/health        ║"
    echo "║   • Storage Server:     http://localhost:3003/health        ║"
    echo "║   • Mock Server:        http://localhost:3001/health        ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

# Main execution
main() {
    echo -e "${BLUE}🔧 Initializing OpenAPI Visual Editor...${NC}"
    
    # Setup steps
    validate_environment
    setup_logging
    
    # Start MongoDB first
    check_mongodb
    setup_mongodb_indexes
    
    # Display service information
    display_service_info
    
    echo -e "${GREEN}🎉 Initialization complete! Starting all services...${NC}"
    echo -e "${BLUE}📝 Logs will be available in /app/logs/${NC}"
    echo -e "${BLUE}🔍 Monitor services with: docker exec <container> supervisorctl status${NC}"
    
    # Execute the main command (supervisord)
    exec "$@"
}

# Run main function
main "$@"