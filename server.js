"use strict";

require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const path = require("path");
const { randomUUID } = require("node:crypto");
const recipeSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  mealId: { type: String, required: true },
  name: { type: String, required: true },
  image: String,
  category: String,
  area: String,
  ingredients: [String],
  instructions: String,
  createdAt: { type: Date, default: Date.now }
});

// Each browser can save a particular meal only once.
recipeSchema.index({ deviceId: 1, mealId: 1 }, { unique: true });

// Keep legacy shared recipes separate from browser-specific lists.
const Recipe = mongoose.model("Recipe", recipeSchema, "device_recipes");

const apiUrl = "https://www.themealdb.com/api/json/v1/1/";

async function getMeals(endpoint) {
  try {
    const response = await fetch(apiUrl + endpoint, {
      // Stop waiting if the recipe service does not respond within ten seconds.
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error("API request failed");
    const data = await response.json();
    return (data.meals || []).map(formatMeal);
  } catch (err) {
    const error = new Error("The recipe service is unavailable. Please try again later. Your saved recipes are still available.");
    error.status = 502;
    throw error;
  }
}

function formatMeal(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ingredient = (meal[`strIngredient${i}`] || "").trim();
    const amount = (meal[`strMeasure${i}`] || "").trim();
    if (ingredient) ingredients.push(`${amount} ${ingredient}`.trim());
  }

  return {
    mealId: meal.idMeal,
    name: meal.strMeal,
    image: meal.strMealThumb,
    category: meal.strCategory,
    area: meal.strArea,
    ingredients,
    instructions: meal.strInstructions || "No instructions provided."
  };
}

const app = express();
app.set("view engine", "ejs");
app.set("views", __dirname);
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(cookieParser());
app.get("/dinner-dice-logo.png", (req, res) => {
  res.sendFile(path.join(__dirname, "dinner-dice-logo.png"));
});
app.get("/style.css", (req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});
app.use((req, res, next) => {
  const deviceId = req.cookies.dinner_dice_device;
  // A random ID connects this browser's cookie to its saved recipes.
  req.deviceId = typeof deviceId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(deviceId)
    ? deviceId : randomUUID();
  res.cookie("dinner_dice_device", req.deviceId, {
    httpOnly: true, sameSite: "lax", secure: req.secure,
    maxAge: 365 * 24 * 60 * 60 * 1000, path: "/"
  });
  res.set("Cache-Control", "private, no-store");
  res.locals.currentPage = req.path.startsWith("/saved") ? "saved" : "find";
  next();
});
const router = express.Router();

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

router.get("/", async (req, res, next) => {
  try {
    const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (query.length > 80) throw httpError(400, "Keep your search under 80 characters.");
    const meals = query ? await getMeals("search.php?s=" + encodeURIComponent(query)) : [];
    const savedRecipes = meals.length
      ? await Recipe.find({ deviceId: req.deviceId })
      : [];
    const message = req.query.message === "duplicate" ? "That recipe is already saved." : "";
    res.render("page", { page: "index", query, meals, savedMealIds: savedRecipes.map(recipe => recipe.mealId), message });
  } catch (err) {
    next(err);
  }
});

router.get("/random", async (req, res, next) => {
  try {
    const meals = await getMeals("random.php");
    if (!meals.length) throw httpError(502, "No recipe came back. Try rolling again.");
    res.redirect("/recipes/" + meals[0].mealId);
  } catch (err) {
    next(err);
  }
});

router.get("/recipes/:mealId", async (req, res, next) => {
  try {
    if (!/^\d{1,10}$/.test(req.params.mealId)) throw httpError(404, "Recipe not found.");
    const meals = await getMeals("lookup.php?i=" + req.params.mealId);
    if (!meals.length) throw httpError(404, "Recipe not found.");
    const saved = await Recipe.findOne({ deviceId: req.deviceId, mealId: req.params.mealId });
    const query = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
    res.render("page", { page: "recipe", meal: meals[0], saved, query });
  } catch (err) {
    next(err);
  }
});

router.get("/saved", async (req, res, next) => {
  try {
    const recipes = await Recipe.find({ deviceId: req.deviceId }).sort({ createdAt: -1 });
    let message = "";
    if (req.query.message === "removed") {
      message = "Recipe removed.";
    } else if (req.query.message === "duplicate") {
      message = "That recipe is already saved.";
    }
    res.render("page", { page: "saved", recipes, message });
  } catch (err) {
    next(err);
  }
});

router.get("/saved/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) throw httpError(404, "Saved recipe not found.");
    const meal = await Recipe.findOne({ _id: req.params.id, deviceId: req.deviceId });
    if (!meal) throw httpError(404, "Saved recipe not found.");
    res.render("page", { page: "recipe", meal, saved: true, query: "" });
  } catch (err) {
    next(err);
  }
});

router.post("/saved/:mealId", async (req, res, next) => {
  const query = typeof req.body?.q === "string" ? req.body.q.trim().slice(0, 80) : "";
  const destination = query ? "/?q=" + encodeURIComponent(query) + "&message=" : "/saved?message=";
  try {
    if (req.cookies.dinner_dice_device !== req.deviceId) {
      throw httpError(400, "Allow cookies in this browser, then try saving again.");
    }
    if (!/^\d{1,10}$/.test(req.params.mealId)) throw httpError(400, "Invalid recipe.");
    const meals = await getMeals("lookup.php?i=" + req.params.mealId);
    if (!meals.length) throw httpError(404, "Recipe not found.");

    await Recipe.create({ ...meals[0], deviceId: req.deviceId });
    res.redirect(303, destination + "added");
  } catch (err) {
    if (err.code === 11000) return res.redirect(303, destination + "duplicate");
    next(err);
  }
});

router.post("/saved/:id/delete", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) throw httpError(404, "Saved recipe not found.");
    const result = await Recipe.deleteOne({ _id: req.params.id, deviceId: req.deviceId });
    if (!result.deletedCount) throw httpError(404, "Saved recipe not found.");
    res.redirect(303, "/saved?message=removed");
  } catch (err) {
    next(err);
  }
});


app.use("/", router);

app.use((req, res) => {
  res.status(404).render("page", { page: "error",
    message: "That page was not found."
  });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).render("page", { page: "error",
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
    await Recipe.init();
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
