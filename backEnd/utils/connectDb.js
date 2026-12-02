import mongoose from "mongoose";

let lastDbError = null;

const connectDb = async() => {
    try {
        if (!process.env.MONGODB_URL) {
            throw new Error("MONGODB_URL environment variable is not set");
        }
        await mongoose.connect(process.env.MONGODB_URL, {
            serverSelectionTimeoutMS: 10000,
        });
        lastDbError = null;
        console.log("DB Connected");
        return true;
    } catch (err) {
        lastDbError = err?.message || String(err);
        console.log("DB Error: ", lastDbError);
        return false;
    }
}

export const getLastDbError = () => lastDbError;

export default connectDb;
