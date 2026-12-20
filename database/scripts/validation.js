use("StockFlowDB");

// Products validation
db.runCommand({
    collMod: "products",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["SKU", "name", "price"],
            properties: {
                SKU: { bsonType: "string" },
                name: { bsonType: "string" },
                price: {
                    bsonType: ["int", "double", "decimal"],
                    minimum: 0
                }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
});

// Inventory validation
db.runCommand({
    collMod: "inventory",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["productSKU", "warehouseId", "quantity", "reorderLevel"],
            properties: {
                productSKU: { bsonType: "string" },
                warehouseId: { bsonType: "string" },
                quantity: { bsonType: "int", minimum: 0 },
                reorderLevel: { bsonType: "int", minimum: 0 }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
});

print("Validation rules configured!");