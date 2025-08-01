FROM node:20-alpine

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S frontend -u 1001

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build for production (only if NODE_ENV is production)
RUN if [ "$NODE_ENV" = "production" ]; then npm run build; fi

# Change ownership
RUN chown -R frontend:nodejs /app
USER frontend

# Expose ports (5173 for dev, 3000 for prod)
EXPOSE 5173 3000

# Start command depends on environment
CMD if [ "$NODE_ENV" = "production" ]; then \
      npx serve -s build -l 3000; \
    else \
      npm run dev -- --host 0.0.0.0; \
    fi