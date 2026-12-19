const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL USERS
router.get("/", async (req, res) => {
    try {
        const users = await db.collection("users")
            .find({})
            .project({ passwordHash: 0 })
            .toArray();

        res.status(200).json(users);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET USER BY ID
router.get("/:id", async (req, res) => {
    try {
        const { ObjectId } = require("mongodb");

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await db.collection("users").findOne(
            { _id: new ObjectId(req.params.id) },
            { projection: { passwordHash: 0 } }
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE USER
router.put("/:id", async (req, res) => {
    try {
        const { ObjectId } = require("mongodb");
        const { name, email, role, phone, isActive } = req.body;

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const updateData = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    message: "Invalid name"
                });
            }
            updateData.name = name;
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    message: "Invalid email"
                });
            }

            const existing = await db.collection("users").findOne({
                email,
                _id: { $ne: new ObjectId(req.params.id) }
            });

            if (existing) {
                return res.status(409).json({
                    message: "Email already exists"
                });
            }

            updateData.email = email;
        }

        if (role !== undefined) {
            if (!["customer", "admin"].includes(role)) {
                return res.status(400).json({
                    message: "Invalid user role"
                });
            }
            updateData.role = role;
        }

        if (phone !== undefined) updateData.phone = phone;
        if (isActive !== undefined) updateData.isActive = isActive;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided"
            });
        }

        const result = await db.collection("users").updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "User updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE USER
router.post("/", async (req, res) => {
    try {
        const { name, email, passwordHash, role, phone } = req.body;

        if (
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof passwordHash !== "string" || !passwordHash.trim() ||
            !["customer", "admin"].includes(role)
        ) {
            return res.status(400).json({
                message: "Please provide valid user details"
            });
        }

        const existing = await db.collection("users")
            .findOne({ email });

        if (existing) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        const result = await db.collection("users").insertOne({
            name,
            email,
            passwordHash,
            role,
            phone: phone || "",
            isActive: true,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "User created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE USER
router.delete("/:id", async (req, res) => {
    try {
        const { ObjectId } = require("mongodb");

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const result = await db.collection("users").deleteOne({
            _id: new ObjectId(req.params.id)
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };