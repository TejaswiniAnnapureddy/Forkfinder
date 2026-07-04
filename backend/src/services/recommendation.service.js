/**
 * Hybrid recommendation engine.
 * Score = (Cuisine Match × 0.4) + (Rating × 0.3) + (Price Match × 0.15) + (Popularity × 0.1) + (History Boost × 0.05)
 */

const WEIGHTS = { cuisine: 0.4, rating: 0.3, price: 0.15, popularity: 0.1, history: 0.05 };
const PRICE_MAP = { $: 1, '$$': 2, '$$$': 3, '$$$$': 4 };

const normalizeCuisineMatch = (restaurantCuisine, preferredCuisines) => {
  if (!preferredCuisines || preferredCuisines.length === 0) return 0.5;
  const cuisine = (restaurantCuisine || '').toLowerCase();
  return preferredCuisines.some((c) => cuisine.includes(c.toLowerCase())) ? 1 : 0;
};

const normalizeRating = (rating) => {
  if (!rating) return 0.5;
  return Math.min(Math.max((rating - 1) / 4, 0), 1);
};

const normalizePriceMatch = (restaurantPrice, preferredPrice) => {
  if (!preferredPrice || !restaurantPrice) return 0.5;
  const rp = PRICE_MAP[restaurantPrice] || 2;
  const pp = PRICE_MAP[preferredPrice] || 2;
  const diff = Math.abs(rp - pp);
  if (diff === 0) return 1;
  if (diff === 1) return 0.6;
  if (diff === 2) return 0.3;
  return 0;
};

const normalizePopularity = (popularity, maxPopularity) => {
  if (!popularity || maxPopularity === 0) return 0.5;
  return Math.min(popularity / maxPopularity, 1);
};

// Boost if user has viewed this cuisine before
const historyBoost = (restaurantCuisine, history = []) => {
  if (!history.length) return 0;
  const cuisineViews = history.filter(
    (h) => (h.cuisine || '').toLowerCase() === (restaurantCuisine || '').toLowerCase()
  ).length;
  return Math.min(cuisineViews / 5, 1); // max boost after 5 views of same cuisine
};

const scoreRestaurant = (restaurant, userPreferences, history, maxPopularity) => {
  const { cuisines = [], priceRange = '$$' } = userPreferences || {};
  const r = restaurant.toObject ? restaurant.toObject() : restaurant;

  const cuisineScore    = normalizeCuisineMatch(r.cuisine, cuisines);
  const ratingScore     = normalizeRating(r.rating);
  const priceScore      = normalizePriceMatch(r.priceRange, priceRange);
  const popularityScore = normalizePopularity(r.popularity, maxPopularity);
  const historyScore    = historyBoost(r.cuisine, history);

  const total =
    cuisineScore    * WEIGHTS.cuisine    +
    ratingScore     * WEIGHTS.rating     +
    priceScore      * WEIGHTS.price      +
    popularityScore * WEIGHTS.popularity +
    historyScore    * WEIGHTS.history;

  return parseFloat(total.toFixed(4));
};

const recommendRestaurants = (restaurants, userPreferences, history = []) => {
  const maxPopularity = Math.max(...restaurants.map((r) => {
    const obj = r.toObject ? r.toObject() : r;
    return obj.popularity || 0;
  }), 1);

  return restaurants
    .map((r) => {
      const obj = r.toObject ? r.toObject() : r;
      return { ...obj, score: scoreRestaurant(r, userPreferences, history, maxPopularity) };
    })
    .sort((a, b) => b.score - a.score);
};

module.exports = { recommendRestaurants, scoreRestaurant };
