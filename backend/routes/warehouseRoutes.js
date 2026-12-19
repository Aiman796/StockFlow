
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// CREATE WAREHOUSE
router.post("/", async (req, res) => {
    try {
        const { warehouseId, name, location, manager } = req.body;

        if (
            typeof warehouseId !== "string" || !warehouseId.trim() ||
            typeof name !== "string" || !name.trim() ||
            !location ||
            typeof location.city !== "string" || !location.city.trim() ||
            typeof location.country !== "string" || !location.country.trim() ||
            typeof manager !== "string" || !manager.trim()
        ) {
            return res.status(400).json({
                message: "Please provide valid warehouse details"
            });
        }

        const existing = await db.collection("warehouses").findOne({
            warehouseId
        });

        if (existing) {
            return res.status(409).json({
                message: "Warehouse ID already exists"
            });
        }

        const result = await db.collection("warehouses").insertOne({
            warehouseId,
            name,
            location,
            manager,
            isActive: true,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Warehouse created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET ALL WAREHOUSES
router.get("/", async (req, res) => {
    try {
        const warehouses = await db.collection("warehouses")
            .find({})
            .toArray();

        res.status(200).json(warehouses);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET WAREHOUSE BY ID
router.get("/:warehouseId", async (req, res) => {
    try {
        const warehouse = await db.collection("warehouses").findOne({
            warehouseId: req.params.warehouseId
        });

        if (!warehouse) {
            return res.status(404).json({
                message: "Warehouse not found"
            });
        }

        res.status(200).json(warehouse);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE WAREHOUSE
router.put("/:warehouseId", async (req, res) => {
    try {
        const { name, location, manager } = req.body;
        const updateData = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    message: "Invalid warehouse name"
                });
            }
            updateData.name = name;
        }

        if (location !== undefined) {
            if (
                !location ||
                typeof location.city !== "string" || !location.city.trim() ||
                typeof location.country !== "string" || !location.country.trim()
            ) {
                return res.status(400).json({
                    message: "Invalid warehouse location"
                });
            }
            updateData.location = location;
        }

        if (manager !== undefined) {
            if (typeof manager !== "string" || !manager.trim()) {
                return res.status(400).json({
                    message: "Invalid manager name"
                });
            }
            updateData.manager = manager;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        const result = await db.collection("warehouses").updateOne(
            { warehouseId: req.params.warehouseId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Warehouse not found"
            });
        }

        res.status(200).json({
            message: "Warehouse updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE WAREHOUSE
router.delete("/:warehouseId", async (req, res) => {
    try {
        const result = await db.collection("warehouses").deleteOne({
            warehouseId: req.params.warehouseId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Warehouse not found"
            });
        }

        res.status(200).json({
            message: "Warehouse deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
