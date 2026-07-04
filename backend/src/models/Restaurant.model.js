const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    osmId:  { type: String, unique: true, sparse: true },
    fsqId:  { type: String, unique: true, sparse: true }, // Foursquare ID
    name:   { type: String, required: true, trim: true },
    cuisine: { type: String, default: 'various' },
    address: {
      street:   String,
      city:     String,
      postcode: String,
      full:     String,
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    rating:      { type: Number, default: null, min: 0, max: 5 },
    priceRange:  { type: String, enum: ['$', '$$', '$$$', '$$$$'], default: '$$' },
    phone:       String,
    website:     String,
    openingHours: String,
    isOpen:      { type: Boolean, default: null }, // live open/closed status
    photo:       String,                           // Unsplash photo URL
    viewCount:   { type: Number, default: 0 },     // local page views
    popularity:  { type: Number, default: 0 },     // FSQ total_ratings
    tags:        [String],
    cachedAt:    { type: Date, default: Date.now },
  },
  { timestamps: true }
);

restaurantSchema.index({ location: '2dsphere' });
restaurantSchema.index({ cuisine: 1 });
restaurantSchema.index({ rating: -1 });
restaurantSchema.index({ popularity: -1 });

// Ensure 2dsphere index exists on startup
restaurantSchema.statics.ensureIndexes = async function () {
  await this.collection.createIndex({ location: '2dsphere' });
  console.log('✅ 2dsphere index ensured');
};

module.exports = mongoose.model('Restaurant', restaurantSchema);
