
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL STOCK MOVEMENTS
router.get("/", async (req, res) => {
    try {
        const movements = await db.collection("stock_movements")
            .find({})
            .toArray();

        res.status(200).json(movements);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET MOVEMENT BY ID
router.get("/:movementId", async (req, res) => {
    try {
        const movement = await db.collection("stock_movements")
            .findOne({ movementId: req.params.movementId });

        if (!movement) {
            return res.status(404).json({
                message: "Stock movement not found"
            });
        }

        res.status(200).json(movement);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE STOCK MOVEMENT
router.post("/", async (req, res) => {
    try {
        const {
            movementId,
            productSKU,
            warehouseId,
            movementType,
            quantity,
            reason
        } = req.body;

        const allowedTypes = [
            "purchase", "sale", "return", "adjustment"
        ];

        if (
            typeof movementId !== "string" || !movementId.trim() ||
            typeof productSKU !== "string" || !productSKU.trim() ||
            typeof warehouseId !== "string" || !warehouseId.trim() ||
            !allowedTypes.includes(movementType) ||
            !Number.isInteger(quantity) ||
            quantity === 0 ||
            typeof reason !== "string" || !reason.trim()
        ) {
            return res.status(400).json({
                message: "Please provide valid stock movement details"
            });
        }

        const existing = await db.collection("stock_movements")
            .findOne({ movementId });

        if (existing) {
            return res.status(409).json({
                message: "Movement ID already exists"
            });
        }

        const product = await db.collection("products")
            .findOne({ SKU: productSKU });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const warehouse = await db.collection("warehouses")
            .findOne({ warehouseId });

        if (!warehouse) {
            return res.status(404).json({
                message: "Warehouse not found"
            });
        }

        const result = await db.collection("stock_movements").insertOne({
            movementId,
            productSKU,
            warehouseId,
            movementType,
            quantity,
            reason,
            movementDate: new Date()
        });

        res.status(201).json({
            message: "Stock movement created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE STOCK MOVEMENT
router.put("/:movementId", async (req, res) => {
    try {
        const { movementType, quantity, reason } = req.body;

        const updateData = {};

        if (movementType !== undefined) {
            if (![
                "purchase", "sale", "return", "adjustment"
            ].includes(movementType)) {
                return res.status(400).json({
                    message: "Invalid movement type"
                });
            }
            updateData.movementType = movementType;
        }

        if (quantity !== undefined) {
            if (!Number.isInteger(quantity) || quantity === 0) {
                return res.status(400).json({
                    message: "Quantity must be a non-zero integer"
                });
            }
            updateData.quantity = quantity;
        }

        if (reason !== undefined) {
            if (typeof reason !== "string" || !reason.trim()) {
                return res.status(400).json({
                    message: "Invalid reason"
                });
            }
            updateData.reason = reason;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Please provide data to update"
            });
        }

        const result = await db.collection("stock_movements").updateOne(
            { movementId: req.params.movementId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Stock movement not found"
            });
        }

        res.status(200).json({
            message: "Stock movement updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE STOCK MOVEMENT
router.delete("/:movementId", async (req, res) => {
    try {
        const result = await db.collection("stock_movements").deleteOne({
            movementId: req.params.movementId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Stock movement not found"
            });
        }

        res.status(200).json({
            message: "Stock movement deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
