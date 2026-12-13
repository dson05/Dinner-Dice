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
    res.render("index", { query, meals });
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
    const saved = await Recipe.exists({ mealId: req.params.mealId });
    const query = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "";
    res.render("recipe", { meal: meals[0], saved, query });
  } catch (err) {
    next(err);
  }
});

router.get("/saved", async (req, res, next) => {
  try {
    const recipes = await Recipe.find().sort({ createdAt: -1 }).lean();
    const messages = {
      added: "Recipe saved!",
      removed: "Recipe removed.",
      duplicate: "That recipe is already on our list."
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
    const meal = await Recipe.findById(req.params.id).lean();
    if (!meal) throw httpError(404, "Saved recipe not found.");
    res.render("recipe", { meal, saved: true, query: "" });
  } catch (err) {
    next(err);
  }
});

router.post("/saved/:mealId", async (req, res, next) => {
  try {
    const { pickedBy, note } = req.body;
    if (!/^\d{1,10}$/.test(req.params.mealId)) throw httpError(400, "Invalid recipe.");
    if (!["Daniel", "Ethan", "Both"].includes(pickedBy)) throw httpError(400, "Choose who picked this recipe.");
    if (typeof note !== "string" || note.trim().length > 300) throw httpError(400, "Notes must be 300 characters or less.");
    const meals = await getMeals("lookup.php?i=" + req.params.mealId);
    if (!meals.length) throw httpError(404, "Recipe not found.");

    await Recipe.create({ ...meals[0], pickedBy, note: note.trim() });
    res.redirect(303, "/saved?message=added");
  } catch (err) {
    if (err.code === 11000) return res.redirect(303, "/saved?message=duplicate");
    next(err);
  }
});

router.post("/saved/:id/delete", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) throw httpError(404, "Saved recipe not found.");
    const recipe = await Recipe.findByIdAndDelete(req.params.id);
    if (!recipe) throw httpError(404, "Saved recipe not found.");
    res.redirect(303, "/saved?message=removed");
  } catch (err) {
    next(err);
  }
});

module.exports = router;
