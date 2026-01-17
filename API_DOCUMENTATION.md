# API Documentation

Complete API reference for the Modern Breeder Farm Inventory System.

## Base URL

- **Development**: `http://localhost:5000/api`
- **Production**: `https://your-domain.com/api`

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

Tokens are obtained through the login endpoint and expire after 7 days (configurable).

## Response Format

All API responses follow this structure:

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "errors": [ ... ]  // Validation errors if applicable
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Authentication Endpoints

### Login
Authenticate user and receive JWT token.

**Endpoint**: `POST /api/auth/login`

**Authentication**: Not required

**Request Body**:
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "username": "admin",
    "email": "admin@breederfarm.com",
    "role": "admin",
    "full_name": "System Administrator"
  }
}
```

**Error Responses**:
- `401` - Invalid credentials
- `403` - Account is inactive

---

### Register User
Create a new user account (Admin only).

**Endpoint**: `POST /api/auth/register`

**Authentication**: Required (Admin role)

**Request Body**:
```json
{
  "username": "newuser",
  "email": "user@example.com",
  "password": "password123",
  "role": "staff",
  "full_name": "John Doe"
}
```

**Validation**:
- `username`: Minimum 3 characters
- `email`: Valid email format
- `password`: Minimum 6 characters
- `role`: One of: `admin`, `staff`, `manager`

**Response** (201):
```json
{
  "success": true,
  "message": "User created successfully",
  "user": {
    "id": "uuid",
    "username": "newuser",
    "email": "user@example.com",
    "role": "staff",
    "full_name": "John Doe",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Get Profile
Get current authenticated user's profile.

**Endpoint**: `GET /api/auth/profile`

**Authentication**: Required

**Response** (200):
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "username": "admin",
    "email": "admin@breederfarm.com",
    "role": "admin",
    "full_name": "System Administrator",
    "is_active": true,
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Change Password
Change current user's password.

**Endpoint**: `POST /api/auth/change-password`

**Authentication**: Required

**Request Body**:
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

**Validation**:
- `currentPassword`: Required
- `newPassword`: Minimum 6 characters

**Response** (200):
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

## Items Endpoints

### Get All Items
Retrieve list of all inventory items.

**Endpoint**: `GET /api/items`

**Authentication**: Required

**Query Parameters**:
- `page` (optional): Page number for pagination
- `limit` (optional): Items per page
- `category` (optional): Filter by category ID
- `status` (optional): Filter by status (`active`, `inactive`, `discontinued`)
- `search` (optional): Search in name and description

**Response** (200):
```json
{
  "success": true,
  "items": [
    {
      "id": "uuid",
      "item_code": "FEED-001",
      "name": "Premium Chicken Feed",
      "description": "High-quality feed for breeding chickens",
      "category_id": "uuid",
      "category_name": "Feed",
      "unit": "kg",
      "current_stock": 1500.50,
      "min_stock_level": 500.00,
      "max_stock_level": 2000.00,
      "unit_price": 25.50,
      "supplier": "Feed Co.",
      "location": "Warehouse A",
      "status": "active",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

---

### Get Single Item
Get details of a specific item.

**Endpoint**: `GET /api/items/:id`

**Authentication**: Required

**Path Parameters**:
- `id`: Item UUID

**Response** (200):
```json
{
  "success": true,
  "item": {
    "id": "uuid",
    "item_code": "FEED-001",
    "name": "Premium Chicken Feed",
    "description": "High-quality feed for breeding chickens",
    "category_id": "uuid",
    "category_name": "Feed",
    "unit": "kg",
    "current_stock": 1500.50,
    "min_stock_level": 500.00,
    "max_stock_level": 2000.00,
    "unit_price": 25.50,
    "supplier": "Feed Co.",
    "location": "Warehouse A",
    "status": "active",
    "created_by": "uuid",
    "created_at": "2024-01-01T00:00:00.000Z",
    "updated_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Create Item
Create a new inventory item.

**Endpoint**: `POST /api/items`

**Authentication**: Required (Staff, Manager, Admin)

**Request Body**:
```json
{
  "item_code": "FEED-002",
  "name": "Organic Chicken Feed",
  "description": "Organic feed option",
  "category_id": "uuid",
  "unit": "kg",
  "current_stock": 0,
  "min_stock_level": 500,
  "max_stock_level": 2000,
  "unit_price": 30.00,
  "supplier": "Organic Feed Co.",
  "location": "Warehouse B",
  "status": "active"
}
```

**Required Fields**:
- `item_code`: Unique item code
- `name`: Item name

**Optional Fields**:
- `description`: Item description
- `category_id`: Category UUID
- `unit`: Unit of measurement (default: "pcs")
- `current_stock`: Initial stock level
- `min_stock_level`: Minimum stock threshold
- `max_stock_level`: Maximum stock capacity
- `unit_price`: Price per unit
- `supplier`: Supplier name
- `location`: Storage location
- `status`: `active`, `inactive`, or `discontinued`

**Response** (201):
```json
{
  "success": true,
  "message": "Item created successfully",
  "item": { ... }
}
```

---

### Update Item
Update an existing item.

**Endpoint**: `PUT /api/items/:id`

**Authentication**: Required (Staff, Manager, Admin)

**Path Parameters**:
- `id`: Item UUID

**Request Body**: (All fields optional)
```json
{
  "name": "Updated Item Name",
  "description": "Updated description",
  "min_stock_level": 600,
  "unit_price": 32.00,
  "status": "active"
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Item updated successfully",
  "item": { ... }
}
```

---

### Delete Item
Delete an item (soft delete by setting status to inactive).

**Endpoint**: `DELETE /api/items/:id`

**Authentication**: Required (Manager, Admin only)

**Path Parameters**:
- `id`: Item UUID

**Response** (200):
```json
{
  "success": true,
  "message": "Item deleted successfully"
}
```

---

### Get Categories
Get list of all item categories.

**Endpoint**: `GET /api/items/categories/list`

**Authentication**: Required

**Response** (200):
```json
{
  "success": true,
  "categories": [
    {
      "id": "uuid",
      "name": "Feed",
      "description": "Animal feed and supplements",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

### Get Stock Alerts
Get all stock alerts (low stock, out of stock).

**Endpoint**: `GET /api/items/alerts/list`

**Authentication**: Required

**Query Parameters**:
- `is_read` (optional): Filter by read status (`true`/`false`)
- `alert_type` (optional): Filter by type (`low_stock`, `out_of_stock`, `overstock`)

**Response** (200):
```json
{
  "success": true,
  "alerts": [
    {
      "id": "uuid",
      "item_id": "uuid",
      "item_name": "Premium Chicken Feed",
      "alert_type": "low_stock",
      "message": "Item Premium Chicken Feed is below minimum stock level",
      "is_read": false,
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

### Mark Alert as Read
Mark a stock alert as read.

**Endpoint**: `PATCH /api/items/alerts/:id/read`

**Authentication**: Required

**Path Parameters**:
- `id`: Alert UUID

**Response** (200):
```json
{
  "success": true,
  "message": "Alert marked as read"
}
```

---

## Transactions Endpoints

### Get Dashboard Statistics
Get dashboard statistics and metrics.

**Endpoint**: `GET /api/transactions/stats/dashboard`

**Authentication**: Required

**Response** (200):
```json
{
  "success": true,
  "stats": {
    "total_items": 150,
    "low_stock_items": 5,
    "out_of_stock_items": 2,
    "pending_approvals": 10,
    "total_transactions_today": 25,
    "total_value": 125000.50
  }
}
```

---

### Get All Transactions
Retrieve list of all transactions.

**Endpoint**: `GET /api/transactions`

**Authentication**: Required

**Query Parameters**:
- `page` (optional): Page number
- `limit` (optional): Items per page
- `item_id` (optional): Filter by item
- `transaction_type` (optional): Filter by type (`in`, `out`, `adjustment`, `transfer`)
- `status` (optional): Filter by status (`pending`, `approved`, `rejected`)
- `date_from` (optional): Start date (ISO format)
- `date_to` (optional): End date (ISO format)

**Response** (200):
```json
{
  "success": true,
  "transactions": [
    {
      "id": "uuid",
      "item_id": "uuid",
      "item_name": "Premium Chicken Feed",
      "item_code": "FEED-001",
      "transaction_type": "in",
      "quantity": 500.00,
      "unit_price": 25.50,
      "total_amount": 12750.00,
      "reference_number": "PO-2024-001",
      "notes": "New stock received",
      "performed_by": "uuid",
      "performer_name": "John Doe",
      "status": "approved",
      "approved_by": "uuid",
      "approved_at": "2024-01-01T00:00:00.000Z",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 500,
  "page": 1,
  "limit": 20
}
```

---

### Get Single Transaction
Get details of a specific transaction.

**Endpoint**: `GET /api/transactions/:id`

**Authentication**: Required

**Path Parameters**:
- `id`: Transaction UUID

**Response** (200):
```json
{
  "success": true,
  "transaction": {
    "id": "uuid",
    "item_id": "uuid",
    "item_name": "Premium Chicken Feed",
    "transaction_type": "in",
    "quantity": 500.00,
    "unit_price": 25.50,
    "total_amount": 12750.00,
    "reference_number": "PO-2024-001",
    "notes": "New stock received",
    "performed_by": "uuid",
    "performer_name": "John Doe",
    "status": "approved",
    "approved_by": "uuid",
    "approved_at": "2024-01-01T00:00:00.000Z",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Create Transaction
Create a new stock transaction.

**Endpoint**: `POST /api/transactions`

**Authentication**: Required (Staff, Manager, Admin)

**Request Body**:
```json
{
  "item_id": "uuid",
  "transaction_type": "in",
  "quantity": 500.00,
  "unit_price": 25.50,
  "reference_number": "PO-2024-001",
  "notes": "New stock received from supplier"
}
```

**Required Fields**:
- `item_id`: Item UUID
- `transaction_type`: One of `in`, `out`, `adjustment`, `transfer`
- `quantity`: Positive number (minimum 0.01)

**Optional Fields**:
- `unit_price`: Price per unit
- `reference_number`: Reference number (PO, invoice, etc.)
- `notes`: Additional notes

**Note**: Transactions are created with `pending` status and require approval (except for admin users who may auto-approve).

**Response** (201):
```json
{
  "success": true,
  "message": "Transaction created successfully. Awaiting approval.",
  "transaction": { ... }
}
```

---

## Approvals Endpoints

### Get Approval Requests
Get all pending approval requests (Admin and Manager only).

**Endpoint**: `GET /api/approvals`

**Authentication**: Required (Manager, Admin)

**Query Parameters**:
- `status` (optional): Filter by status (`pending`, `approved`, `rejected`)
- `page` (optional): Page number
- `limit` (optional): Items per page

**Response** (200):
```json
{
  "success": true,
  "approvals": [
    {
      "id": "uuid",
      "transaction_id": "uuid",
      "transaction": {
        "item_name": "Premium Chicken Feed",
        "transaction_type": "out",
        "quantity": 100.00
      },
      "requested_by": "uuid",
      "requester_name": "John Doe",
      "request_type": "stock_out",
      "description": "Stock withdrawal request",
      "status": "pending",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 10,
  "page": 1,
  "limit": 20
}
```

---

### Get Single Approval Request
Get details of a specific approval request.

**Endpoint**: `GET /api/approvals/:id`

**Authentication**: Required (Manager, Admin)

**Path Parameters**:
- `id`: Approval request UUID

**Response** (200):
```json
{
  "success": true,
  "approval": {
    "id": "uuid",
    "transaction_id": "uuid",
    "transaction": { ... },
    "requested_by": "uuid",
    "requester_name": "John Doe",
    "request_type": "stock_out",
    "description": "Stock withdrawal request",
    "status": "pending",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Approve Transaction
Approve a pending transaction (Admin and Manager only).

**Endpoint**: `POST /api/approvals/:id/approve`

**Authentication**: Required (Manager, Admin)

**Path Parameters**:
- `id`: Approval request UUID

**Request Body** (optional):
```json
{
  "review_notes": "Approved - stock level is sufficient"
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Transaction approved successfully",
  "transaction": { ... }
}
```

**Note**: Approving a transaction automatically updates the item's stock level based on the transaction type.

---

### Reject Transaction
Reject a pending transaction (Admin and Manager only).

**Endpoint**: `POST /api/approvals/:id/reject`

**Authentication**: Required (Manager, Admin)

**Path Parameters**:
- `id`: Approval request UUID

**Request Body** (optional):
```json
{
  "review_notes": "Rejected - insufficient stock available"
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Transaction rejected",
  "transaction": { ... }
}
```

---

## Health Check

### API Health
Check if the API is running.

**Endpoint**: `GET /api/health`

**Authentication**: Not required

**Response** (200):
```json
{
  "status": "OK",
  "message": "Breeder Farm Inventory API is running"
}
```

---

## Error Handling

All endpoints return appropriate HTTP status codes and error messages. Common errors:

### 400 Bad Request
Validation errors:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "quantity",
      "message": "Valid quantity is required"
    }
  ]
}
```

### 401 Unauthorized
Missing or invalid token:
```json
{
  "success": false,
  "message": "Access token required"
}
```

### 403 Forbidden
Insufficient permissions:
```json
{
  "success": false,
  "message": "Insufficient permissions"
}
```

### 404 Not Found
Resource not found:
```json
{
  "success": false,
  "message": "Item not found"
}
```

### 500 Internal Server Error
Server error:
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Rate Limiting

Currently, no rate limiting is implemented. Consider implementing rate limiting in production environments.

## CORS

CORS is enabled for all origins in development. Configure CORS settings for production to restrict access to authorized domains only.

---

**Last Updated**: 2024  
**API Version**: 1.0.0
