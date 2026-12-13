const mongoose = require("mongoose");

const recipeSchema = new mongoose.Schema({
  mealId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  image: String,
  category: String,
  area: String,
  ingredients: [String],
  instructions: String,
  pickedBy: { type: String, enum: ["Daniel", "Ethan", "Both"], required: true },
  note: { type: String, trim: true, maxlength: 300 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Recipe", recipeSchema);
