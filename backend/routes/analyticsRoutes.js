
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET DASHBOARD ANALYTICS
router.get("/", async (req, res) => {
    try {
        const [
            totalProducts,
            totalOrders,
            totalSuppliers,
            totalWarehouses,
            completedPayments,
            lowStockProducts,
            recentOrders,
            monthlySales
        ] = await Promise.all([

            // TOTAL PRODUCTS
            db.collection("products").countDocuments(),

            // TOTAL ORDERS
            db.collection("orders").countDocuments(),

            // TOTAL SUPPLIERS
            db.collection("suppliers").countDocuments(),

            // TOTAL WAREHOUSES
            db.collection("warehouses").countDocuments(),

            // COMPLETED PAYMENTS
            db.collection("payments").find({
                paymentStatus: "completed"
            }).toArray(),

            // LOW STOCK PRODUCTS
            db.collection("inventory").aggregate([
                {
                    $match: {
                        $expr: {
                            $lte: [
                                {
                                    $subtract: [
                                        "$quantity",
                                        { $ifNull: ["$reserved", 0] }
                                    ]
                                },
                                "$reorderLevel"
                            ]
                        }
                    }
                }
            ]).toArray(),

            // RECENT ORDERS
            db.collection("orders")
                .find({})
                .sort({ orderDate: -1 })
                .limit(5)
                .toArray(),

            // MONTHLY SALES
            db.collection("orders").aggregate([
                {
                    $match: {
                        status: { $ne: "cancelled" },
                        orderDate: { $exists: true, $ne: null }
                    }
                },
                {
                    $addFields: {
                        parsedDate: {
                            $convert: {
                                input: "$orderDate",
                                to: "date",
                                onError: null,
                                onNull: null
                            }
                        },
                        numericAmount: {
                            $convert: {
                                input: "$totalAmount",
                                to: "double",
                                onError: 0,
                                onNull: 0
                            }
                        }
                    }
                },
                {
                    $match: {
                        parsedDate: { $ne: null }
                    }
                },
                {
                    $group: {
                        _id: {
                            year: { $year: "$parsedDate" },
                            month: { $month: "$parsedDate" }
                        },
                        sales: { $sum: "$numericAmount" },
                        orders: { $sum: 1 }
                    }
                },
                {
                    $sort: {
                        "_id.year": 1,
                        "_id.month": 1
                    }
                }
            ]).toArray()
        ]);

        // TOTAL REVENUE FROM COMPLETED PAYMENTS
        const totalRevenue = completedPayments.reduce(
            (sum, payment) =>
                sum + Number(payment.amount || 0),
            0
        );

        res.status(200).json({
            success: true,
            analytics: {
                totalProducts,
                totalOrders,
                totalSuppliers,
                totalWarehouses,
                totalRevenue,
                lowStockCount: lowStockProducts.length,
                recentOrders,
                monthlySales
            }
        });

    } catch (error) {
        console.error("Analytics Error:", error);

        res.status(500).json({
            success: false,
            message: "Analytics could not be loaded",
            error: error.message
        });
    }
});

module.exports = { router, setDB };
