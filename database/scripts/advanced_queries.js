use("StockFlowDB");

// 1. Products with price greater than 2000
db.products.find({
    price: { $gt: 2000 }
});

// 2. Find products within a price range
db.products.find({
    price: { $gte: 1000, $lte: 5000 }
});

// 3. Search orders by multiple statuses
db.orders.find({
    status: { $in: ["confirmed", "pending"] }
});

// 4. Sort products by price
db.products.find().sort({
    price: -1
});

// 5. Find customers only
db.users.find({
    role: "customer"
});

// 6. Count total products
db.products.countDocuments();

// 7. Search products by name
db.products.find({
    name: { $regex: "Mouse", $options: "i" }
});

// 8. Find inventory with low stock
db.inventory.find({
    $expr: {
        $lte: ["$quantity", "$reorderLevel"]
    }
});

print("Advanced queries completed!");