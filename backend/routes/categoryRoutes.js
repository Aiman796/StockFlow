
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// CREATE CATEGORY
router.post("/", async (req, res) => {
    try {
        const { categoryId, categoryName, description } = req.body;

        if (
            !categoryId || typeof categoryId !== "string" ||
            !categoryName || typeof categoryName !== "string"
        ) {
            return res.status(400).json({
                message: "Please provide valid category details"
            });
        }

        const existing = await db.collection("categories").findOne({
            categoryId
        });

        if (existing) {
            return res.status(409).json({
                message: "Category ID already exists"
            });
        }

        const result = await db.collection("categories").insertOne({
            categoryId,
            categoryName,
            description: description || "",
            isActive: true,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Category created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET ALL CATEGORIES
router.get("/", async (req, res) => {
    try {
        const categories = await db.collection("categories")
            .find({})
            .toArray();

        res.status(200).json(categories);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET CATEGORY BY ID
router.get("/:categoryId", async (req, res) => {
    try {
        const category = await db.collection("categories").findOne({
            categoryId: req.params.categoryId
        });

        if (!category) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        res.status(200).json(category);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE CATEGORY
router.put("/:categoryId", async (req, res) => {
    try {
        const { categoryName, description } = req.body;
        const updateData = {};

        if (categoryName !== undefined) {
            if (
                typeof categoryName !== "string" ||
                !categoryName.trim()
            ) {
                return res.status(400).json({
                    message: "Invalid category name"
                });
            }
            updateData.categoryName = categoryName;
        }

        if (description !== undefined) {
            updateData.description = description;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No fields provided for update"
            });
        }

        const result = await db.collection("categories").updateOne(
            { categoryId: req.params.categoryId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        res.status(200).json({
            message: "Category updated successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE CATEGORY
router.delete("/:categoryId", async (req, res) => {
    try {
        const result = await db.collection("categories").deleteOne({
            categoryId: req.params.categoryId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Category not found"
            });
        }

        res.status(200).json({
            message: "Category deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
