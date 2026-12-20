use("StockFlowDB");

db.createCollection("users");
db.createCollection("products");
db.createCollection("categories");
db.createCollection("warehouses");
db.createCollection("inventory");
db.createCollection("suppliers");
db.createCollection("purchase_orders");
db.createCollection("orders");
db.createCollection("payments");
db.createCollection("shipments");
db.createCollection("returns");
db.createCollection("stock_movements");

print("StockFlowDB setup completed!");