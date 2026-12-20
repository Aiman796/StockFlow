
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./db");

const app = express();
const { router: productRoutes, setDB } = require("./routes/productRoutes");
const { router: categoryRoutes, setDB: setCategoryDB } =
    require("./routes/categoryRoutes");
const { router: warehouseRoutes, setDB: setWarehouseDB } =
    require("./routes/warehouseRoutes");
const { router: inventoryRoutes, setDB: setInventoryDB } = require("./routes/inventoryRoutes");
const { router: supplierRoutes, setDB: setSupplierDB } = require("./routes/supplierRoutes");
const { router: purchaseOrderRoutes, setDB: setPurchaseOrderDB } = require("./routes/purchaseOrderRoutes");
const { router: userRoutes, setDB: setUserDB } = require("./routes/userRoutes");
const { router: orderRoutes, setDB: setOrderDB } = require("./routes/orderRoutes");
const { router: paymentRoutes, setDB: setPaymentDB } = require("./routes/paymentRoutes");
const shipmentRoutes = require("./routes/shipmentRoutes");
const returnRoutes = require("./routes/returnRoutes");
const stockMovementRoutes = require("./routes/stockMovementRoutes");
const { router: analyticsRoutes, setDB: setAnalyticsDB } =
    require("./routes/analyticsRoutes");

app.use(cors());
app.use(express.json());
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/shipments", shipmentRoutes.router);
app.use("/api/returns", returnRoutes.router);
app.use("/api/stock-movements", stockMovementRoutes.router);
app.use("/api/analytics", analyticsRoutes);

let db;

// Home Route
app.get("/", (req, res) => {
    res.send("Welcome to StockFlow Backend!");
});

// Database Test Route
app.get("/api/test-db", async (req, res) => {
    try {
        const collections = await db.listCollections().toArray();

        res.status(200).json({
            message: "Database Connected Successfully!",
            collections: collections.map(c => c.name)
        });
    } catch (error) {
        res.status(500).json({
            message: "Database Error",
            error: error.message
        });
    }
});

// Start Server
async function startServer() {
    try {
        db = await connectDB();
        setDB(db);
        setCategoryDB(db);
        setWarehouseDB(db);
        setInventoryDB(db);
        setSupplierDB(db);
        setPurchaseOrderDB(db);
        setUserDB(db);
        setOrderDB(db);
        setPaymentDB(db);
        shipmentRoutes.setDB(db);
        returnRoutes.setDB(db);
        stockMovementRoutes.setDB(db);
        setAnalyticsDB(db);

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`StockFlow Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error(error);
    }
}

startServer();
