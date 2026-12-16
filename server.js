"use strict";
//setup
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path")
const app = express();
const portNumber = 3000;
const router = express.Router();

const recipes = require("./models/Recipe");
//ejs
app.set("view engine", "ejs");
app.set("views", path.resolve(__dirname, "templates"));

//mw
app.use(express.urlencoded({ extended: false }));
app.use(express.static("public"));

//router
app.use("/", router);

//functionality

//get recipes from TheMealDB
async function getMeals(query) {
   const apiUrl = "https://www.themealdb.com/api/json/v1/1/search.php?s=";
   const response = await fetch(apiUrl + encodeURIComponent(query));

   if (!response.ok) {
      throw new Error("Could not connect to the API");
   }

   const data = await response.json();
   return data.meals || [];
}

//recipe information
function formatMeal(meal) {
   let ingredients = [];

   for (let i = 1; i <= 20; i++) {
      let ingredient = meal["strIngredient" + i];
      let measure = meal["strMeasure" + i];

      if (ingredient && ingredient.trim()) {
         ingredients.push(((measure || "") + " " + ingredient).trim());
      }
   }

   return {
      mealId: meal.idMeal,
      name: meal.strMeal,
      image: meal.strMealThumb,
      category: meal.strCategory,
      area: meal.strArea,
      ingredients: ingredients,
      instructions: meal.strInstructions
   };
}

//pagews
//home
router.get("/", async (request, response) => {
   try {
      let query = "";

      if (typeof request.query.q === "string") {
         query = request.query.q.trim();
      }

      let recipes_results = [];

      if (query) {
         // get recipes from the API
         let meals = await getMeals(query);

         // organize API results
         for (let meal of meals) {
            recipes_results.push(formatMeal(meal));
         }
      }
      response.render("index", {
         query: query,
         meals: recipes_results
      });
   } catch (err) {
      console.error(err);
      response.status(500).send("Could not load recipes.");
   }
});

// display recipe details
router.get("/recipes/:id", async (request, response) => {
   try {
      // check if recipe is already in MongoDB
      let recipe = await recipes.findOne({
         mealId: request.params.id
      });
      if (!recipe) {
         // get the selected recipe from the API
         const apiUrl = "https://www.themealdb.com/api/json/v1/1/lookup.php?i=";
         const apiResponse = await fetch(apiUrl + encodeURIComponent(request.params.id));
         if (!apiResponse.ok) {
            throw new Error("Could not connect to the API");
         }
         const data = await apiResponse.json();
         if (!data.meals || data.meals.length === 0) {
            response.status(404).send("Recipe not found.");
            return;
         }
         // organize recipe information
         let meal = formatMeal(data.meals[0]);
         // save recipe to MongoDB
         recipe = new recipes(meal);
         await recipe.save();
      }
      // display recipe
      response.render("recipe", {
         meal: recipe
      });
   } catch (err) {
      console.error(err);
      response.status(500).send("Could not load the recipe.");
   }
});
//getting a random recipe(user just wants a random bc they dont know what to type)
router.get("/random", async (request, response) => {
   try {
      const apiUrl = "https://www.themealdb.com/api/json/v1/1/random.php";
      const apiResponse = await fetch(apiUrl);
      if (!apiResponse.ok) {
         throw new Error("Could not connect to the API");
      }
      const data = await apiResponse.json();
      const meal = data.meals[0];
      // organize recip information
      let recipe = formatMeal(meal);
      // check if recipe already exists
      let existingRecipe = await recipes.findOne({
         mealId: recipe.mealId
      });
      // store recipe in MongoDB
      if (!existingRecipe) {
         let newRecipe = new recipes(recipe);
         await newRecipe.save();
      }
      // display the recipe
      response.redirect("/recipes/" + recipe.mealId);
   } catch (err) {
      console.error(err);
      response.status(500).send("Could not load a random recipe.");
   }
});

//clear search
router.post("/clear", async (request, response) => {
   try {
      await recipes.deleteMany({});
      response.redirect("/saved");
   } catch (err) {
      console.error(err);
      response.status(500).send("Could not clear history.");
   }
});

//saved/viewed page
router.get("/saved", async(request, response) => {
   try {
      let viewed_recipes = await recipes.find({});

      response.render("saved", {
         viewed_recipes: viewed_recipes
      });
   } catch (err) {
      console.error(err);
      response.status(500).send("Could not load saved recipes.");
   }
});

//error page
app.use((request, response) => {
   response.status(404).render("error", { message: "Page not found." });
});

//for mongo connection
async function startServer() {
   try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log("Connected to MongoDB.");

      app.listen(portNumber, () => {
         console.log(`Web server started at http://localhost:${portNumber}`);
      });
   } catch (err) {
      console.error("Could not start server:", err.message);
   }
}
startServer();
