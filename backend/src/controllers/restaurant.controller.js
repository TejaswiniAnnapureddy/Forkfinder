const Restaurant = require('../models/Restaurant.model');
const User = require('../models/User.model');
const { fetchNearbyRestaurants } = require('../services/places.service');
const { recommendRestaurants } = require('../services/recommendation.service');

// GET /api/v1/restaurants?page=1&limit=12&cuisine=indian&rating=4
exports.getRestaurants = async (req, res, next) => {
  try {
    const { page = 1, limit = 12, cuisine, rating, price } = req.query;
    const filter = {};
    if (cuisine) filter.cuisine = { $regex: cuisine, $options: 'i' };
    if (rating)  filter.rating  = { $gte: parseFloat(rating) };
    if (price)   filter.priceRange = price;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [restaurants, total] = await Promise.all([
      Restaurant.find(filter).skip(skip).limit(parseInt(limit)).sort({ rating: -1 }),
      Restaurant.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { restaurants, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/restaurants/nearby?lat=&lng=
exports.getNearby = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng)
      return res.status(400).json({ success: false, message: 'lat and lng required', data: null });

    const restaurants = await fetchNearbyRestaurants(parseFloat(lat), parseFloat(lng));
    res.json({ success: true, message: 'Nearby restaurants fetched', data: restaurants });
  } catch (err) {
    console.error('[getNearby] Error:', err.message);
    next(err);
  }
};

// GET /api/v1/restaurants/:id  — also tracks view history
exports.getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant)
      return res.status(404).json({ success: false, message: 'Restaurant not found', data: null });

    // Increment global view count
    await Restaurant.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });

    // Track in user history if logged in
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        await User.findByIdAndUpdate(decoded.id, {
          $push: {
            history: {
              $each: [{ restaurant: restaurant._id, cuisine: restaurant.cuisine, viewedAt: new Date() }],
              $slice: -50,
            },
          },
        });
      } catch {} // silently ignore if token invalid
    }

    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/restaurants/recommend (protected)
exports.getRecommendations = async (req, res, next) => {
  try {
    const { lat, lng } = req.query;
    let restaurants;

    if (lat && lng) {
      restaurants = await fetchNearbyRestaurants(parseFloat(lat), parseFloat(lng));
    } else {
      restaurants = await Restaurant.find().sort({ popularity: -1 }).limit(60);
    }

    const user = await User.findById(req.user._id).select('preferences history');
    const recommendations = recommendRestaurants(restaurants, user.preferences, user.history || []);

    res.json({ success: true, data: recommendations.slice(0, 20) });
  } catch (err) {
    next(err);
  }
};
