import { Link } from 'react-router-dom';

const FALLBACK_IMAGES = {
  biryani:   'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600',
  pizza:     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600',
  burger:    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
  indian:    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600',
  chinese:   'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600',
  italian:   'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=600',
  coffee:    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600',
  various:   'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600',
};

const getPhoto = (restaurant) => {
  if (restaurant.photo) return restaurant.photo;
  const cuisine = (restaurant.cuisine || 'various').toLowerCase();
  for (const [key, url] of Object.entries(FALLBACK_IMAGES)) {
    if (cuisine.includes(key)) return url;
  }
  return FALLBACK_IMAGES.various;
};

const formatRating = (rating) => {
  if (!rating) return 'N/A';
  return parseFloat(rating).toFixed(1);
};

const formatDistance = (distance) => {
  if (!distance) return null;
  return distance < 1000 ? `${Math.round(distance)}m away` : `${(distance / 1000).toFixed(1)}km away`;
};

const RestaurantCard = ({ restaurant, onFavorite, isFavorited }) => {
  const photo = getPhoto(restaurant);
  const distance = formatDistance(restaurant.distance);

  return (
    <div className="restaurant-card">
      <div className="card-image-wrap">
        <img
          src={photo}
          alt={restaurant.name}
          className="card-image"
          loading="lazy"
          onError={(e) => { e.target.src = FALLBACK_IMAGES.various; }}
        />
        <div className="card-cuisine-badge">{restaurant.cuisine || 'Various'}</div>

        {/* Open / Closed badge */}
        {restaurant.isOpen !== null && restaurant.isOpen !== undefined && (
          <div className={`open-badge ${restaurant.isOpen ? 'open' : 'closed'}`}>
            {restaurant.isOpen ? '● Open' : '● Closed'}
          </div>
        )}

        {onFavorite && (
          <button
            className={`fav-btn ${isFavorited ? 'favorited' : ''}`}
            onClick={(e) => { e.preventDefault(); onFavorite(restaurant._id); }}
            aria-label="Toggle favorite"
          >
            {isFavorited ? '♥' : '♡'}
          </button>
        )}
      </div>

      <div className="card-body">
        <h3 className="card-title">{restaurant.name}</h3>
        <p className="card-address">{restaurant.address?.full || 'Address unavailable'}</p>

        <div className="card-meta">
          <span className="card-rating">
            <span className="star">★</span> {formatRating(restaurant.rating)}
          </span>
          <span className="card-price">{restaurant.priceRange || '$$'}</span>
          {distance && <span className="card-distance">📍 {distance}</span>}
        </div>

        {/* Popularity */}
        {restaurant.popularity > 0 && (
          <p className="card-popularity">
            👥 {restaurant.popularity.toLocaleString()} check-ins
          </p>
        )}

        {restaurant.score !== undefined && (
          <div className="card-score">
            Match score: <strong>{(restaurant.score * 100).toFixed(0)}%</strong>
          </div>
        )}

        <Link to={`/restaurant/${restaurant._id}`} className="card-cta">
          View Details →
        </Link>
      </div>
    </div>
  );
};

export default RestaurantCard;
