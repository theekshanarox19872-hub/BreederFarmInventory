#!/bin/bash

# Modern Breeder Farm Inventory System - Installation Script for Linux/Mac
# This script automates the installation and setup process

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored output
print_success() {
    echo -e "${GREEN}[OK]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_header() {
    echo ""
    echo "========================================"
    echo "$1"
    echo "========================================"
    echo ""
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

print_header "Modern Breeder Farm Inventory System - Installation"

# Check for Node.js
echo "[1/7] Checking for Node.js..."
if ! command_exists node; then
    print_error "Node.js is not installed or not in PATH."
    echo "Please install Node.js from https://nodejs.org/"
    echo "Minimum version required: 16.x or higher"
    exit 1
fi

NODE_VERSION=$(node --version)
print_success "Node.js found: $NODE_VERSION"

# Check Node.js version (should be >= 16)
NODE_MAJOR_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_MAJOR_VERSION" -lt 16 ]; then
    print_warning "Node.js version should be 16.x or higher. Current: $NODE_VERSION"
fi

# Check for npm
echo ""
echo "[2/7] Checking for npm..."
if ! command_exists npm; then
    print_error "npm is not installed or not in PATH."
    exit 1
fi

NPM_VERSION=$(npm --version)
print_success "npm found: $NPM_VERSION"

# Check for PostgreSQL
echo ""
echo "[3/7] Checking for PostgreSQL..."
PG_INSTALLED=0
if command_exists psql; then
    print_success "PostgreSQL found"
    PG_INSTALLED=1
else
    print_warning "PostgreSQL psql command not found in PATH."
    echo "Please ensure PostgreSQL is installed and psql is in your PATH."
    echo "Installation guides:"
    echo "  Ubuntu/Debian: sudo apt-get install postgresql postgresql-contrib"
    echo "  macOS: brew install postgresql"
    echo "  Or download from: https://www.postgresql.org/download/"
fi

# Install backend dependencies
echo ""
echo "[4/7] Installing backend dependencies..."
cd "$(dirname "$0")/backend" || exit 1

if [ ! -d "node_modules" ]; then
    print_info "Installing npm packages for backend..."
    npm install
    if [ $? -ne 0 ]; then
        print_error "Failed to install backend dependencies."
        exit 1
    fi
    print_success "Backend dependencies installed."
else
    print_success "Backend dependencies already installed."
fi

cd ..

# Install frontend dependencies
echo ""
echo "[5/7] Installing frontend dependencies..."
cd "$(dirname "$0")/frontend" || exit 1

if [ ! -d "node_modules" ]; then
    print_info "Installing npm packages for frontend..."
    npm install
    if [ $? -ne 0 ]; then
        print_error "Failed to install frontend dependencies."
        exit 1
    fi
    print_success "Frontend dependencies installed."
else
    print_success "Frontend dependencies already installed."
fi

cd ..

# Database setup
echo ""
echo "[6/7] Database Setup"
echo "========================================"

if [ $PG_INSTALLED -eq 1 ]; then
    echo ""
    echo "Please provide your PostgreSQL connection details:"
    read -p "Database Host [localhost]: " DB_HOST
    DB_HOST=${DB_HOST:-localhost}
    
    read -p "Database Port [5432]: " DB_PORT
    DB_PORT=${DB_PORT:-5432}
    
    read -p "Database Name [breeder_farm_inventory]: " DB_NAME
    DB_NAME=${DB_NAME:-breeder_farm_inventory}
    
    read -p "Database User [postgres]: " DB_USER
    DB_USER=${DB_USER:-postgres}
    
    read -sp "Database Password: " DB_PASSWORD
    echo ""
    
    echo ""
    print_info "Creating database and running migrations..."
    
    # Set password for psql
    export PGPASSWORD="$DB_PASSWORD"
    
    # Create database if it doesn't exist
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME;" 2>/dev/null || true
    
    # Run SQL script
    if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$(dirname "$0")/database.sql"; then
        print_success "Database setup completed successfully."
    else
        print_error "Failed to run database migrations."
        echo "Please check your PostgreSQL connection and run database.sql manually."
    fi
    
    # Create .env file for backend
    echo ""
    print_info "Creating environment configuration file..."
    
    cat > "$(dirname "$0")/backend/.env" << EOF
# Backend Environment Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_NAME=$DB_NAME
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD

# JWT Configuration
JWT_SECRET=change-this-to-a-random-secret-key-in-production
JWT_EXPIRE=7d
EOF
    
    print_success "Environment file created at backend/.env"
    print_warning "Please change JWT_SECRET in production!"
    
    # Unset password
    unset PGPASSWORD
else
    print_warning "PostgreSQL not found in PATH."
    echo "Please install PostgreSQL and run database.sql manually."
    echo ""
    print_info "Creating .env.example file..."
    
    cat > "$(dirname "$0")/backend/.env.example" << EOF
# Backend Environment Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=breeder_farm_inventory
DB_USER=postgres
DB_PASSWORD=your_password_here

# JWT Configuration
JWT_SECRET=change-this-to-a-random-secret-key-in-production
JWT_EXPIRE=7d
EOF
    
    echo "Please copy backend/.env.example to backend/.env and configure it."
fi

# Final instructions
echo ""
echo "[7/7] Installation Summary"
echo "========================================"
echo ""
print_success "Installation completed!"
echo ""
echo "Next steps:"
echo "1. Review and update backend/.env with your configuration"
echo "2. Start the backend server:"
echo "   cd backend"
echo "   npm start"
echo "   (or npm run dev for development mode)"
echo ""
echo "3. In a new terminal, start the frontend:"
echo "   cd frontend"
echo "   npm run dev"
echo ""
echo "4. Open your browser and navigate to:"
echo "   http://localhost:3000"
echo ""
echo "Default login credentials:"
echo "   Username: admin"
echo "   Password: admin123"
echo ""
print_warning "Change the default admin password after first login!"
echo ""
