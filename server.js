require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const { randomUUID } = require("node:crypto");
const recipeRoutes = require("./routes/recipes");

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use((req, res, next) => {
  const cookie = (req.headers.cookie || "").split(";").map(value => value.trim())
    .find(value => value.startsWith("dinner_dice_device="));
  const deviceId = cookie ? cookie.slice("dinner_dice_device=".length) : "";
  req.deviceId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(deviceId)
    ? deviceId : randomUUID();
  res.cookie("dinner_dice_device", req.deviceId, {
    httpOnly: true, sameSite: "lax", secure: req.secure,
    maxAge: 365 * 24 * 60 * 60 * 1000, path: "/"
  });
  res.set("Cache-Control", "private, no-store");
  res.locals.currentPage = req.path.startsWith("/saved") ? "saved" : "find";
  next();
});
app.use("/", recipeRoutes);

app.use((req, res) => {
  res.status(404).render("error", {
    message: "That page was not found."
  });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).render("error", {
    message: status === 500 ? "Something went wrong. Please try again." : err.message
  });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    console.error("Add MONGODB_URI to your .env file before starting the app.");
    process.exitCode = 1;
    return;
  }

  console.log("Connecting to MongoDB...");
  const connectionTimer = setTimeout(() => {
    console.error("MongoDB connection timed out. Check Atlas Network Access, your database user, and your internet connection.");
    process.exit(1);
  }, 15000);

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 5000
    });
    await require("./models/Recipe").init();
    clearTimeout(connectionTimer);
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`Dinner Dice is running on port ${port}`));
  } catch (err) {
    clearTimeout(connectionTimer);
    console.error("Could not connect to MongoDB. Check MONGODB_URI and database access.");
    process.exit(1);
  }
}

if (require.main === module) start();
module.exports = app;
