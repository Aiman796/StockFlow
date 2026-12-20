use("StockFlowDB");

// Products
db.products.createIndex(
    { SKU: 1 },
    { unique: true, name: "SKU_unique" }
);

// Users
db.users.createIndex(
    { email: 1 },
    { unique: true, name: "email_unique" }
);

// Categories
db.categories.createIndex(
    { categoryId: 1 },
    { unique: true, name: "categoryId_unique" }
);

// Warehouses
db.warehouses.createIndex(
    { warehouseId: 1 },
    { unique: true, name: "warehouseId_unique" }
);

// Inventory
db.inventory.createIndex(
    { productSKU: 1, warehouseId: 1 },
    { unique: true, name: "productSKU_warehouseId_unique" }
);

// Suppliers
db.suppliers.createIndex(
    { supplierId: 1 },
    { unique: true, name: "supplierId_unique" }
);

// Purchase Orders
db.purchase_orders.createIndex(
    { poNumber: 1 },
    { unique: true, name: "poNumber_unique" }
);

// Orders
db.orders.createIndex(
    { customerEmail: 1 },
    { name: "customerEmail_index" }
);

// Payments
db.payments.createIndex(
    { orderId: 1 },
    { name: "orderId_index" }
);

// Shipments
db.shipments.createIndex(
    { shipmentId: 1 },
    { unique: true, name: "shipmentId_unique" }
);

// Returns
db.returns.createIndex(
    { returnId: 1 },
    { unique: true, name: "returnId_unique" }
);

// Stock Movements
db.stock_movements.createIndex(
    { movementId: 1 },
    { unique: true, name: "movementId_unique" }
);

db.stock_movements.createIndex(
    { productSKU: 1, warehouseId: 1 },
    { name: "productSKU_warehouseId_index" }
);

print("StockFlow indexes created successfully!");