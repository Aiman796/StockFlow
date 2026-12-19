
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL PAYMENTS
router.get("/", async (req, res) => {
    try {
        const payments = await db.collection("payments")
            .find({})
            .toArray();

        res.status(200).json(payments);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get("/:paymentId", async (req, res) => {
    try {
        const payment = await db.collection("payments").findOne({
            paymentId: req.params.paymentId
        });

        if (!payment) {
            return res.status(404).json({
                message: "Payment not found"
            });
        }

        res.status(200).json(payment);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// UPDATE PAYMENT
router.put("/:paymentId", async (req, res) => {
    try {
        const { paymentStatus, transactionId } = req.body;

        const allowedStatuses = [
            "pending",
            "completed",
            "failed",
            "refunded"
        ];

        if (
            paymentStatus &&
            !allowedStatuses.includes(paymentStatus)
        ) {
            return res.status(400).json({
                message: "Invalid payment status"
            });
        }

        const updateData = {};

        if (paymentStatus) {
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

// CREATE PAYMENT
router.post("/", async (req, res) => {
    try {
        const {
            paymentId,
            orderId,
            amount,
            paymentMethod,
            paymentStatus,
            transactionId
        } = req.body;

        if (
            typeof paymentId !== "string" || !paymentId.trim() ||
            typeof orderId !== "string" || !orderId.trim() ||
            typeof amount !== "number" ||
            !Number.isFinite(amount) || amount <= 0 ||
            !["card", "cash", "bank_transfer"].includes(paymentMethod)
        ) {
            return res.status(400).json({
                message: "Please provide valid payment details"
            });
        }

        const existing = await db.collection("payments")
            .findOne({ paymentId });

        if (existing) {
            return res.status(409).json({
                message: "Payment ID already exists"
            });
        }

        const order = await db.collection("orders")
            .findOne({ orderId });

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const allowedStatuses = [
            "pending", "completed", "failed", "refunded"
        ];

        const finalStatus = paymentStatus || "pending";

        if (!allowedStatuses.includes(finalStatus)) {
            return res.status(400).json({
                message: "Invalid payment status"
            });
        }

        const result = await db.collection("payments").insertOne({
            paymentId,
            orderId,
            amount,
            paymentMethod,
            paymentStatus: finalStatus,
            transactionId: transactionId || "",
            paymentDate: new Date()
        });

        res.status(201).json({
            message: "Payment created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE PAYMENT
router.delete("/:paymentId", async (req, res) => {
    try {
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
