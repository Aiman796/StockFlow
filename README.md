
# StockFlow

## Smart E-Commerce & Multi-Warehouse Inventory Management System

StockFlow is a database-driven inventory management system designed to manage products, customers, suppliers, warehouses, purchase orders, sales orders, payments, shipments, returns, and stock movements.

## Technologies Used

- MongoDB Community Server
- MongoDB Compass
- Node.js
- Express.js
- MongoDB Native Driver
- Thunder Client
- Git and GitHub

## Main Features

- User management
- Product and category management
- Multi-warehouse inventory management
- Supplier management
- Purchase order processing
- Customer order management
- Stock deduction when orders are confirmed
- Inventory updates when purchase orders are received
- Payment record management
- Shipment tracking
- Product returns management
- Stock movement tracking
- MongoDB aggregation reports
- Schema validation and indexing

## Database Collections

1. users
2. products
3. categories
4. warehouses
5. inventory
6. suppliers
7. purchase_orders
8. orders
9. payments
10. shipments
11. returns
12. stock_movements

## Installation and Setup

### 1. Clone Repository

```bash
git clone https://github.com/Aiman796/StockFlow.git
```

### 2. Open Backend Folder

```bash
cd StockFlow/backend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/StockFlowDB
```

### 5. Start MongoDB

Make sure MongoDB Server is running.

### 6. Start Backend

```bash
node server.js
```

Backend runs at:

`http://localhost:5000`

## API Routes

| Module          | Endpoint                 |
| :-------------- | :----------------------- |
| Users           | `/api/users`             |
| Products        | `/api/products`          |
| Categories      | `/api/categories`        |
| Warehouses      | `/api/warehouses`        |
| Inventory       | `/api/inventory`         |
| Suppliers       | `/api/suppliers`         |
| Purchase Orders | `/api/purchase-orders`   |
| Orders          | `/api/orders`            |
| Payments        | `/api/payments`          |
| Shipments       | `/api/shipments`         |
| Returns         | `/api/returns`           |
| Stock Movements | `/api/stock-movements`   |

## Project Purpose

The purpose of StockFlow is to improve inventory accuracy, reduce manual work, manage multiple warehouses, and maintain reliable records of stock transactions.

## Repository

[StockFlow on GitHub](https://github.com/Aiman796/StockFlow)
