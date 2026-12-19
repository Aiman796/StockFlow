
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL RETURNS
router.get("/", async (req, res) => {
    try {
        const returns = await db.collection("returns")
            .find({})
            .toArray();

        res.status(200).json(returns);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET RETURN BY ID
router.get("/:returnId", async (req, res) => {
    try {
        const returnData = await db.collection("returns")
            .findOne({ returnId: req.params.returnId });

        if (!returnData) {
            return res.status(404).json({
                message: "Return not found"
            });
        }

        res.status(200).json(returnData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE RETURN
router.post("/", async (req, res) => {
    try {
        const {
            returnId,
            orderId,
            items,
            returnStatus,
            refundStatus
        } = req.body;

        if (
            typeof returnId !== "string" || !returnId.trim() ||
            typeof orderId !== "string" || !orderId.trim() ||
            !Array.isArray(items) || items.length === 0
        ) {
            return res.status(400).json({
                message: "Please provide valid return details"
            });
        }

        const existing = await db.collection("returns")
            .findOne({ returnId });

        if (existing) {
            return res.status(409).json({
                message: "Return ID already exists"
            });
        }

        const order = await db.collection("orders")
            .findOne({ orderId });

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const allowedReturnStatuses = [
            "requested", "approved", "rejected", "completed"
        ];

        const allowedRefundStatuses = [
            "pending", "processing", "completed", "rejected"
        ];

        const finalReturnStatus = returnStatus || "requested";
        const finalRefundStatus = refundStatus || "pending";

        if (
            !allowedReturnStatuses.includes(finalReturnStatus) ||
            !allowedRefundStatuses.includes(finalRefundStatus)
        ) {
            return res.status(400).json({
                message: "Invalid return or refund status"
            });
        }

        const result = await db.collection("returns").insertOne({
            returnId,
            orderId,
            items,
            returnStatus: finalReturnStatus,
            refundStatus: finalRefundStatus,
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Return created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE RETURN
router.put("/:returnId", async (req, res) => {
    try {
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
        res.status(500).json({ error: error.message });
    }
});

// DELETE RETURN
router.delete("/:returnId", async (req, res) => {
    try {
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
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
