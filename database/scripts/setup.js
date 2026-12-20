
use("StockFlowDB");

const collections = [
    "users",
    "products",
    "categories",
    "warehouses",
    "inventory",
    "suppliers",
    "purchase_orders",
    "orders",
    "payments",
    "shipments",
    "returns",
    "stock_movements"
];

const existingCollections = db.getCollectionNames();

collections.forEach((name) => {
    if (!existingCollections.includes(name)) {
        db.createCollection(name);
        print("Created: " + name);
    } else {
        print("Already exists: " + name);
    }
});

print("StockFlowDB setup completed!");
