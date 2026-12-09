const dotenv = require("dotenv");
dotenv.config();

const app = require("./app");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    // Fail loudly: exit instead of sitting there looking alive while
    // serving nothing.
    console.error("DB connection failed, exiting:", err.message);
    process.exit(1);
  });
