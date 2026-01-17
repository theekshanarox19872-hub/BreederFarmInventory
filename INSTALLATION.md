# Installation Guide

Complete step-by-step installation guide for the Modern Breeder Farm Inventory System.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Automated Installation](#automated-installation)
3. [Manual Installation](#manual-installation)
4. [Post-Installation Configuration](#post-installation-configuration)
5. [Verification](#verification)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

Before installing the system, ensure you have the following installed:

#### 1. Node.js and npm

**Minimum Version**: Node.js 16.x or higher

**Check Installation**:
```bash
node --version
npm --version
```

**Installation**:
- **Windows**: Download from [nodejs.org](https://nodejs.org/)
- **Ubuntu/Debian**: 
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt-get install -y nodejs
  ```
- **macOS**: 
  ```bash
  brew install node
  ```
  Or download from [nodejs.org](https://nodejs.org/)

#### 2. PostgreSQL Database

**Minimum Version**: PostgreSQL 12 or higher

**Check Installation**:
```bash
psql --version
```

**Installation**:

**Windows**:
1. Download installer from [PostgreSQL Windows Downloads](https://www.postgresql.org/download/windows/)
2. Run the installer
3. Remember the password you set for the `postgres` user
4. Add PostgreSQL `bin` directory to your PATH:
   - Default: `C:\Program Files\PostgreSQL\<version>\bin`

**Ubuntu/Debian**:
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**macOS**:
```bash
brew install postgresql
brew services start postgresql
```

**Initial Setup** (Linux/Mac):
```bash
sudo -u postgres psql
# In PostgreSQL prompt:
ALTER USER postgres PASSWORD 'your_password';
\q
```

### System Requirements

- **CPU**: 2+ cores (4+ recommended)
- **RAM**: 4GB minimum (8GB recommended)
- **Storage**: 1GB free space (5GB recommended)
- **OS**: 
  - Windows 10/11
  - Ubuntu 18.04+ / Debian 10+
  - macOS 10.14+

---

## Automated Installation

The easiest way to install the system is using the provided setup scripts.

### Windows Installation

1. **Extract the Installation Package**
   - Extract the ZIP file to your desired location
   - Example: `C:\BreederFarmInventory\`

2. **Run Setup Script**
   - Navigate to the extracted folder
   - Double-click `setup.bat`
   - Or open Command Prompt and run:
     ```cmd
     cd C:\BreederFarmInventory_InstallationPackage
     setup.bat
     ```

3. **Follow Prompts**
   - The script will check for prerequisites
   - Install dependencies automatically
   - Prompt for database credentials
   - Create configuration files

4. **Complete Installation**
   - Review the summary at the end
   - Note the default login credentials

### Linux/Mac Installation

1. **Extract the Installation Package**
   ```bash
   unzip BreederFarmInventory_InstallationPackage.zip
   cd BreederFarmInventory_InstallationPackage
   ```

2. **Make Script Executable**
   ```bash
   chmod +x setup.sh
   ```

3. **Run Setup Script**
   ```bash
   ./setup.sh
   ```

4. **Follow Prompts**
   - The script will check for prerequisites
   - Install dependencies automatically
   - Prompt for database credentials
   - Create configuration files

5. **Complete Installation**
   - Review the summary at the end
   - Note the default login credentials

---

## Manual Installation

If the automated script fails or you prefer manual control, follow these steps:

### Step 1: Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

**Expected Output**: `node_modules` folder created with dependencies installed.

### Step 2: Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

**Expected Output**: `node_modules` folder created with dependencies installed.

### Step 3: Set Up PostgreSQL Database

#### 3.1 Create Database

**Windows (Command Prompt)**:
```cmd
psql -U postgres
```

**Linux/Mac**:
```bash
sudo -u postgres psql
# Or if you have a postgres user password:
psql -U postgres -h localhost
```

**In PostgreSQL Prompt**:
```sql
CREATE DATABASE breeder_farm_inventory;
\q
```

#### 3.2 Run Database Schema

**Windows**:
```cmd
psql -U postgres -d breeder_farm_inventory -f database.sql
```

**Linux/Mac**:
```bash
psql -U postgres -d breeder_farm_inventory -f database.sql
```

**Or with password**:
```bash
PGPASSWORD=your_password psql -U postgres -d breeder_farm_inventory -f database.sql
```

**Expected Output**: Tables created, default admin user and categories inserted.

### Step 4: Configure Environment Variables

1. **Create `.env` file in `backend` directory**:
   ```bash
   cd backend
   # Windows
   copy .env.example .env
   # Linux/Mac
   cp .env.example .env
   ```

2. **Edit `.env` file** with your configuration:
   ```env
   PORT=5000
   NODE_ENV=development
   
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=breeder_farm_inventory
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   
   JWT_SECRET=your-random-secret-key-here
   JWT_EXPIRE=7d
   ```

3. **Generate JWT Secret** (recommended):
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Copy the output and use it as `JWT_SECRET`.

### Step 5: Verify Database Connection

Test the database connection:

```bash
cd backend
node -e "require('dotenv').config(); const {Pool} = require('pg'); const pool = new Pool({host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD}); pool.query('SELECT NOW()').then(r => {console.log('Database connected:', r.rows[0]); pool.end();}).catch(e => {console.error('Connection failed:', e.message); process.exit(1);});"
```

**Expected Output**: `Database connected: { now: '2024-01-01T00:00:00.000Z' }`

---

## Post-Installation Configuration

### 1. Start Backend Server

**Development Mode** (with auto-reload):
```bash
cd backend
npm run dev
```

**Production Mode**:
```bash
cd backend
npm start
```

**Expected Output**:
```
Server is running on port 5000
Environment: development
Connected to PostgreSQL database
```

### 2. Start Frontend Server

Open a **new terminal window**:

```bash
cd frontend
npm run dev
```

**Expected Output**:
```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

### 3. Access the Application

1. Open your web browser
2. Navigate to: `http://localhost:3000`
3. You should see the login page

### 4. First Login

**Default Credentials**:
- **Username**: `admin`
- **Password**: `admin123`

⚠️ **IMPORTANT**: Change the admin password immediately after first login!

---

## Verification

### Verify Installation

1. **Check Backend API**:
   ```bash
   curl http://localhost:5000/api/health
   ```
   Should return: `{"status":"OK","message":"Breeder Farm Inventory API is running"}`

2. **Check Database**:
   ```bash
   psql -U postgres -d breeder_farm_inventory -c "SELECT COUNT(*) FROM users;"
   ```
   Should return: `1` (the default admin user)

3. **Check Frontend**:
   - Open `http://localhost:3000`
   - Should see login page
   - Login with default credentials
   - Should see dashboard

### Test Functionality

1. **Login**: Use default admin credentials
2. **View Dashboard**: Should display inventory statistics
3. **Create Item**: Add a test inventory item
4. **Create Transaction**: Add stock in/out transaction
5. **View Reports**: Check reports page

---

## Troubleshooting

### Common Issues

#### Issue 1: "Node.js is not installed"

**Solution**:
- Install Node.js from [nodejs.org](https://nodejs.org/)
- Restart terminal/command prompt
- Verify: `node --version`

#### Issue 2: "PostgreSQL connection failed"

**Possible Causes**:
- PostgreSQL service not running
- Incorrect credentials in `.env`
- Database doesn't exist
- Firewall blocking connection

**Solutions**:
- **Check PostgreSQL service**:
  - Windows: Services → PostgreSQL
  - Linux: `sudo systemctl status postgresql`
  - Mac: `brew services list`
- **Verify credentials**: Check `backend/.env` file
- **Create database**: Run `CREATE DATABASE breeder_farm_inventory;`
- **Check connection**: Test with `psql -U postgres -h localhost`

#### Issue 3: "Port 5000 already in use"

**Solution**:
- Change port in `backend/.env`: `PORT=5001`
- Or stop the process using port 5000:
  - Windows: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`
  - Linux/Mac: `lsof -ti:5000 | xargs kill`

#### Issue 4: "Port 3000 already in use"

**Solution**:
- Change port in `frontend/vite.config.js`:
  ```js
  server: {
    port: 3001,
    // ...
  }
  ```
- Or stop the process using port 3000

#### Issue 5: "Module not found" errors

**Solution**:
```bash
# Delete node_modules and reinstall
cd backend
rm -rf node_modules package-lock.json
npm install

cd ../frontend
rm -rf node_modules package-lock.json
npm install
```

#### Issue 6: "JWT_SECRET not set"

**Solution**:
- Ensure `backend/.env` exists
- Add `JWT_SECRET=your-secret-key`
- Generate a secure secret:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

#### Issue 7: Database migration errors

**Solution**:
- Check PostgreSQL logs
- Verify database user has CREATE privileges
- Try running SQL script manually:
  ```bash
  psql -U postgres -d breeder_farm_inventory -f database.sql
  ```

#### Issue 8: "Permission denied" (Linux/Mac)

**Solution**:
```bash
# Make scripts executable
chmod +x setup.sh

# Check file permissions
ls -la database.sql

# Run with appropriate permissions
sudo -u postgres psql -d breeder_farm_inventory -f database.sql
```

### Getting Help

1. **Check Logs**:
   - Backend: Check terminal output
   - Database: Check PostgreSQL logs
   - Frontend: Check browser console (F12)

2. **Verify Configuration**:
   - Review `backend/.env` file
   - Check database connection settings
   - Verify all required environment variables are set

3. **Test Components Individually**:
   - Test database connection separately
   - Test backend API with curl/Postman
   - Test frontend in isolation

---

## Production Deployment

### Security Checklist

Before deploying to production:

- [ ] Change default admin password
- [ ] Generate strong JWT_SECRET
- [ ] Set `NODE_ENV=production`
- [ ] Use strong database passwords
- [ ] Enable HTTPS/SSL
- [ ] Configure firewall rules
- [ ] Set up database backups
- [ ] Configure CORS for specific domains
- [ ] Review and restrict database user permissions
- [ ] Set up monitoring and logging
- [ ] Configure rate limiting
- [ ] Review error messages (don't expose sensitive info)

### Production Build

**Frontend**:
```bash
cd frontend
npm run build
```

**Backend**:
- Use process manager (PM2, systemd, etc.)
- Set up reverse proxy (Nginx, Apache)
- Configure SSL certificates

### Database Backups

Set up automated backups:
```bash
# Daily backup script
pg_dump -U postgres breeder_farm_inventory > backup_$(date +%Y%m%d).sql
```

---

## Next Steps

After successful installation:

1. **Change Default Password**: Login and change admin password
2. **Create Users**: Add staff and manager accounts
3. **Configure Categories**: Set up inventory categories
4. **Add Items**: Start adding inventory items
5. **Train Users**: Provide training on system usage
6. **Set Up Backups**: Configure regular database backups

---

**Installation Guide Version**: 1.0.0  
**Last Updated**: 2024

For additional help, refer to:
- [README.md](README.md) - General documentation
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) - API reference
