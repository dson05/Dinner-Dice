const mongoose = require("mongoose");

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

recipeSchema.index({ deviceId: 1, mealId: 1 }, { unique: true });

// Keep legacy shared recipes separate from browser-specific lists.
module.exports = mongoose.model("Recipe", recipeSchema, "device_recipes");
