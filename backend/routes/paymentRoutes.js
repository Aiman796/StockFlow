
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { ObjectId } = require("mongodb");

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL PAYMENTS (ADMIN) / MY PAYMENTS (CUSTOMER)
router.get("/", authMiddleware, async (req, res) => {
    try {
        let payments = await db.collection("payments")
            .find({})
            .sort({ paymentDate: -1 })
            .toArray();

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

            const customerOrderIds = orders.map(order => order.orderId);

            payments = payments.filter(payment =>
                customerOrderIds.includes(payment.orderId)
            );

        } else if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.status(200).json(payments);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// GET PAYMENT BY ID
router.get("/:paymentId", authMiddleware, async (req, res) => {
    try {
        const payment = await db.collection("payments").findOne({
            paymentId: req.params.paymentId
        });

        if (!payment) {
            return res.status(404).json({
                message: "Payment not found"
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
                orderId: payment.orderId
            });

            if (
                !user ||
                !order ||
                order.customerEmail !== user.email
            ) {
                return res.status(403).json({
                    message: "You cannot access this payment"
                });
            }

        } else if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.status(200).json(payment);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// CREATE PAYMENT (CUSTOMER)
router.post("/", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "customer") {
            return res.status(403).json({
                message: "Only customers can create payments"
            });
        }

        const { orderId, paymentMethod } = req.body;

        if (
            typeof orderId !== "string" ||
            !orderId.trim() ||
            !["card", "cash", "bank_transfer"].includes(paymentMethod)
        ) {
            return res.status(400).json({
                message: "Please provide valid payment details"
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

        if (
            typeof order.totalAmount !== "number" ||
            !Number.isFinite(order.totalAmount) ||
            order.totalAmount <= 0
        ) {
            return res.status(400).json({
                message: "Invalid order amount"
            });
        }

        const existingPayment = await db.collection("payments")
            .findOne({
                orderId,
                paymentStatus: "completed"
            });

        if (existingPayment) {
            return res.status(409).json({
                message: "This order has already been paid"
            });
        }

        const paymentId = `PAY-${Date.now()}`;

        const result = await db.collection("payments").insertOne({
            paymentId,
            orderId,
            amount: order.totalAmount,
            paymentMethod,
            paymentStatus: "pending",
            transactionId: "",
            paymentDate: new Date()
        });

        res.status(201).json({
            message: "Payment record created successfully",
            paymentId,
            amount: order.totalAmount,
            paymentStatus: "pending",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// UPDATE PAYMENT (ADMIN ONLY)
router.put("/:paymentId", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Only admin can update payments"
            });
        }

        const { paymentStatus, transactionId } = req.body;

        const allowedStatuses = [
            "pending",
            "completed",
            "failed",
            "refunded"
        ];

        if (
            paymentStatus !== undefined &&
            !allowedStatuses.includes(paymentStatus)
        ) {
            return res.status(400).json({
                message: "Invalid payment status"
            });
        }

        const updateData = {};

        if (paymentStatus !== undefined) {
            updateData.paymentStatus = paymentStatus;
        }

        if (transactionId !== undefined) {
            updateData.transactionId = transactionId;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Please provide data to update"
            });
        }

        const result = await db.collection("payments").updateOne(
            { paymentId: req.params.paymentId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Payment not found"
            });
        }

        res.status(200).json({
            message: "Payment updated successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});


// DELETE PAYMENT (ADMIN ONLY)
router.delete("/:paymentId", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                message: "Only admin can delete payments"
            });
        }

        const result = await db.collection("payments").deleteOne({
            paymentId: req.params.paymentId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Payment not found"
            });
        }

        res.status(200).json({
            message: "Payment deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

module.exports = { router, setDB };
