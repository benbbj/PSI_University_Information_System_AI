# Multi-stage Dockerfile for Vite + React (TypeScript)
# Builds the app with Node, then serves the static `dist` via nginx

# Builder stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files and install deps (use package-lock if present)
COPY package*.json ./
RUN npm ci --silent || npm install --silent

# Copy source and build
COPY . .
RUN npm run build

# Production stage (nginx)
FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
# Custom nginx config to support SPA routing and optional API proxy
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
