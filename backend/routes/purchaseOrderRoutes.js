
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL PURCHASE ORDERS
router.get("/", async (req, res) => {
    try {
        const purchaseOrders = await db.collection("purchase_orders")
            .find({})
            .toArray();

        res.status(200).json(purchaseOrders);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// GET PURCHASE ORDER BY PO NUMBER
router.get("/:poNumber", async (req, res) => {
    try {
        const { poNumber } = req.params;

        const purchaseOrder = await db.collection("purchase_orders")
            .findOne({ poNumber });

        if (!purchaseOrder) {
            return res.status(404).json({
                message: "Purchase order not found"
            });
        }

        res.status(200).json(purchaseOrder);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// UPDATE PURCHASE ORDER
router.put("/:poNumber", async (req, res) => {
    try {
        const { poNumber } = req.params;
        const { supplierId, warehouseId, items, status } = req.body;

        const existing = await db.collection("purchase_orders")
            .findOne({ poNumber });

        if (!existing) {
            return res.status(404).json({
                message: "Purchase order not found"
            });
        }

        if (existing.status === "received") {
            return res.status(400).json({
                message: "Purchase order has already been received"
            });
        }

        const updateData = {};

        // VALIDATE SUPPLIER
        if (supplierId !== undefined) {
            const supplier = await db.collection("suppliers")
                .findOne({ supplierId });

            if (!supplier) {
                return res.status(404).json({
                    message: "Supplier not found"
                });
            }

            updateData.supplierId = supplierId;
        }

        // VALIDATE WAREHOUSE
        if (warehouseId !== undefined) {
            const warehouse = await db.collection("warehouses")
                .findOne({ warehouseId });

            if (!warehouse) {
                return res.status(404).json({
                    message: "Warehouse not found"
                });
            }

            updateData.warehouseId = warehouseId;
        }

        let orderItems = existing.items;

        // VALIDATE AND UPDATE ITEMS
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
                    typeof item.unitCost !== "number" ||
                    !Number.isFinite(item.unitCost) ||
                    item.unitCost <= 0
                ) {
                    return res.status(400).json({
                        message: "Invalid purchase order item details"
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
                    quantity: item.quantity,
                    unitCost: item.unitCost
                });
            }

            updateData.items = orderItems;

            updateData.totalAmount = orderItems.reduce(
                (total, item) =>
                    total + item.quantity * item.unitCost,
                0
            );
        }

        // VALIDATE STATUS
        if (status !== undefined) {
            const allowedStatuses = [
                "pending",
                "approved",
                "received",
                "cancelled"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid purchase order status"
                });
            }

            if (
                status === "received" &&
                existing.status !== "approved"
            ) {
                return res.status(400).json({
                    message: "Purchase order must be approved before receiving"
                });
            }

            if (existing.status === "cancelled") {
                return res.status(400).json({
                    message: "This purchase order cannot be updated"
                });
            }

            updateData.status = status;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided"
            });
        }

        // RECEIVE PURCHASE ORDER
        if (status === "received") {

            // Prevent duplicate receiving
            const receiveResult = await db.collection("purchase_orders")
                .updateOne(
                    {
                        poNumber,
                        status: "approved"
                    },
                    {
                        $set: {
                            ...updateData,
                            status: "received",
                            receivedAt: new Date()
                        }
                    }
                );

            if (receiveResult.modifiedCount === 0) {
                return res.status(409).json({
                    message: "Purchase order was already processed"
                });
            }

            try {
                // Calculate total quantity for each product
                const quantities = {};

                for (const item of orderItems) {
                    quantities[item.productSKU] =
                        (quantities[item.productSKU] || 0) +
                        item.quantity;
                }

                // Update inventory and create stock movements
                for (const [sku, quantity] of Object.entries(quantities)) {

                    const selectedWarehouse =
                        updateData.warehouseId || existing.warehouseId;

                    const existingInventory = await db.collection("inventory")
                        .findOne({
                            productSKU: sku,
                            warehouseId: selectedWarehouse
                        });

                    // UPDATE EXISTING INVENTORY
                    if (existingInventory) {
                        await db.collection("inventory").updateOne(
                            {
                                _id: existingInventory._id
                            },
                            {
                                $inc: {
                                    quantity: quantity
                                },
                                $set: {
                                    updatedAt: new Date()
                                }
                            }
                        );

                    } else {
                        // CREATE NEW INVENTORY RECORD
                        await db.collection("inventory").insertOne({
                            productSKU: sku,
                            warehouseId: selectedWarehouse,
                            quantity: quantity,
                            reservedQuantity: 0,
                            reorderLevel: 10,
                            updatedAt: new Date()
                        });
                    }

                    // CREATE STOCK MOVEMENT RECORD
                    await db.collection("stock_movements").insertOne({
                        movementId: `MOV-${poNumber}-${sku}`,
                        productSKU: sku,
                        warehouseId: selectedWarehouse,
                        movementType: "purchase",
                        quantity: quantity,
                        reason: "Stock received from supplier",
                        referenceId: poNumber,
                        createdAt: new Date()
                    });
                }

            } catch (stockError) {
                return res.status(500).json({
                    message: "Purchase order received but inventory or stock movement update failed. Manual reconciliation is required.",
                    error: stockError.message
                });
            }

            return res.status(200).json({
                message: "Purchase order received, inventory updated and stock movements recorded successfully"
            });
        }

        // NORMAL PURCHASE ORDER UPDATE
        await db.collection("purchase_orders").updateOne(
            { poNumber },
            { $set: updateData }
        );

        res.status(200).json({
            message: "Purchase order updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// CREATE PURCHASE ORDER
router.post("/", async (req, res) => {
    try {
        const { poNumber, supplierId, warehouseId, items } = req.body;

        if (
            typeof poNumber !== "string" || !poNumber.trim() ||
            typeof supplierId !== "string" || !supplierId.trim() ||
            typeof warehouseId !== "string" || !warehouseId.trim() ||
            !Array.isArray(items) || items.length === 0
        ) {
            return res.status(400).json({
                message: "Please provide valid purchase order details"
            });
        }

        for (const item of items) {
            if (
                typeof item.productSKU !== "string" ||
                !item.productSKU.trim() ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0 ||
                typeof item.unitCost !== "number" ||
                !Number.isFinite(item.unitCost) ||
                item.unitCost <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid purchase order item details"
                });
            }
        }

        const existing = await db.collection("purchase_orders")
            .findOne({ poNumber });

        if (existing) {
            return res.status(409).json({
                message: "Purchase order number already exists"
            });
        }

        const supplier = await db.collection("suppliers")
            .findOne({ supplierId });

        if (!supplier) {
            return res.status(404).json({
                message: "Supplier not found"
            });
        }

        const warehouse = await db.collection("warehouses")
            .findOne({ warehouseId });

        if (!warehouse) {
            return res.status(404).json({
                message: "Warehouse not found"
            });
        }

        for (const item of items) {
            const product = await db.collection("products")
                .findOne({ SKU: item.productSKU });

            if (!product) {
                return res.status(404).json({
                    message: `Product ${item.productSKU} not found`
                });
            }
        }

        const totalAmount = items.reduce(
            (total, item) =>
                total + item.quantity * item.unitCost,
            0
        );

        const result = await db.collection("purchase_orders").insertOne({
            poNumber,
            supplierId,
            warehouseId,
            items,
            totalAmount,
            status: "pending",
            orderDate: new Date()
        });

        res.status(201).json({
            message: "Purchase order created successfully",
            totalAmount,
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// DELETE PURCHASE ORDER
router.delete("/:poNumber", async (req, res) => {
    try {
        const { poNumber } = req.params;

        const result = await db.collection("purchase_orders")
            .deleteOne({ poNumber });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Purchase order not found"
            });
        }

        res.status(200).json({
            message: "Purchase order deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

module.exports = { router, setDB };
