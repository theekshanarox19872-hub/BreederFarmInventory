# Modern Breeder Farm Inventory System

A comprehensive inventory management system designed specifically for breeder farms. This system provides real-time stock tracking, transaction management, approval workflows, and detailed reporting capabilities.

## 🌟 Features

### Core Functionality
- **User Management**: Role-based access control (Admin, Manager, Staff)
- **Inventory Management**: Complete item tracking with categories, stock levels, and locations
- **Transaction Processing**: Stock in/out, adjustments, and transfers
- **Approval Workflow**: Multi-level approval system for critical transactions
- **Stock Alerts**: Automated notifications for low stock and out-of-stock items
- **Audit Logging**: Complete audit trail of all system activities
- **Dashboard**: Real-time overview of inventory status and key metrics
- **Reports**: Comprehensive reporting and analytics

### Technical Features
- **Modern Stack**: React + Node.js + PostgreSQL
- **RESTful API**: Well-structured backend API
- **JWT Authentication**: Secure token-based authentication
- **Responsive Design**: Modern UI built with Tailwind CSS
- **Real-time Updates**: Live inventory tracking

## 📋 Prerequisites

Before installing, ensure you have the following installed on your system:

- **Node.js** (version 16.x or higher) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **PostgreSQL** (version 12 or higher) - [Download](https://www.postgresql.org/download/)

### PostgreSQL Installation Guides
- **Windows**: Download installer from [PostgreSQL Windows](https://www.postgresql.org/download/windows/)
- **Ubuntu/Debian**: `sudo apt-get install postgresql postgresql-contrib`
- **macOS**: `brew install postgresql`
- **Other platforms**: See [PostgreSQL Downloads](https://www.postgresql.org/download/)

## 🚀 Quick Start

### Automated Installation

#### Windows
1. Extract the installation package
2. Double-click `setup.bat`
3. Follow the on-screen prompts
4. The script will:
   - Check for prerequisites
   - Install dependencies
   - Set up the database
   - Configure environment variables

#### Linux/Mac
1. Extract the installation package
2. Open terminal in the package directory
3. Run: `chmod +x setup.sh && ./setup.sh`
4. Follow the on-screen prompts

### Manual Installation

If you prefer manual installation or the automated script fails:

1. **Install Dependencies**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

2. **Set Up Database**
   - Create a PostgreSQL database
   - Run the `database.sql` script:
     ```bash
     psql -U postgres -d your_database_name -f database.sql
     ```

3. **Configure Environment**
   - Copy `backend/.env.example` to `backend/.env`
   - Update the database credentials and JWT secret

4. **Start Services**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm start
   
   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

5. **Access Application**
   - Open browser: `http://localhost:3000`
   - Default login:
     - Username: `admin`
     - Password: `admin123`

## 📖 Detailed Documentation

- **[INSTALLATION.md](INSTALLATION.md)** - Comprehensive installation guide
- **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** - Complete API reference

## 🔧 Configuration

### Environment Variables

The backend requires a `.env` file in the `backend` directory. Key variables:

```env
PORT=5000                          # Backend server port
NODE_ENV=development               # Environment (development/production)
DB_HOST=localhost                  # PostgreSQL host
DB_PORT=5432                       # PostgreSQL port
DB_NAME=breeder_farm_inventory     # Database name
DB_USER=postgres                   # Database user
DB_PASSWORD=your_password          # Database password
JWT_SECRET=your-secret-key         # JWT signing secret (CHANGE IN PRODUCTION!)
JWT_EXPIRE=7d                      # Token expiration time
```

### Security Notes

⚠️ **IMPORTANT**: Before deploying to production:
1. Change the default admin password
2. Generate a strong JWT_SECRET (use: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
3. Set `NODE_ENV=production`
4. Use strong database passwords
5. Enable HTTPS in production
6. Review and restrict database user permissions

## 👥 User Roles

### Admin
- Full system access
- User management
- All inventory operations
- Approval management
- System configuration

### Manager
- Inventory management
- Transaction approval
- Reports and analytics
- Staff management (limited)

### Staff
- View inventory
- Create transactions (requires approval)
- View own transactions
- Basic reporting

## 📁 Project Structure

```
BreederFarmInventory_InstallationPackage/
├── backend/                 # Node.js backend API
│   ├── controllers/        # Request handlers
│   ├── middleware/        # Authentication & authorization
│   ├── routes/           # API route definitions
│   ├── server.js         # Main server file
│   └── package.json      # Backend dependencies
├── frontend/              # React frontend application
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API service layer
│   │   └── App.js        # Main app component
│   └── package.json      # Frontend dependencies
├── database.sql          # Database schema and setup
├── setup.bat            # Windows installation script
├── setup.sh             # Linux/Mac installation script
└── README.md            # This file
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (Admin only)
- `GET /api/auth/profile` - Get current user profile
- `POST /api/auth/change-password` - Change password

### Items
- `GET /api/items` - List all items
- `GET /api/items/:id` - Get item details
- `POST /api/items` - Create new item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Transactions
- `GET /api/transactions` - List transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Get transaction details
- `PUT /api/transactions/:id` - Update transaction

### Approvals
- `GET /api/approvals` - List pending approvals
- `POST /api/approvals/:id/approve` - Approve transaction
- `POST /api/approvals/:id/reject` - Reject transaction

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for complete API reference.

## 🛠️ Development

### Running in Development Mode

```bash
# Backend with auto-reload
cd backend
npm run dev

# Frontend with hot-reload
cd frontend
npm run dev
```

### Building for Production

```bash
# Build frontend
cd frontend
npm run build

# The built files will be in frontend/dist/
# Serve with a static file server or integrate with backend
```

## 🐛 Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running: `pg_isready` or check service status
- Check database credentials in `.env`
- Ensure database exists and user has proper permissions
- Check firewall settings if connecting to remote database

### Port Already in Use
- Backend default port: 5000
- Frontend default port: 3000
- Change ports in `.env` (backend) or `vite.config.js` (frontend)

### Module Not Found Errors
- Run `npm install` in both `backend` and `frontend` directories
- Delete `node_modules` and `package-lock.json`, then reinstall

### Permission Denied (Linux/Mac)
- Make setup script executable: `chmod +x setup.sh`
- Check file permissions on database.sql

## 📝 Default Credentials

**⚠️ SECURITY WARNING**: Change these immediately after first login!

- **Username**: `admin`
- **Password**: `admin123`

## 🔄 Updates and Maintenance

### Database Backups
Regularly backup your PostgreSQL database:
```bash
pg_dump -U postgres breeder_farm_inventory > backup.sql
```

### Updating Dependencies
```bash
# Backend
cd backend
npm update

# Frontend
cd frontend
npm update
```

## 📄 License

This software is provided as-is for use in breeder farm inventory management.

## 🤝 Support

For issues, questions, or contributions:
1. Check the documentation files
2. Review the troubleshooting section
3. Check database and server logs

## 🎯 System Requirements

### Minimum Requirements
- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 1GB free space
- **OS**: Windows 10+, Ubuntu 18.04+, macOS 10.14+

### Recommended Requirements
- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 5GB+ free space
- **Database**: PostgreSQL 12+ with dedicated resources

---

**Version**: 1.0.0  
**Last Updated**: 2024
