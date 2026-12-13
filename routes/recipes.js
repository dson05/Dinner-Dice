const express = require("express");
const mongoose = require("mongoose");
const Recipe = require("../models/Recipe");
const { getMeals } = require("../mealApi");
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
      ? await Recipe.find({ deviceId: req.deviceId, mealId: { $in: meals.map(meal => meal.mealId) } }).select("mealId").lean()
      : [];
    const message = req.query.message === "duplicate" ? "That recipe is already saved." : "";
    res.render("index", { query, meals, savedMealIds: savedRecipes.map(recipe => recipe.mealId), message });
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
    const saved = await Recipe.exists({ deviceId: req.deviceId, mealId: req.params.mealId });
    const query = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
    res.render("recipe", { meal: meals[0], saved, query });
  } catch (err) {
    next(err);
  }
});

router.get("/saved", async (req, res, next) => {
  try {
    const recipes = await Recipe.find({ deviceId: req.deviceId }).sort({ createdAt: -1 }).lean();
    const messages = {
      removed: "Recipe removed.",
      duplicate: "That recipe is already saved."
    };
    const message = Object.hasOwn(messages, req.query.message) ? messages[req.query.message] : "";
    res.render("saved", { recipes, message });
  } catch (err) {
    next(err);
  }
});

router.get("/saved/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) throw httpError(404, "Saved recipe not found.");
    const meal = await Recipe.findOne({ _id: req.params.id, deviceId: req.deviceId }).lean();
    if (!meal) throw httpError(404, "Saved recipe not found.");
    res.render("recipe", { meal, saved: true, query: "" });
  } catch (err) {
    next(err);
  }
});

router.post("/saved/:mealId", async (req, res, next) => {
  const query = typeof req.body?.q === "string" ? req.body.q.trim().slice(0, 80) : "";
  const destination = query ? "/?q=" + encodeURIComponent(query) + "&message=" : "/saved?message=";
  try {
    if (!req.headers.cookie?.split(";").some(value => value.trim() === "dinner_dice_device=" + req.deviceId)) {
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
    const recipe = await Recipe.findOneAndDelete({ _id: req.params.id, deviceId: req.deviceId });
    if (!recipe) throw httpError(404, "Saved recipe not found.");
    res.redirect(303, "/saved?message=removed");
  } catch (err) {
    next(err);
  }
});

module.exports = router;
