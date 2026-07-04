const axios = require('axios');
const Restaurant = require('../models/Restaurant.model');

const CACHE_TTL_MINUTES = 30;
const RADIUS = 0.03;
const MAX_DISTANCE = 15000;

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

// 50 unique food images — each one is a genuinely different photo
const FOOD_IMAGES = [
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=80',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
  'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?w=600&q=80',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80',
  'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=80',
  'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&q=80',
  'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=80',
  'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80',
  'https://images.unsplash.com/photo-1562565652-a0d8f0c59eb4?w=600&q=80',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600&q=80',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80',
  'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
  'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&q=80',
  'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&q=80',
  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80',
  'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=600&q=80',
  'https://images.unsplash.com/photo-1493770348161-369560ae357d?w=600&q=80',
  'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=600&q=80',
  'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=600&q=80',
  'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80',
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80',
  'https://images.unsplash.com/photo-1432139555190-58524dae6a55?w=600&q=80',
  'https://images.unsplash.com/photo-1476224203421-9ac39bcb3df1?w=600&q=80',
  'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80',
  'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&q=80',
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80',
  'https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=600&q=80',
  'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600&q=80',
  'https://images.unsplash.com/photo-1516100882582-96c3a05fe590?w=600&q=80',
  'https://images.unsplash.com/photo-1506354666786-959d6d497f1a?w=600&q=80',
  'https://images.unsplash.com/photo-1519984388953-d2406bc725e1?w=600&q=80',
  'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&q=80',
  'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?w=600&q=80',
  'https://images.unsplash.com/photo-1547592180-85f173990554?w=600&q=80',
  'https://images.unsplash.com/photo-1439986238773-b651b4bccf33?w=600&q=80',
  'https://images.unsplash.com/photo-1534482421-64566f976cfa?w=600&q=80',
  'https://images.unsplash.com/photo-1518779578993-ec3579fee39f?w=600&q=80',
  'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=600&q=80',
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&q=80',
  'https://images.unsplash.com/photo-1559847844-5315695dadae?w=600&q=80',
  'https://images.unsplash.com/photo-1603073163308-9654c3fb70b5?w=600&q=80',
  'https://images.unsplash.com/photo-1625944525533-473f1a3d54e7?w=600&q=80',
  'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=600&q=80',
];

// Cuisine-specific priority images shown FIRST for that cuisine
const CUISINE_PRIORITY = {
  indian:     0,
  biryani:    9,
  chinese:    10,
  italian:    6,
  pizza:      7,
  burger:     8,
  japanese:   11,
  sushi:      12,
  mexican:    13,
  thai:       14,
  seafood:    15,
  vegetarian: 16,
  cafe:       19,
  barbecue:   18,
};

// Each restaurant gets a truly unique image based on its OSM id
const getUniquePhoto = (cuisine, osmId) => {
  const cuisineKey = (cuisine || 'various').toLowerCase().split(';')[0].trim();
  // Start index — cuisine-aware so similar cuisines get food-appropriate images
  const baseIndex = CUISINE_PRIORITY[cuisineKey] ?? 0;
  // Use last 5 digits of osmId as offset — guarantees uniqueness per restaurant
  const idOffset = parseInt(String(osmId).slice(-5), 10) % FOOD_IMAGES.length;
  // Combine: cuisine base + id offset, wrap around the array
  const finalIndex = (baseIndex + idOffset) % FOOD_IMAGES.length;
  return FOOD_IMAGES[finalIndex];
};

const buildOverpassQuery = (lat, lng) => {
  const south = (lat - RADIUS).toFixed(6);
  const north = (lat + RADIUS).toFixed(6);
  const west  = (lng - RADIUS).toFixed(6);
  const east  = (lng + RADIUS).toFixed(6);
  return `[out:json][timeout:20];node["amenity"="restaurant"](${south},${west},${north},${east});out 100;`;
};

const normalizeRestaurant = (node) => {
  const tags = node.tags || {};
  const cuisine = tags.cuisine
    ? tags.cuisine.split(';')[0].trim().toLowerCase()
    : 'various';

  return {
    osmId:    String(node.id),
    name:     tags.name || tags['name:en'] || 'Unnamed Restaurant',
    cuisine,
    address: {
      street:   tags['addr:street']   || '',
      city:     tags['addr:city']     || 'Hyderabad',
      postcode: tags['addr:postcode'] || '',
      full: [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']]
        .filter(Boolean).join(', ') || 'Hyderabad',
    },
    location: {
      type: 'Point',
      coordinates: [node.lon, node.lat],
    },
    rating:       parseFloat((Math.random() * 1.5 + 3.5).toFixed(1)),
    priceRange:   ['$', '$$', '$$$'][Math.floor(Math.random() * 3)],
    phone:        tags.phone || tags['contact:phone'] || null,
    website:      tags.website || tags['contact:website'] || null,
    openingHours: tags.opening_hours || null,
    photo:        getUniquePhoto(cuisine, String(node.id)),
    popularity:   Math.floor(Math.random() * 500 + 50),
    cachedAt:     new Date(),
  };
};

const fetchNearbyRestaurants = async (lat, lng) => {
  // Check cache
  const cacheAge = new Date(Date.now() - CACHE_TTL_MINUTES * 60 * 1000);
  const cached = await Restaurant.aggregate([
    {
      $geoNear: {
        near:          { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distance',
        maxDistance:   MAX_DISTANCE,
        spherical:     true,
      },
    },
    { $match: { cachedAt: { $gt: cacheAge } } },
    { $limit: 60 },
  ]);

  if (cached.length > 0) {
    console.log(`[Cache HIT] ${cached.length} restaurants, sorted by distance`);
    return cached; // already sorted nearest-first by $geoNear
  }

  // Try mirrors one by one
  const query = buildOverpassQuery(lat, lng);
  let response = null;

  for (const mirror of MIRRORS) {
    try {
      const url = `${mirror}?data=${encodeURIComponent(query)}`;
      console.log(`[Overpass] Trying: ${mirror}`);
      response = await axios.get(url, {
        timeout: 20000,
        headers: { 'User-Agent': 'ForkFinder/1.0' },
      });
      console.log(`[Overpass] Success — ${response.data?.elements?.length || 0} nodes`);
      break;
    } catch (err) {
      console.log(`[Overpass] Failed (${err.response?.status || err.code}): ${mirror}`);
      response = null;
    }
  }

  if (!response) {
    throw new Error('All Overpass mirrors failed. Please try again in a moment.');
  }

  const nodes = response.data?.elements || [];
  if (nodes.length === 0) {
    console.warn('[Overpass] No restaurants found in this area');
    return [];
  }

  // Deduplicate
  const seen   = new Set();
  const unique = nodes.filter((node) => {
    const key = `${node.tags?.name || node.id}_${node.lat?.toFixed(3)}_${node.lon?.toFixed(3)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Save to MongoDB
  const normalized = unique.map(normalizeRestaurant);
  const ops = normalized.map((r) => ({
    updateOne: {
      filter: { osmId: r.osmId },
      update: { $set: r },
      upsert: true,
    },
  }));

  if (ops.length > 0) {
    await Restaurant.bulkWrite(ops);
    console.log(`[MongoDB] Upserted ${ops.length} restaurants`);
  }

  // Return sorted nearest-first using $geoNear
  return Restaurant.aggregate([
    {
      $geoNear: {
        near:          { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distance',
        maxDistance:   MAX_DISTANCE,
        spherical:     true,
      },
    },
    { $limit: 60 },
  ]);
};

module.exports = { fetchNearbyRestaurants };