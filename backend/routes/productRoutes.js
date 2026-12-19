
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// CREATE PRODUCT
router.post("/", async (req, res) => {
    try {
        const { name, SKU, categoryId, price, description } = req.body;

        if (
            !name || !SKU || !categoryId ||
            typeof price !== "number" ||
            !Number.isFinite(price) || price <= 0
        ) {
            return res.status(400).json({
                message: "Please provide valid product details"
            });
        }

        const existingProduct = await db.collection("products").findOne({ SKU });

        if (existingProduct) {
            return res.status(409).json({
                message: "Product SKU already exists"
            });
        }

        const result = await db.collection("products").insertOne({
            name,
            SKU,
            categoryId,
            price,
            description: description || "",
            isActive: true,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Product created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET ALL PRODUCTS
router.get("/", async (req, res) => {
    try {
        const products = await db.collection("products").find({}).toArray();
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE PRODUCT
router.put("/:sku", async (req, res) => {
    try {
        const { name, categoryId, price, description } = req.body;

        if (
            (price !== undefined &&
                (typeof price !== "number" ||
                 !Number.isFinite(price) || price <= 0)) ||
            (name !== undefined &&
                (typeof name !== "string" || !name.trim())) ||
            (categoryId !== undefined &&
                (typeof categoryId !== "string" || !categoryId.trim()))
        ) {
            return res.status(400).json({
                message: "Invalid product details"
            });
        }

        const updateData = {};

        if (name !== undefined) updateData.name = name;
        if (categoryId !== undefined) updateData.categoryId = categoryId;
        if (price !== undefined) updateData.price = price;
        if (description !== undefined) updateData.description = description;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        const result = await db.collection("products").updateOne(
            { SKU: req.params.sku },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE PRODUCT
router.delete("/:sku", async (req, res) => {
    try {
        const result = await db.collection("products").deleteOne({
            SKU: req.params.sku
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET PRODUCT BY SKU
router.get("/:sku", async (req, res) => {
    try {
        const product = await db.collection("products").findOne({
            SKU: req.params.sku
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json(product);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
