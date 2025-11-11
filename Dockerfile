# ============================
# 1️⃣ Stage 1: Build the UI
# ============================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy only dependency files first
COPY package*.json ./
RUN npm ci 

# Copy all source code (including .env)
COPY . .

# Build static site (Parcel/Vite will embed .env vars)
RUN npm run build

# ============================
# 2️⃣ Stage 2: Serve with Nginx
# ============================
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy local nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 1234 for localhost access
EXPOSE 1234

CMD ["nginx", "-g", "daemon off;"]
