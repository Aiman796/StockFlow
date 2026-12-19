
const { MongoClient } = require("mongodb");

const client = new MongoClient(process.env.MONGO_URI);

async function connectDB() {
    try {
        await client.connect();

        console.log("MongoDB Connected Successfully!");

        return client.db("StockFlowDB");
    } catch (error) {
        console.error("MongoDB Connection Failed:", error);
        process.exit(1);
    }
}

module.exports = connectDB;
