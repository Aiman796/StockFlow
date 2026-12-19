
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL ORDERS
router.get("/", async (req, res) => {
    try {
        const orders = await db.collection("orders")
            .find({})
            .toArray();

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET ORDER BY ORDER ID
router.get("/:orderId", async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await db.collection("orders")
            .findOne({ orderId });

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(order);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// UPDATE ORDER

router.put("/:orderId", async (req, res) => {
    try {
        const { orderId } = req.params;
        const { customerEmail, items, status } = req.body;

        const existing = await db.collection("orders")
            .findOne({ orderId });

        if (!existing) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const updateData = {};

        if (customerEmail !== undefined) {
            const user = await db.collection("users")
                .findOne({ email: customerEmail });

            if (!user) {
                return res.status(404).json({
                    message: "Customer not found"
                });
            }

            updateData.customerEmail = customerEmail;
        }

        let orderItems = existing.items;

        if (items !== undefined) {
            if (!Array.isArray(items) || items.length === 0) {
                return res.status(400).json({
                    message: "Items must be a non-empty array"
                });
            }

            orderItems = [];

            for (const item of items) {
                if (
                    typeof item.productSKU !== "string" ||
                    !item.productSKU.trim() ||
                    !Number.isInteger(item.quantity) ||
                    item.quantity <= 0 ||
                    typeof item.unitPrice !== "number" ||
                    !Number.isFinite(item.unitPrice) ||
                    item.unitPrice <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid order item details"
                    });
                }

                const product = await db.collection("products")
                    .findOne({ SKU: item.productSKU });

                if (!product) {
                    return res.status(404).json({
                        message: `Product ${item.productSKU} not found`
                    });
                }

                orderItems.push({
                    productSKU: item.productSKU,
                    productName: product.name,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice
                });
            }

            updateData.items = orderItems;
            updateData.totalAmount = orderItems.reduce(
                (total, item) =>
                    total + item.quantity * item.unitPrice,
                0
            );
        }

        if (status !== undefined) {
            const allowedStatuses = [
                "pending",
                "confirmed",
                "shipped",
                "delivered",
                "cancelled"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid order status"
                });
            }

            updateData.status = status;
        }

        // STOCK DEDUCTION WHEN ORDER IS CONFIRMED
        if (
            status === "confirmed" &&
            existing.status === "pending"
        ) {
            const requiredStock = {};

            for (const item of orderItems) {
                requiredStock[item.productSKU] =
                    (requiredStock[item.productSKU] || 0) +
                    item.quantity;
            }

            const stockUpdates = [];

            for (const [sku, quantity] of Object.entries(requiredStock)) {
                const inventory = await db.collection("inventory")
                    .findOne({
                        productSKU: sku,
                        warehouseId: "WH-01"
                    });

                if (!inventory) {
                    return res.status(404).json({
                        message: `Inventory not found for ${sku} in WH-01`
                    });
                }

                const availableStock =
                    inventory.quantity - inventory.reservedQuantity;

                if (availableStock < quantity) {
                    return res.status(400).json({
                        message: `Insufficient stock for ${sku}`,
                        availableStock,
                        requiredQuantity: quantity
                    });
                }

                stockUpdates.push({
                    sku,
                    quantity
                });
            }

            // Deduct stock only after all items pass validation
            for (const stock of stockUpdates) {
                const result = await db.collection("inventory")
                    .updateOne(
                        {
                            productSKU: stock.sku,
                            warehouseId: "WH-01",
                            quantity: {
                                $gte: stock.quantity
                            },
                            $expr: {
                                $gte: [
                                    {
                                        $subtract: [
                                            "$quantity",
                                            "$reservedQuantity"
                                        ]
                                    },
                                    stock.quantity
                                ]
                            }
                        },
                        {
                            $inc: {
                                quantity: -stock.quantity
                            },
                            $set: {
                                updatedAt: new Date()
                            }
                        }
                    );

                if (result.modifiedCount === 0) {
                    return res.status(409).json({
                        message: `Stock changed or became insufficient for ${stock.sku}`
                    });
                }
            }
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided"
            });
        }

        await db.collection("orders").updateOne(
            { orderId },
            { $set: updateData }
        );

        res.status(200).json({
            message: "Order updated successfully",
            stockDeducted:
                status === "confirmed" &&
                existing.status === "pending"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

// CREATE ORDER
router.post("/", async (req, res) => {
    try {
        const { orderId, customerEmail, items } = req.body;

        if (
            typeof orderId !== "string" || !orderId.trim() ||
            typeof customerEmail !== "string" || !customerEmail.trim() ||
            !Array.isArray(items) || items.length === 0
        ) {
            return res.status(400).json({
                message: "Please provide valid order details"
            });
        }

        for (const item of items) {
            if (
                typeof item.productSKU !== "string" ||
                !item.productSKU.trim() ||
                !Number.isInteger(item.quantity) || item.quantity <= 0 ||
                typeof item.unitPrice !== "number" ||
                !Number.isFinite(item.unitPrice) || item.unitPrice <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid order item details"
                });
            }
        }

        const existing = await db.collection("orders")
            .findOne({ orderId });

        if (existing) {
            return res.status(409).json({
                message: "Order ID already exists"
            });
        }

        const user = await db.collection("users")
            .findOne({ email: customerEmail });

        if (!user) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        const orderItems = [];

        for (const item of items) {
            const product = await db.collection("products")
                .findOne({ SKU: item.productSKU });

            if (!product) {
                return res.status(404).json({
                    message: `Product ${item.productSKU} not found`
                });
            }

            orderItems.push({
                productSKU: item.productSKU,
                productName: product.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice
            });
        }

        const totalAmount = orderItems.reduce(
            (total, item) => total + item.quantity * item.unitPrice,
            0
        );

        const result = await db.collection("orders").insertOne({
            orderId,
            customerEmail,
            items: orderItems,
            totalAmount,
            status: "pending",
            orderDate: new Date()
        });

        res.status(201).json({
            message: "Order created successfully",
            totalAmount,
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE ORDER
router.delete("/:orderId", async (req, res) => {
    try {
        const { orderId } = req.params;

        const result = await db.collection("orders")
            .deleteOne({ orderId });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json({
            message: "Order deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
