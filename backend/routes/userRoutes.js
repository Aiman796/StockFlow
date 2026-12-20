
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

let db;

const setDB = (database) => {
    db = database;
};

// USER LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "JWT configuration missing"
            });
        }

        const user = await db.collection("users").findOne({
            email: email.trim().toLowerCase(),
            isActive: true
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                userId: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        const { passwordHash, ...safeUser } = user;

        res.status(200).json({
            message: "Login successful",
            token,
            user: safeUser
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            error: error.message
        });
    }
});

// GET ALL USERS - ADMIN ONLY
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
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

// GET USER BY ID - AUTHENTICATED
router.get("/:id", authMiddleware, async (req, res) => {
    try {
        const { ObjectId } = require("mongodb");

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const userId = new ObjectId(req.params.id);

        // Users can only access their own record.
        // Admins can access any user's record.
        if (
            req.user.role !== "admin" &&
            req.user.userId !== req.params.id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const user = await db.collection("users").findOne(
            { _id: userId },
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

// UPDATE USER - ADMIN ONLY
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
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
            updateData.name = name.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    message: "Invalid email"
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const existing = await db.collection("users").findOne({
                email: normalizedEmail,
                _id: { $ne: new ObjectId(req.params.id) }
            });

            if (existing) {
                return res.status(409).json({
                    message: "Email already exists"
                });
            }

            updateData.email = normalizedEmail;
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

// CREATE USER - CUSTOMER REGISTRATION ONLY
router.post("/", async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || password.length < 12
        ) {
            return res.status(400).json({
                message: "Please provide valid details. Password must be at least 12 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existing = await db.collection("users").findOne({
            email: normalizedEmail
        });

        if (existing) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await db.collection("users").insertOne({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            role: "customer",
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

// DELETE USER - ADMIN ONLY
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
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
