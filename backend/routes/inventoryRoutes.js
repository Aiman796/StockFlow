
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL INVENTORY
router.get("/", async (req, res) => {
    try {
        const inventory = await db.collection("inventory")
            .find({})
            .toArray();

        res.status(200).json(inventory);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE INVENTORY RECORD
router.post("/", async (req, res) => {
    try {
        const {
            productSKU,
            warehouseId,
            quantity,
            reservedQuantity,
            reorderLevel
        } = req.body;

        if (
            typeof productSKU !== "string" || !productSKU.trim() ||
            typeof warehouseId !== "string" || !warehouseId.trim() ||
            !Number.isInteger(quantity) || quantity < 0 ||
            !Number.isInteger(reservedQuantity) || reservedQuantity < 0 ||
            !Number.isInteger(reorderLevel) || reorderLevel < 0 ||
            reservedQuantity > quantity
        ) {
            return res.status(400).json({
                message: "Please provide valid inventory details"
            });
        }

        const product = await db.collection("products").findOne({
            SKU: productSKU
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const warehouse = await db.collection("warehouses").findOne({
            warehouseId
        });

        if (!warehouse) {
            return res.status(404).json({
                message: "Warehouse not found"
            });
        }

        const existing = await db.collection("inventory").findOne({
            productSKU,
            warehouseId
        });

        if (existing) {
            return res.status(409).json({
                message: "Inventory record already exists"
            });
        }

        const result = await db.collection("inventory").insertOne({
            productSKU,
            warehouseId,
            quantity,
            reservedQuantity,
            reorderLevel,
            updatedAt: new Date()
        });

        res.status(201).json({
            message: "Inventory record created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE INVENTORY
router.put("/:id", async (req, res) => {
    try {
        const { ObjectId } = require("mongodb");

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid inventory ID"
            });
        }

        const {
            quantity,
            reservedQuantity,
            reorderLevel
        } = req.body;

        if (
            !Number.isInteger(quantity) || quantity < 0 ||
            !Number.isInteger(reservedQuantity) || reservedQuantity < 0 ||
            !Number.isInteger(reorderLevel) || reorderLevel < 0 ||
            reservedQuantity > quantity
        ) {
            return res.status(400).json({
                message: "Please provide valid inventory values"
            });
        }

        const result = await db.collection("inventory").updateOne(
            { _id: new ObjectId(req.params.id) },
            {
                $set: {
                    quantity,
                    reservedQuantity,
                    reorderLevel,
                    updatedAt: new Date()
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Inventory record not found"
            });
        }

        res.status(200).json({
            message: "Inventory updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE INVENTORY
router.delete("/:id", async (req, res) => {
    try {
        const { ObjectId } = require("mongodb");

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid inventory ID"
            });
        }

        const result = await db.collection("inventory").deleteOne({
            _id: new ObjectId(req.params.id)
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Inventory record not found"
            });
        }

        res.status(200).json({
            message: "Inventory deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
