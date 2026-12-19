
const express = require("express");
const router = express.Router();

let db;

const setDB = (database) => {
    db = database;
};

// GET ALL SHIPMENTS
router.get("/", async (req, res) => {
    try {
        const shipments = await db.collection("shipments")
            .find({})
            .toArray();

        res.status(200).json(shipments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET SHIPMENT BY ID
router.get("/:shipmentId", async (req, res) => {
    try {
        const shipment = await db.collection("shipments")
            .findOne({ shipmentId: req.params.shipmentId });

        if (!shipment) {
            return res.status(404).json({
                message: "Shipment not found"
            });
        }

        res.status(200).json(shipment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREATE SHIPMENT
router.post("/", async (req, res) => {
    try {
        const {
            shipmentId,
            orderId,
            trackingNumber,
            carrier,
            status,
            deliveryAddress
        } = req.body;

        if (
            typeof shipmentId !== "string" || !shipmentId.trim() ||
            typeof orderId !== "string" || !orderId.trim() ||
            typeof trackingNumber !== "string" || !trackingNumber.trim() ||
            typeof carrier !== "string" || !carrier.trim()
        ) {
            return res.status(400).json({
                message: "Please provide valid shipment details"
            });
        }

        const existing = await db.collection("shipments")
            .findOne({ shipmentId });

        if (existing) {
            return res.status(409).json({
                message: "Shipment ID already exists"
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
            "processing", "shipped", "in_transit",
            "delivered", "cancelled"
        ];

        const finalStatus = status || "processing";

        if (!allowedStatuses.includes(finalStatus)) {
            return res.status(400).json({
                message: "Invalid shipment status"
            });
        }

        const result = await db.collection("shipments").insertOne({
            shipmentId,
            orderId,
            trackingNumber,
            carrier,
            status: finalStatus,
            deliveryAddress: deliveryAddress || "",
            createdAt: new Date()
        });

        res.status(201).json({
            message: "Shipment created successfully",
            insertedId: result.insertedId
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE SHIPMENT
router.put("/:shipmentId", async (req, res) => {
    try {
        const { trackingNumber, carrier, status, deliveryAddress } = req.body;

        const updateData = {};

        if (trackingNumber !== undefined) {
            if (typeof trackingNumber !== "string" || !trackingNumber.trim()) {
                return res.status(400).json({
                    message: "Invalid tracking number"
                });
            }
            updateData.trackingNumber = trackingNumber;
        }

        if (carrier !== undefined) {
            if (typeof carrier !== "string" || !carrier.trim()) {
                return res.status(400).json({
                    message: "Invalid carrier"
                });
            }
            updateData.carrier = carrier;
        }

        if (status !== undefined) {
            const allowedStatuses = [
                "processing", "shipped", "in_transit",
                "delivered", "cancelled"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid shipment status"
                });
            }
            updateData.status = status;
        }

        if (deliveryAddress !== undefined) {
            updateData.deliveryAddress = deliveryAddress;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Please provide data to update"
            });
        }

        const result = await db.collection("shipments").updateOne(
            { shipmentId: req.params.shipmentId },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Shipment not found"
            });
        }

        res.status(200).json({
            message: "Shipment updated successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE SHIPMENT
router.delete("/:shipmentId", async (req, res) => {
    try {
        const result = await db.collection("shipments").deleteOne({
            shipmentId: req.params.shipmentId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Shipment not found"
            });
        }

        res.status(200).json({
            message: "Shipment deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = { router, setDB };
