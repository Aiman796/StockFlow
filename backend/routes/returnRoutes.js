
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { ObjectId } = require("mongodb");

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL RETURNS (ADMIN) / MY RETURNS (CUSTOMER)
router.get("/", authMiddleware, async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "customer") {
            if (!ObjectId.isValid(req.user.userId)) {
                return res.status(401).json({
                    message: "Invalid customer account"
                });
            }

            const user = await db.collection("users").findOne({
                _id: new ObjectId(req.user.userId),
                isActive: true
            });

            if (!user) {
                return res.status(404).json({
                    message: "Customer not found"
                });
            }

            const orders = await db.collection("orders")
                .find({ customerEmail: user.email })
                .project({ orderId: 1 })
                .toArray();

            const orderIds = orders.map(order => order.orderId);

            filter.orderId = { $in: orderIds };

        } else if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const returns = await db.collection("returns")
            .find(filter)
            .sort({ createdAt: -1 })
            .toArray();

        res.status(200).json(returns);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// GET RETURN BY ID
router.get("/:returnId", authMiddleware, async (req, res) => {
    try {
        const returnData = await db.collection("returns")
            .findOne({ returnId: req.params.returnId });

        if (!returnData) {
            return res.status(404).json({
                message: "Return not found"
            });
        }

        if (req.user.role === "customer") {
            if (!ObjectId.isValid(req.user.userId)) {
                return res.status(401).json({
                    message: "Invalid customer account"
                });
            }

            const user = await db.collection("users").findOne({
                _id: new ObjectId(req.user.userId),
                isActive: true
            });

            const order = await db.collection("orders").findOne({
                orderId: returnData.orderId
            });

            if (
                !user ||
                !order ||
                order.customerEmail !== user.email
            ) {
                return res.status(403).json({
                    message: "You cannot access this return"
                });
            }

        } else if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.status(200).json(returnData);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// CREATE RETURN (CUSTOMER)
router.post("/", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "customer") {
            return res.status(403).json({
                message: "Only customers can request returns"
            });
        }

        const { orderId, items } = req.body;

        if (
            typeof orderId !== "string" ||
            !orderId.trim() ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                message: "Please provide valid return details"
            });
        }

        if (!ObjectId.isValid(req.user.userId)) {
            return res.status(401).json({
                message: "Invalid customer account"
            });
        }

        const user = await db.collection("users").findOne({
            _id: new ObjectId(req.user.userId),
            isActive: true
        });

        if (!user) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        const order = await db.collection("orders").findOne({
            orderId,
            customerEmail: user.email
        });

        if (!order) {
            return res.status(404).json({
                message: "Your order was not found"
            });
        }

        if (order.status !== "delivered") {
            return res.status(400).json({
                message: "Only delivered orders can be returned"
            });
        }

        const returnItems = [];

        for (const item of items) {
            if (
                typeof item.productSKU !== "string" ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid return item details"
                });
            }

            const orderedItem = order.items.find(
                orderItem => orderItem.productSKU === item.productSKU
            );

            if (!orderedItem || item.quantity > orderedItem.quantity) {
                return res.status(400).json({
                    message: `Invalid return quantity for ${item.productSKU}`
                });
            }

            returnItems.push({
                productSKU: orderedItem.productSKU,
                productName: orderedItem.productName,
                quantity: item.quantity
            });
        }

        const returnId = `RET-${Date.now()}`;

        const result = await db.collection("returns").insertOne({
            returnId,
            orderId,
            items: returnItems,
            returnStatus: "requested",
            refundStatus: "pending",
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Return request submitted successfully",
            returnId,
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// UPDATE RETURN (ADMIN ONLY)
router.put("/:returnId", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Only admin can update returns"
            });
        }

        const { returnStatus, refundStatus } = req.body;

        const updateData = {};

        if (returnStatus !== undefined) {
            if (![
                "requested", "approved", "rejected", "completed"
            ].includes(returnStatus)) {
                return res.status(400).json({
                    message: "Invalid return status"
                });
            }

            updateData.returnStatus = returnStatus;
        }

        if (refundStatus !== undefined) {
            if (![
                "pending", "processing", "completed", "rejected"
            ].includes(refundStatus)) {
                return res.status(400).json({
                    message: "Invalid refund status"
                });
            }

            updateData.refundStatus = refundStatus;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Please provide data to update"
            });
        }

        const result = await db.collection("returns").updateOne(
            { returnId: req.params.returnId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Return not found"
            });
        }

        res.status(200).json({
            message: "Return updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// DELETE RETURN (ADMIN ONLY)
router.delete("/:returnId", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Only admin can delete returns"
            });
        }

        const result = await db.collection("returns").deleteOne({
            returnId: req.params.returnId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Return not found"
            });
        }

        res.status(200).json({
            message: "Return deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

module.exports = { router, setDB };
