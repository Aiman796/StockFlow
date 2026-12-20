
use("StockFlowDB");

const validations = [
    {
        collection: "products",
        required: ["name", "SKU", "price"],
        properties: {
            name: { bsonType: "string" },
            SKU: { bsonType: "string" },
            categoryId: { bsonType: "string" },
            description: { bsonType: "string" },
            price: {
                bsonType: ["int", "long", "double", "decimal"],
                minimum: 0.01
            },
            isActive: { bsonType: "bool" }
        }
    },
    {
        collection: "inventory",
        required: ["productSKU", "warehouseId", "quantity", "reservedQuantity", "reorderLevel"],
        properties: {
            productSKU: { bsonType: "string" },
            warehouseId: { bsonType: "string" },
            quantity: { bsonType: "int", minimum: 0 },
            reservedQuantity: { bsonType: "int", minimum: 0 },
            reorderLevel: { bsonType: "int", minimum: 0 }
        }
    },
    {
        collection: "users",
        required: ["name", "email", "passwordHash", "role"],
        properties: {
            name: { bsonType: "string" },
            email: { bsonType: "string" },
            passwordHash: { bsonType: "string" },
            role: { enum: ["customer", "admin"] },
            phone: { bsonType: "string" },
            isActive: { bsonType: "bool" }
        }
    },
    {
        collection: "categories",
        required: ["categoryId", "categoryName", "description", "isActive"],
        properties: {
            categoryId: { bsonType: "string" },
            categoryName: { bsonType: "string" },
            description: { bsonType: "string" },
            isActive: { bsonType: "bool" }
        }
    },
    {
        collection: "warehouses",
        required: ["warehouseId", "name", "location", "manager", "isActive"],
        properties: {
            warehouseId: { bsonType: "string" },
            name: { bsonType: "string" },
            location: {
                bsonType: "object",
                required: ["city", "country"],
                properties: {
                    city: { bsonType: "string" },
                    country: { bsonType: "string" }
                }
            },
            manager: { bsonType: "string" },
            isActive: { bsonType: "bool" }
        }
    },
    {
        collection: "suppliers",
        required: ["supplierId", "name", "email", "phone", "address", "isActive"],
        properties: {
            supplierId: { bsonType: "string" },
            name: { bsonType: "string" },
            email: { bsonType: "string" },
            phone: { bsonType: "string" },
            address: {
                bsonType: "object",
                required: ["city", "country"],
                properties: {
                    city: { bsonType: "string" },
                    country: { bsonType: "string" }
                }
            },
            isActive: { bsonType: "bool" }
        }
    },
    {
        collection: "purchase_orders",
        required: ["poNumber", "supplierId", "warehouseId", "items", "totalAmount", "status"],
        properties: {
            poNumber: { bsonType: "string" },
            supplierId: { bsonType: "string" },
            warehouseId: { bsonType: "string" },
            items: { bsonType: "array", minItems: 1 },
            totalAmount: {
                bsonType: ["int", "long", "double", "decimal"],
                minimum: 0.01
            },
            status: { enum: ["pending", "approved", "received", "cancelled"] }
        }
    },
    {
        collection: "orders",
        required: ["orderId", "customerEmail", "items", "totalAmount", "status"],
        properties: {
            orderId: { bsonType: "string" },
            customerEmail: { bsonType: "string" },
            items: { bsonType: "array", minItems: 1 },
            totalAmount: {
                bsonType: ["int", "long", "double", "decimal"],
                minimum: 0.01
            },
            status: {
                enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"]
            }
        }
    },
    {
        collection: "payments",
        required: ["paymentId", "orderId", "amount", "paymentMethod", "paymentStatus"],
        properties: {
            paymentId: { bsonType: "string" },
            orderId: { bsonType: "string" },
            amount: {
                bsonType: ["int", "long", "double", "decimal"],
                minimum: 0.01
            },
            paymentMethod: { enum: ["card", "cash", "bank_transfer"] },
            paymentStatus: { enum: ["pending", "completed", "failed", "refunded"] }
        }
    },
    {
        collection: "shipments",
        required: ["shipmentId", "orderId", "trackingNumber", "carrier", "status"],
        properties: {
            shipmentId: { bsonType: "string" },
            orderId: { bsonType: "string" },
            trackingNumber: { bsonType: "string" },
            carrier: { bsonType: "string" },
            status: {
                enum: ["processing", "shipped", "in_transit", "delivered", "cancelled"]
            }
        }
    },
    {
        collection: "returns",
        required: ["returnId", "orderId", "items", "returnStatus", "refundStatus"],
        properties: {
            returnId: { bsonType: "string" },
            orderId: { bsonType: "string" },
            items: { bsonType: "array", minItems: 1 },
            returnStatus: {
                enum: ["requested", "approved", "rejected", "completed"]
            },
            refundStatus: {
                enum: ["pending", "processing", "completed", "rejected"]
            }
        }
    },
    {
        collection: "stock_movements",
        required: ["movementId", "productSKU", "warehouseId", "movementType", "quantity", "reason"],
        properties: {
            movementId: { bsonType: "string", minLength: 1 },
            productSKU: { bsonType: "string", minLength: 1 },
            warehouseId: { bsonType: "string", minLength: 1 },
            movementType: {
                bsonType: "string",
                enum: ["purchase", "sale", "return", "adjustment"]
            },
            quantity: { bsonType: "int", minimum: 1 },
            reason: { bsonType: "string", minLength: 1 }
        }
    }
];

print("StockFlow validation definitions: " + validations.length);
validations.forEach(v => print(v.collection));
