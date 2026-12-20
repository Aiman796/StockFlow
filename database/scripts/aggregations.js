use("StockFlowDB");


// 1. Products grouped by category
print("Products by Category:");

db.products.aggregate([
    {
        $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "categoryId",
            as: "categoryDetails"
        }
    },
    {
        $unwind: {
            path: "$categoryDetails",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $group: {
            _id: "$categoryDetails.categoryName",
            totalProducts: { $sum: 1 }
        }
    }
]).forEach(printjson);


// 2. Total stock by warehouse
print("Stock by Warehouse:");
db.inventory.aggregate([
    {
        $group: {
            _id: "$warehouseId",
            totalQuantity: { $sum: "$quantity" }
        }
    }
]).forEach(printjson);

// 3. Low stock products
print("Low Stock Products:");
db.inventory.aggregate([
    {
        $match: {
            $expr: {
                $lte: ["$quantity", "$reorderLevel"]
            }
        }
    }
]).forEach(printjson);

// 4. Orders grouped by status
print("Orders by Status:");
db.orders.aggregate([
    {
        $group: {
            _id: "$status",
            totalOrders: { $sum: 1 }
        }
    }
]).forEach(printjson);

// 5. Total payment revenue
print("Payment Revenue:");
db.payments.aggregate([
    {
        $match: { paymentStatus: "completed" }
    },
    {
        $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" },
            totalTransactions: { $sum: 1 }
        }
    }
]).forEach(printjson);

// 6. Purchase order totals by supplier
print("Purchase Orders by Supplier:");
db.purchase_orders.aggregate([
    {
        $group: {
            _id: "$supplierId",
            totalPurchaseAmount: { $sum: "$totalAmount" },
            totalOrders: { $sum: 1 }
        }
    }
]).forEach(printjson);

// 7. Stock movements by type
print("Stock Movements by Type:");
db.stock_movements.aggregate([
    {
        $group: {
            _id: "$movementType",
            totalMovements: { $sum: 1 },
            totalQuantity: { $sum: "$quantity" }
        }
    }
]).forEach(printjson);