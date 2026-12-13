const apiUrl = "https://www.themealdb.com/api/json/v1/1/";

async function getMeals(endpoint) {
  try {
    const response = await fetch(apiUrl + endpoint, {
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

module.exports = { getMeals };
