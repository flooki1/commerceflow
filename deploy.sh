#!/usr/bin/env bash
# ==============================================================================
# CommerceFlow Automated Production Deployment Script
# Supports: Ubuntu 20.04+, Debian 11+
# ==============================================================================

set -e

echo "=========================================================="
echo "🚀 Starting CommerceFlow Production Deployment..."
echo "=========================================================="

# 1. Check for Docker and Docker Compose
if ! command -v docker &> /dev/null; then
    echo "⚠️ Docker is not installed. Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    systemctl enable --now docker
    rm get-docker.sh
    echo "✅ Docker installed successfully."
fi

# 2. Check for .env.production file
if [ ! -f .env.production ]; then
    echo "⚠️ .env.production not found. Copying from example..."
    cp .env.production.example .env.production
    echo "❗ IMPORTANT: Please edit .env.production and set your DOMAIN_NAME and SECRET_KEY!"
    echo "   Run: nano .env.production"
    exit 1
fi

# 3. Create required persistent directories
echo "📁 Setting up host directories..."
mkdir -p backend/data
mkdir -p backend/uploads
mkdir -p certbot/conf
mkdir -p certbot/www
mkdir -p nginx

# 4. Pull and build containers
echo "🔨 Building Docker images..."
docker compose -f docker-compose.prod.yml build

# 5. Launch containers in background
echo "🚢 Launching services..."
docker compose -f docker-compose.prod.yml up -d

echo "=========================================================="
echo "🎉 CommerceFlow is now running in PRODUCTION mode!"
echo "   - Web UI & Public Checkout: http://localhost (or your domain)"
echo "   - API Documentation: http://localhost/api/docs"
echo "   - Webhook URL: http://localhost/api/v1/integrations/instagram/webhook"
echo ""
echo "To view live logs: docker compose -f docker-compose.prod.yml logs -f"
echo "To stop: docker compose -f docker-compose.prod.yml down"
echo "=========================================================="
