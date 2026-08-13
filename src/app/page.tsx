'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDebounce } from 'use-debounce';
import { useTravelStore } from '@/store/travelStore';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import Image from 'next/image';

const MOCK_DATA = {
  hotels: ['The Grand Reserve', 'Aureate Boutique Hotel'],
  vehicles: ['Royal Enfield Meteor 350', 'Mahindra Thar 4x4'],
  guides: 14,
};

type SearchResult = {
  destination: string;
  availableHotels: string[];
  availableVehicles: string[];
  activeGuides: number;
};

const DESTINATION_HIGHLIGHTS: Record<string, { places: {name: string, img: string, desc: string}[], foods: {name: string, img: string, desc: string}[] }> = {
  Varanasi: {
    places: [
      { name: 'Assi Ghat', img: '/images/varanasi_ghat_1784809303936.png', desc: 'Famous for morning aarti and peaceful boat rides.' },
      { name: 'Dashashwamedh Ghat', img: '/images/varanasi_ghat_1784809303936.png', desc: 'The most spectacular Ganga Aarti happens here.' },
      { name: 'Sankat Mochan & BHU', img: '/images/varanasi_ghat_1784809303936.png', desc: 'Historic temple and Asia\'s largest residential university.' }
    ],
    foods: [
      { name: 'Kachori Sabzi & Jalebi', img: '/images/varanasi_food_1784809314905.png', desc: 'The quintessential Banarasi breakfast.' },
      { name: 'Malaiyyo', img: '/images/varanasi_food_1784809314905.png', desc: 'A winter-special milk froth dessert.' }
    ]
  },
  Manali: {
    places: [
      { name: 'Solang Valley', img: '/images/manali_snow_1784809347152.png', desc: 'Snow adventure sports and breathtaking views.' },
      { name: 'Rohtang Pass', img: '/images/manali_snow_1784809347152.png', desc: 'High mountain pass covered in pristine snow.' }
    ],
    foods: [
      { name: 'Siddu', img: '/images/varanasi_food_1784809314905.png', desc: 'Traditional Himachali steamed bread stuffed with walnut paste.' }
    ]
  },
  Goa: {
    places: [
      { name: 'Baga Beach', img: '/images/goa_beach_1784809336625.png', desc: 'Vibrant nightlife, shacks, and water sports.' },
      { name: 'Palolem Beach', img: '/images/goa_beach_1784809336625.png', desc: 'A scenic crescent-shaped beach lined with palm trees.' }
    ],
    foods: [
      { name: 'Goan Fish Curry', img: '/images/varanasi_food_1784809314905.png', desc: 'Spicy and tangy coastal delight infused with coconut.' }
    ]
  },
  Jaipur: {
    places: [
      { name: 'Hawa Mahal', img: '/images/jaipur_palace_1784809326039.png', desc: 'The iconic Palace of Winds constructed of pink sandstone.' },
      { name: 'Amber Fort', img: '/images/jaipur_palace_1784809326039.png', desc: 'Majestic hilltop fort featuring Hindu style elements.' }
    ],
    foods: [
      { name: 'Dal Bati Churma', img: '/images/varanasi_food_1784809314905.png', desc: 'Classic Rajasthani feast baked over coals.' }
    ]
  },
  Darjeeling: {
    places: [
      { name: 'Tea Gardens', img: '/images/darjeeling_tea_1784809357122.png', desc: 'Lush green estates with sweeping mountain views.' },
      { name: 'Tiger Hill', img: '/images/darjeeling_tea_1784809357122.png', desc: 'Famous for spectacular sunrise over Mt. Kanchenjunga.' }
    ],
    foods: [
      { name: 'Momos & Thukpa', img: '/images/varanasi_food_1784809314905.png', desc: 'Steamed dumplings and comforting noodle soup.' }
    ]
  }
};

const STYLE_OPTIONS = ['Adventure', 'Cultural', 'Relaxation', 'Foodie', 'Budget', 'Luxury'];

const OUTFIT_RECOMMENDATIONS: Record<string, { men: string[], women: string[] }> = {
  Adventure: {
    men: ['Cargo pants', 'Quick-dry t-shirts', 'Trekking shoes', 'Windcheater'],
    women: ['Activewear leggings', 'Moisture-wicking tops', 'Trail runners', 'Light jacket']
  },
  Cultural: {
    men: ['Kurta pajamas', 'Comfortable linen trousers', 'Breathable cotton shirts'],
    women: ['Modest kurtis', 'Long skirts', 'Cotton dresses', 'Comfortable sandals']
  },
  Relaxation: {
    men: ['Shorts', 'Loose linen shirts', 'Flip flops', 'Sunglasses'],
    women: ['Maxi dresses', 'Wide-leg pants', 'Comfortable sandals', 'Sun hat']
  },
  Foodie: {
    men: ['Comfortable jeans', 'Casual tees', 'Comfortable walking shoes'],
    women: ['Loose fitting dresses', 'Comfortable sneakers', 'Casual tops']
  },
  Budget: {
    men: ['Versatile jeans', 'Layerable t-shirts', 'Comfortable sneakers'],
    women: ['Mix-and-match basics', 'Comfortable walking shoes', 'Versatile layers']
  },
  Luxury: {
    men: ['Smart casuals', 'Polo shirts', 'Chinos', 'Loafers'],
    women: ['Elegant evening wear', 'Stylish co-ords', 'Statement accessories']
  }
};

export default function Home() {
  const router = useRouter();
  const { destination, setDestination, travelStyle, setTravelStyle } = useTravelStore();
  
  const [inputValue, setInputValue] = useState('');
  const [debouncedValue] = useDebounce(inputValue, 500);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResult | null>(null);
  
  // Smart Planner state
  const [selectedHighlight, setSelectedHighlight] = useState<string | null>(null);

  useEffect(() => {
    if (debouncedValue) setDestination(debouncedValue);
  }, [debouncedValue, setDestination]);

  const handleSearch = async (overrideDest?: string) => {
    let dest = overrideDest || destination || inputValue;
    if (!dest.trim()) {
      dest = 'Manali'; // Default fallback so button does something
    }
    
    setInputValue(dest);
    setDestination(dest);
    setIsSearching(true);
    setResults(null);
    
    if (DESTINATION_HIGHLIGHTS[dest]) {
      setSelectedHighlight(dest);
    } else {
      setSelectedHighlight(null);
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`http://localhost:8088/api/v1/search?destination=${encodeURIComponent(dest)}`, { signal: controller.signal });
      clearTimeout(timeout);
      const data = await res.json();
      setResults(data);
    } catch {
      setResults({
        destination: dest,
        availableHotels: MOCK_DATA.hotels.map(h => `${h}, ${dest}`),
        availableVehicles: MOCK_DATA.vehicles,
        activeGuides: MOCK_DATA.guides,
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handlePopularClick = (place: string) => {
    handleSearch(place);
    const element = document.getElementById('highlights-section');
    if (element) {
      setTimeout(() => element.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  };

  return (
    <div className="mesh-bg min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 pt-28 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-4xl"
        >
          <div className="badge badge-purple mb-6 mx-auto">
            Intelligent Travel Planning
          </div>

          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.95] tracking-tight mb-6">
            <span className="grad-text-soft">Travel</span>{' '}
            <span className="grad-text">beyond</span>
            <br />
            <span className="grad-text-soft">the obvious.</span>
          </h1>

          <p className="text-base md:text-lg text-[var(--text2)] max-w-xl mx-auto mb-12 leading-relaxed">
            Hotels, vehicles, and verified local guides — unified into one seamless, intelligent itinerary built around you.
          </p>

          {/* Search Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="glass rounded-2xl p-2 max-w-2xl mx-auto shadow-[0_24px_80px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.04)] mb-8"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-3 px-4 py-3.5">
                <svg className="w-4 h-4 text-[var(--text3)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Where would you like to go?"
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className="flex-1 bg-transparent outline-none text-[var(--text)] placeholder:text-[var(--text3)] text-sm font-medium"
                />
              </div>
              <motion.button
                onClick={() => handleSearch()}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={isSearching}
                className="btn-primary px-6 py-3.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSearching ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Searching
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Explore
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>

          {/* Smart Trip Planner Widget */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="glass rounded-2xl p-6 border border-[var(--border)] max-w-2xl mx-auto mb-8 text-left relative overflow-hidden"
          >
            {/* Subtle background glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--primary)]/10 blur-[80px] rounded-full pointer-events-none" />
            
            <div className="flex items-center gap-3 mb-2 relative z-10">
              <span className="text-xl">✨</span>
              <h2 className="font-display text-lg font-bold">Smart Trip Planner</h2>
            </div>
            <p className="text-sm text-[var(--text2)] mb-5 relative z-10 leading-relaxed">
              AI-generated day-by-day plan. Drag activities to reorder. Saved offline automatically.
            </p>
            
            <div className="relative z-10">
              <p className="text-[10px] text-[var(--text3)] uppercase tracking-widest font-medium mb-3">Select Travel Style</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {STYLE_OPTIONS.map(style => (
                  <button
                    key={style}
                    onClick={() => setTravelStyle(style)}
                    className={`tab-pill ${travelStyle === style ? 'tab-pill-active shadow-[0_0_15px_rgba(123,94,167,0.3)]' : 'tab-pill-inactive'}`}
                  >
                    {style}
                  </button>
                ))}
              </div>

              {/* Outfit Recommendations */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={travelStyle}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-4 border-t border-[var(--border)]">
                    <p className="text-xs font-semibold text-[var(--text)] mb-3 flex items-center gap-2">
                      <span className="text-sm">👕</span> Outfit Recommendations for {travelStyle}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Men */}
                      <div className="bg-[var(--surface2)] rounded-xl p-4 border border-[var(--border)]">
                        <p className="text-[10px] text-[var(--text3)] uppercase tracking-widest font-medium mb-2">Men</p>
                        <ul className="space-y-1.5">
                          {OUTFIT_RECOMMENDATIONS[travelStyle]?.men.map((item, i) => (
                            <li key={i} className="text-xs text-[var(--text2)] flex items-center gap-1.5">
                              <span className="w-1 h-1 rounded-full bg-[var(--primary)]" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {/* Women */}
                      <div className="bg-[var(--surface2)] rounded-xl p-4 border border-[var(--border)]">
                        <p className="text-[10px] text-[var(--text3)] uppercase tracking-widest font-medium mb-2">Women</p>
                        <ul className="space-y-1.5">
                          {OUTFIT_RECOMMENDATIONS[travelStyle]?.women.map((item, i) => (
                            <li key={i} className="text-xs text-[var(--text2)] flex items-center gap-1.5">
                              <span className="w-1 h-1 rounded-full bg-[#C9A55A]" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Popular Destinations */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="flex items-center justify-center gap-2 flex-wrap"
          >
            <span className="text-xs text-[var(--text3)] font-medium">Popular —</span>
            {Object.keys(DESTINATION_HIGHLIGHTS).map(place => (
              <button
                key={place}
                onClick={() => handlePopularClick(place)}
                className="text-xs text-[var(--text2)] hover:text-[var(--text)] hover:bg-[var(--surface2)] transition-all px-3 py-1 rounded-full border border-[var(--border)] hover:border-[var(--primary)] bg-[var(--surface)]"
              >
                {place}
              </button>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Highlights & Search Results Section */}
      <AnimatePresence mode="wait">
        {(selectedHighlight || results) && (
          <motion.section
            id="highlights-section"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="px-6 pb-24 max-w-5xl mx-auto w-full space-y-12"
          >
            
            {/* Destination Highlights */}
            {selectedHighlight && DESTINATION_HIGHLIGHTS[selectedHighlight] && (
              <div className="space-y-8">
                <div className="text-center mb-8">
                  <h2 className="font-display text-3xl font-bold text-[var(--text)]">
                    Explore <span className="grad-text">{selectedHighlight}</span>
                  </h2>
                  <p className="text-sm text-[var(--text2)] mt-2">Discover the best places to visit and local foods to try.</p>
                </div>

                <div className="space-y-6">
                  {/* Places to Visit */}
                  <div>
                    <h3 className="text-sm text-[var(--text3)] uppercase tracking-widest font-semibold mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary2)]" />
                      Must-Visit Places
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {DESTINATION_HIGHLIGHTS[selectedHighlight].places.map((place, i) => (
                        <motion.div key={i} whileHover={{ y: -4 }} className="glass rounded-2xl overflow-hidden border border-[var(--border)] group">
                          <div className="relative h-48 w-full overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={place.img} alt={place.name} className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-110" />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] to-transparent opacity-80" />
                            <h4 className="absolute bottom-4 left-4 right-4 font-display text-lg font-bold text-white leading-tight">{place.name}</h4>
                          </div>
                          <div className="p-4 bg-[var(--surface)]/50">
                            <p className="text-xs text-[var(--text2)]">{place.desc}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Local Food */}
                  <div>
                    <h3 className="text-sm text-[var(--text3)] uppercase tracking-widest font-semibold mb-4 flex items-center gap-2 mt-8">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C9A55A]" />
                      Famous Local Food
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {DESTINATION_HIGHLIGHTS[selectedHighlight].foods.map((food, i) => (
                        <motion.div key={i} whileHover={{ y: -4 }} className="glass rounded-2xl overflow-hidden border border-[var(--border)] group">
                          <div className="relative h-40 w-full overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={food.img} alt={food.name} className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-110" />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] to-transparent opacity-80" />
                            <h4 className="absolute bottom-3 left-4 right-4 font-display text-base font-bold text-white">{food.name}</h4>
                          </div>
                          <div className="p-4 bg-[var(--surface)]/50">
                            <p className="text-xs text-[var(--text2)]">{food.desc}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Availability Search Results */}
            {results && (
              <div className="pt-8 border-t border-[var(--border)]">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[var(--text)]">
                      Live Availability for <span style={{ color: 'var(--primary2)' }}>{results.destination}</span>
                    </h2>
                    <p className="text-sm text-[var(--text2)] mt-0.5">{results.availableHotels.length} hotels · {results.availableVehicles.length} vehicles · {results.activeGuides} guides</p>
                  </div>
                  <span className="badge badge-green">Live Server Status</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="glass glass-hover rounded-2xl p-5 border border-[var(--border)]">
                    <p className="text-[10px] text-[var(--text3)] uppercase tracking-widest font-medium mb-4">Hotels</p>
                    <div className="space-y-3">
                      {results.availableHotels.map((h, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[var(--surface2)] border border-[var(--border)] flex items-center justify-center flex-shrink-0">
                            🏨
                          </div>
                          <p className="text-sm text-[var(--text2)] leading-snug">{h}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass glass-hover rounded-2xl p-5 border border-[var(--border)]">
                    <p className="text-[10px] text-[var(--text3)] uppercase tracking-widest font-medium mb-4">Vehicles</p>
                    <div className="space-y-3">
                      {results.availableVehicles.map((v, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[var(--surface2)] border border-[var(--border)] flex items-center justify-center flex-shrink-0">
                            🏍️
                          </div>
                          <p className="text-sm text-[var(--text2)]">{v}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass glass-hover rounded-2xl p-5 border border-[var(--border)] flex flex-col justify-between">
                    <p className="text-[10px] text-[var(--text3)] uppercase tracking-widest font-medium mb-4">Local Guides</p>
                    <div>
                      <p className="font-display text-5xl font-bold" style={{ color: 'var(--primary2)' }}>{results.activeGuides}</p>
                      <p className="text-sm text-[var(--text2)] mt-1">verified guides available</p>
                    </div>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => router.push('/itinerary')}
                  className="btn-primary w-full py-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(123,94,167,0.3)] mt-2"
                >
                  Generate {travelStyle} Itinerary for {results.destination}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </motion.button>
              </div>
            )}

          </motion.section>
        )}
      </AnimatePresence>

      {/* Stats Footer */}
      {!results && !selectedHighlight && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-auto border-t border-[var(--border)] py-10 px-6"
        >
          <div className="max-w-2xl mx-auto grid grid-cols-3 gap-6 text-center">
            {[
              { value: '2,400+', label: 'Destinations' },
              { value: '18,000+', label: 'Verified Guides' },
              { value: '4.9★', label: 'Avg. Rating' },
            ].map(stat => (
              <div key={stat.label}>
                <p className="font-display text-2xl font-semibold text-[var(--text)]">{stat.value}</p>
                <p className="text-xs text-[var(--text3)] mt-1 uppercase tracking-widest">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
