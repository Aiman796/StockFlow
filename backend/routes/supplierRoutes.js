const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL SUPPLIERS
router.get("/", async (req, res) => {
    try {
        const suppliers = await db.collection("suppliers")
            .find({})
            .toArray();

        res.status(200).json(suppliers);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET SUPPLIER BY ID
router.get("/:supplierId", async (req, res) => {
    try {
        const supplier = await db.collection("suppliers").findOne({
            supplierId: req.params.supplierId
        });

        if (!supplier) {
            return res.status(404).json({
                message: "Supplier not found"
            });
        }

        res.status(200).json(supplier);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE SUPPLIER
router.post("/", async (req, res) => {
    try {
        const { supplierId, name, email, phone, address } = req.body;

        if (
            typeof supplierId !== "string" || !supplierId.trim() ||
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof phone !== "string" || !phone.trim() ||
            !address ||
            typeof address.city !== "string" || !address.city.trim() ||
            typeof address.country !== "string" || !address.country.trim()
        ) {
            return res.status(400).json({
                message: "Please provide valid supplier details"
            });
        }

        const existing = await db.collection("suppliers").findOne({
            supplierId
        });

        if (existing) {
            return res.status(409).json({
                message: "Supplier ID already exists"
            });
        }

        const result = await db.collection("suppliers").insertOne({
            supplierId,
            name,
            email,
            phone,
            address,
            isActive: true,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Supplier created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE SUPPLIER
router.put("/:supplierId", async (req, res) => {
    try {
        const { name, email, phone, address } = req.body;
        const updateData = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    message: "Invalid supplier name"
                });
            }
            updateData.name = name;
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    message: "Invalid supplier email"
                });
            }
            updateData.email = email;
        }

        if (phone !== undefined) {
            if (typeof phone !== "string" || !phone.trim()) {
                return res.status(400).json({
                    message: "Invalid supplier phone"
                });
            }
            updateData.phone = phone;
        }

        if (address !== undefined) {
            if (
                !address ||
                typeof address.city !== "string" || !address.city.trim() ||
                typeof address.country !== "string" || !address.country.trim()
            ) {
                return res.status(400).json({
                    message: "Invalid supplier address"
                });
            }
            updateData.address = address;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        const result = await db.collection("suppliers").updateOne(
            { supplierId: req.params.supplierId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Supplier not found"
            });
        }

        res.status(200).json({
            message: "Supplier updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE SUPPLIER
router.delete("/:supplierId", async (req, res) => {
    try {
        const result = await db.collection("suppliers").deleteOne({
            supplierId: req.params.supplierId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Supplier not found"
            });
        }

        res.status(200).json({
            message: "Supplier deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };