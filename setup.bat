@echo off
setlocal enabledelayedexpansion

echo ========================================
echo Modern Breeder Farm Inventory System
echo Installation Script for Windows
echo ========================================
echo.

:: Check for administrator privileges
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [WARNING] Some operations may require administrator privileges.
    echo.
)

:: Check for Node.js
echo [1/7] Checking for Node.js...
where node >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js from https://nodejs.org/
    echo Minimum version required: 16.x or higher
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo [OK] Node.js found: %NODE_VERSION%
echo.

:: Check for npm
echo [2/7] Checking for npm...
where npm >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] npm is not installed or not in PATH.
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo [OK] npm found: %NPM_VERSION%
echo.

:: Check for PostgreSQL
echo [3/7] Checking for PostgreSQL...
where psql >nul 2>&1
if %errorLevel% neq 0 (
    echo [WARNING] PostgreSQL psql command not found in PATH.
    echo Please ensure PostgreSQL is installed and psql is in your PATH.
    echo PostgreSQL download: https://www.postgresql.org/download/windows/
    echo.
    set PG_INSTALLED=0
) else (
    echo [OK] PostgreSQL found
    set PG_INSTALLED=1
)
echo.

:: Install backend dependencies
echo [4/7] Installing backend dependencies...
cd backend
if not exist "node_modules" (
    echo Installing npm packages for backend...
    call npm install
    if %errorLevel% neq 0 (
        echo [ERROR] Failed to install backend dependencies.
        cd ..
        pause
        exit /b 1
    )
    echo [OK] Backend dependencies installed.
) else (
    echo [OK] Backend dependencies already installed.
)
cd ..
echo.

:: Install frontend dependencies
echo [5/7] Installing frontend dependencies...
cd frontend
if not exist "node_modules" (
    echo Installing npm packages for frontend...
    call npm install
    if %errorLevel% neq 0 (
        echo [ERROR] Failed to install frontend dependencies.
        cd ..
        pause
        exit /b 1
    )
    echo [OK] Frontend dependencies installed.
) else (
    echo [OK] Frontend dependencies already installed.
)
cd ..
echo.

:: Database setup
echo [6/7] Database Setup
echo ========================================
if %PG_INSTALLED%==1 (
    echo.
    echo Please provide your PostgreSQL connection details:
    set /p DB_HOST="Database Host [localhost]: "
    if "!DB_HOST!"=="" set DB_HOST=localhost
    
    set /p DB_PORT="Database Port [5432]: "
    if "!DB_PORT!"=="" set DB_PORT=5432
    
    set /p DB_NAME="Database Name [breeder_farm_inventory]: "
    if "!DB_NAME!"=="" set DB_NAME=breeder_farm_inventory
    
    set /p DB_USER="Database User [postgres]: "
    if "!DB_USER!"=="" set DB_USER=postgres
    
    set /p DB_PASSWORD="Database Password: "
    
    echo.
    echo Creating database and running migrations...
    
    :: Create database if it doesn't exist
    set PGPASSWORD=!DB_PASSWORD!
    psql -h !DB_HOST! -p !DB_PORT! -U !DB_USER! -d postgres -c "CREATE DATABASE !DB_NAME!;" 2>nul
    if %errorLevel% neq 0 (
        echo [INFO] Database may already exist or connection failed. Continuing...
    )
    
    :: Run SQL script
    psql -h !DB_HOST! -p !DB_PORT! -U !DB_USER! -d !DB_NAME! -f "%~dp0database.sql"
    if %errorLevel% neq 0 (
        echo [ERROR] Failed to run database migrations.
        echo Please check your PostgreSQL connection and run database.sql manually.
    ) else (
        echo [OK] Database setup completed successfully.
    )
    
    :: Create .env file for backend
    echo.
    echo Creating environment configuration file...
    (
        echo # Backend Environment Configuration
        echo PORT=5000
        echo NODE_ENV=development
        echo.
        echo # Database Configuration
        echo DB_HOST=!DB_HOST!
        echo DB_PORT=!DB_PORT!
        echo DB_NAME=!DB_NAME!
        echo DB_USER=!DB_USER!
        echo DB_PASSWORD=!DB_PASSWORD!
        echo.
        echo # JWT Configuration
        echo JWT_SECRET=change-this-to-a-random-secret-key-in-production
        echo JWT_EXPIRE=7d
    ) > backend\.env
    
    echo [OK] Environment file created at backend\.env
    echo [IMPORTANT] Please change JWT_SECRET in production!
) else (
    echo [WARNING] PostgreSQL not found in PATH.
    echo Please install PostgreSQL and run database.sql manually.
    echo.
    echo Creating .env.example file...
    (
        echo # Backend Environment Configuration
        echo PORT=5000
        echo NODE_ENV=development
        echo.
        echo # Database Configuration
        echo DB_HOST=localhost
        echo DB_PORT=5432
        echo DB_NAME=breeder_farm_inventory
        echo DB_USER=postgres
        echo DB_PASSWORD=your_password_here
        echo.
        echo # JWT Configuration
        echo JWT_SECRET=change-this-to-a-random-secret-key-in-production
        echo JWT_EXPIRE=7d
    ) > backend\.env.example
    echo Please copy backend\.env.example to backend\.env and configure it.
)
echo.

:: Final instructions
echo [7/7] Installation Summary
echo ========================================
echo.
echo Installation completed!
echo.
echo Next steps:
echo 1. Review and update backend\.env with your configuration
echo 2. Start the backend server:
echo    cd backend
echo    npm start
echo    (or npm run dev for development mode)
echo.
echo 3. In a new terminal, start the frontend:
echo    cd frontend
echo    npm run dev
echo.
echo 4. Open your browser and navigate to:
echo    http://localhost:3000
echo.
echo Default login credentials:
echo    Username: admin
echo    Password: admin123
echo.
echo [IMPORTANT] Change the default admin password after first login!
echo.
pause
