const mongoose = require("mongoose");

const recipeSchema = new mongoose.Schema({
   mealId: String,
   name: String,
   image: String,
   category: String,
   area: String,
   ingredients: [String],
   instructions: String
});

const Recipe = mongoose.model("Recipe", recipeSchema, "shared_recipes");

module.exports = Recipe;