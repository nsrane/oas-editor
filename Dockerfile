# Multi-stage Dockerfile for OpenAPI Visual Editor
# This builds the complete application with all services

# Stage 1: Build the React frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY tailwind.config.js ./
COPY postcss.config.js ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY src/ ./src/
COPY index.html ./
COPY public/ ./public/

# Build the frontend
RUN npm run build

# Stage 2: Setup Node.js backend services
FROM node:18-alpine AS backend-builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for building)
RUN npm ci

# Copy backend source code
COPY src/server/ ./src/server/
COPY src/mock-server/ ./src/mock-server/
COPY src/types/ ./src/types/
COPY src/utils/ ./src/utils/

# Stage 3: Production image
FROM node:18-alpine AS production

# Install system dependencies
RUN apk add --no-cache \
    mongodb \
    mongodb-tools \
    supervisor \
    nginx \
    curl \
    bash

# Create app directory
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Copy package files and install production dependencies
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy built frontend from frontend-builder stage
COPY --from=frontend-builder /app/dist ./dist

# Copy backend source code from backend-builder stage
COPY --from=backend-builder /app/src ./src

# Copy configuration files
COPY .env.example ./.env
COPY nginx.conf /etc/nginx/nginx.conf
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Create necessary directories
RUN mkdir -p /var/log/supervisor \
    /var/log/nginx \
    /var/lib/nginx/tmp \
    /data/db \
    /app/logs

# Set permissions
RUN chown -R nodejs:nodejs /app \
    && chown -R nodejs:nodejs /data/db \
    && chown -R nginx:nginx /var/lib/nginx \
    && chown -R nginx:nginx /var/log/nginx

# Create startup script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Expose ports
EXPOSE 80 3001 3002 3003 27017

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost/health || exit 1

# Set environment variables
ENV NODE_ENV=production \
    AUTH_PORT=3002 \
    STORAGE_PORT=3003 \
    MOCK_PORT=3001 \
    MONGODB_URI=mongodb://localhost:27017/openapi-editor \
    JWT_SECRET=change-this-in-production

# Switch to non-root user for application processes
USER nodejs

# Start all services using supervisor
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]