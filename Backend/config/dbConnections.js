// /Backend/config/dbConnections.js
import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const connections = [];

    // AdminCore (main admin data)
    if (process.env.MONGO_URI_ADMINCORE) {
      const adminConn = await mongoose.createConnection(
        process.env.MONGO_URI_ADMINCORE
      );
      console.log("✅ Connected to AdminCore Database");
      connections.push(adminConn);
    }

    // AspireTest (exam/test data)
    if (process.env.MONGO_URI_ASPIRETEST) {
      const testConn = await mongoose.createConnection(
        process.env.MONGO_URI_ASPIRETEST
      );
      console.log("✅ Connected to AspireTest Database");
      connections.push(testConn);
    }

    // DreamCollegeDataBase (college data)
    if (process.env.MONGO_URI_DREAMCOLLEGEDB) {
      const collegeConn = await mongoose.createConnection(
        process.env.MONGO_URI_DREAMCOLLEGEDB
      );
      console.log("✅ Connected to DreamCollegeDataBase");
      connections.push(collegeConn);
    }

    // InstitutesDataBase (institute data)
    if (process.env.MONGO_URI_INSTITUTEDB) {
      const instituteConn = await mongoose.createConnection(
        process.env.MONGO_URI_INSTITUTEDB
      );
      console.log("✅ Connected to InstitutesDataBase");
      connections.push(instituteConn);
    }

    console.log(`🎯 Total Databases Connected: ${connections.length}`);
  } catch (err) {
    console.error("❌ Database Connection Error:", err.message);
    process.exit(1);
  }
};

export default connectDB;
