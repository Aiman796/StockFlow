
require("dotenv").config();

const bcrypt = require("bcryptjs");
const connectDB = require("../db");

async function setAdminPassword() {
    try {
        const password = process.env.ADMIN_SETUP_PASSWORD;

        if (!password || password.length < 12) {
            throw new Error("Admin password must be at least 12 characters.");
        }

        const db = await connectDB();

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await db.collection("users").updateOne(
            {
                email: "usman@gmail.com",
                role: "admin"
            },
            {
                $set: {
                    passwordHash,
                    updatedAt: new Date()
                }
            }
        );

        if (result.matchedCount === 0) {
            throw new Error("Admin account not found.");
        }

        console.log("Admin password updated successfully.");
        console.log("No password or hash was displayed.");

        process.exit(0);

    } catch (error) {
        console.error("Setup failed:", error.message);
        process.exit(1);
    }
}

setAdminPassword();
