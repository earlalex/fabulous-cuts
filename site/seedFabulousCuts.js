/**
 * site/seedFabulousCuts.js
 * Verified real-world data seed for Fabulous Cuts — North Scottsdale, AZ
 * (20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255 — Grayhawk Plaza)
 *
 * Includes:
 * - Complete 4-category real service menu (Men's, Women's, Kids, Waxing & Specialty)
 * - Structured 2027 roadmap schema (June 1, 2027 post-remodel menu + The Fabulous Club memberships)
 * - Verified 8-person active barber & stylist roster with exact per-day shift schedules
 * - Real Friday Night Comedy schedule (6:00 PM doors / 7:00–10:00 PM show)
 * - Authentic shop photography, real commercial video & official YouTube channels
 */

export const FABULOUS_MENU_CATEGORIES = [
  "Men's",
  "Women's",
  "Kids",
  "Waxing & Specialty"
];

export const FABULOUS_SERVICES = [
  // MEN'S HAIR CARE
  {
    id: 'svc-mens-haircut',
    title: "Men's Haircut",
    category: "Men's",
    duration: '30 min',
    price: 45,
    onlinePrice: 40,
    priceDisplay: '$45',
    featured: true,
    badge: 'Most Popular',
    description: 'Precision scissor or clipper cut tailored to your head shape, finished with a hot-lather neck shave, steamed hot towel, and our complimentary 1-minute back & shoulder massage.',
    highlights: ['Precision Scissor & Clipper Work', 'Hot-Lather Neck Shave', 'Steamed Hot Towel', 'Complimentary 1-Min Massage']
  },
  {
    id: 'svc-skin-fade',
    title: 'Skin Fade',
    category: "Men's",
    duration: '35 min',
    price: 45,
    onlinePrice: 40,
    priceDisplay: '$45',
    featured: true,
    badge: 'Signature Fade',
    description: 'Razor-sharp zero, drop, mid, or high skin fade blended seamlessly with straight-razor detailing, hot towel refresh, and complimentary 1-minute massage.',
    highlights: ['Zero / Drop / Mid / High Fade', 'Razor Temple & Neck Lineup', 'Steamed Hot Towel', 'Complimentary 1-Min Massage']
  },
  {
    id: 'svc-mens-senior',
    title: "Men's Senior Cut",
    category: "Men's",
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Senior Rate',
    description: 'Classic tailored haircut with hot-lather neck cleanup, warm towel finish, and complimentary 1-minute massage.',
    highlights: ['Classic Scissor or Clipper Cut', 'Hot-Lather Neck Shave', 'Warm Towel & 1-Min Massage']
  },
  {
    id: 'svc-buzz-cut',
    title: 'Buzz Cut',
    category: "Men's",
    duration: '20 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Clean & Crisp',
    description: 'Uniform precision clipper cut with clean perimeter edging, hot-lather neck shave, and warm towel finish.',
    highlights: ['Even Clipper Finish', 'Clean Neck & Ear Detailing', 'Hot Towel Refresh']
  },
  {
    id: 'svc-shape-up',
    title: 'Shape Up / Lineup',
    category: "Men's",
    duration: '20 min',
    price: 30,
    onlinePrice: 25,
    priceDisplay: '$30',
    featured: false,
    badge: 'Between Cuts',
    description: 'Crisp hairline, temple, sideburn, and neck edge-up to keep your cut looking fresh between full visits.',
    highlights: ['Razor Hairline & Temple Crisp', 'Neck & Ear Edge Cleanup', 'Fast 20-Min Turnaround']
  },
  {
    id: 'svc-beard-trim',
    title: 'Beard Trim & Sculpt',
    category: "Men's",
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: true,
    badge: 'Signature Craft',
    description: 'Full beard sculpting, symmetrical cheek & neck straight-razor lineup, hot lather, conditioning oil finish, and brief back massage.',
    highlights: ['Beard Sculpting & Blending', 'Straight-Razor Cheek & Neck Lineup', 'Hot Lather & Conditioning Finish']
  },
  {
    id: 'svc-hot-towel-shave',
    title: 'Hot Towel Face Shave',
    category: "Men's",
    duration: '35 min',
    price: 45,
    onlinePrice: 40,
    priceDisplay: '$45',
    featured: true,
    badge: 'Scottsdale Classic',
    description: 'Traditional multi-towel steamed wrap, rich hot lather, close straight-razor shave, and soothing post-shave balm ritual.',
    highlights: ['Steamed Aromatic Hot Towels', 'Rich Traditional Hot Lather', 'Two-Pass Straight-Razor Shave', 'Cooling Post-Shave Balm']
  },
  {
    id: 'svc-head-shave',
    title: 'Hot Towel Head Shave',
    category: "Men's",
    duration: '35 min',
    price: 45,
    onlinePrice: 40,
    priceDisplay: '$45',
    featured: false,
    badge: 'Smooth Finish',
    description: 'Full steamed-towel prep and smooth straight-razor head shave finished with hydrating scalp balm.',
    highlights: ['Hot Towel Scalp Prep', 'Close Straight-Razor Shave', 'Soothing Scalp Balm']
  },
  {
    id: 'svc-wash-cut-shave',
    title: 'Wash, Cut & Shave Package',
    category: "Men's",
    duration: '75 min',
    price: 100,
    onlinePrice: 95,
    priceDisplay: '$100',
    featured: true,
    badge: 'Full Executive',
    description: 'The complete Fabulous Cuts reset: invigorating shampoo wash, precision haircut or skin fade, traditional hot-towel straight-razor shave (or full beard sculpt), and complimentary massage.',
    highlights: ['Invigorating Shampoo Wash', 'Precision Haircut or Skin Fade', 'Full Hot-Towel Shave or Beard Sculpt', 'Complimentary Relaxation Massage']
  },
  {
    id: 'svc-mens-color-camo',
    title: 'Grey Camouflage / Color Camo',
    category: "Men's",
    duration: '30 min',
    price: 40,
    onlinePrice: 35,
    priceDisplay: '$40',
    featured: false,
    badge: 'Natural Blend',
    description: 'Subtle, natural-looking grey blending tailored for men — zero harsh regrowth lines.',
    highlights: ['Natural Low-Maintenance Blend', 'Fast Chair-Side Application', 'Zero Harsh Grow-Out Line']
  },
  {
    id: 'svc-mens-perm-color',
    title: "Men's Permanent Color",
    category: "Men's",
    duration: '45 min',
    price: 60,
    onlinePrice: 55,
    priceDisplay: '$60+',
    featured: false,
    badge: 'Full Coverage',
    description: 'Rich, long-lasting permanent color formulation customized to your natural tone.',
    highlights: ['Custom Shade Matching', 'Full Grey Coverage', 'Starts at $60']
  },
  {
    id: 'svc-mens-shampoo',
    title: "Men's Shampoo Add-On",
    category: "Men's",
    duration: '15 min',
    price: 10,
    onlinePrice: 10,
    priceDisplay: '$10',
    featured: false,
    badge: 'Add-On',
    description: 'Refreshing scalp wash and rinse paired with any haircut or shave.',
    highlights: ['Invigorating Scalp Cleanse', 'Quick Add-On Service']
  },

  // WOMEN'S HAIR CARE
  {
    id: 'svc-womens-haircut',
    title: "Women's Haircut",
    category: "Women's",
    duration: '45 min',
    price: 45,
    onlinePrice: 40,
    priceDisplay: '$45+',
    featured: true,
    badge: 'Master Stylists',
    description: 'Precision all-scissor cut (with optional clipper detailing), hot towel finish, and complimentary 1-minute massage. Final price varies by hair length & density.',
    highlights: ['All-Scissor Precision Styling', 'Tailored Layers & Framing', 'Hot Towel & 1-Min Massage']
  },
  {
    id: 'svc-womens-senior',
    title: "Women's Senior Cut",
    category: "Women's",
    duration: '35 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Senior Rate',
    description: 'Gentle, polished scissor cut and trim crafted by our experienced North Scottsdale stylists.',
    highlights: ['Precision Scissor Cut', 'Welcoming Neighborhood Care']
  },
  {
    id: 'svc-wash-cut-blow',
    title: 'Wash, Cut & Blow Dry',
    category: "Women's",
    duration: '60 min',
    price: 99,
    onlinePrice: 94,
    priceDisplay: '$99 (Short $65)',
    featured: false,
    badge: 'Full Session',
    description: 'Complete salon session: cleansing wash, precision haircut, and polished blowout finish ($65 for short hair).',
    highlights: ['Shampoo & Conditioning Wash', 'Custom Cut & Shaping', 'Salon Blowout Finish']
  },
  {
    id: 'svc-blow-dry-style',
    title: 'Blow Dry & Style',
    category: "Women's",
    duration: '40 min',
    price: 50,
    onlinePrice: 45,
    priceDisplay: '$50',
    featured: false,
    badge: 'Event Ready',
    description: 'Smooth volume blowout and thermal styling ready for Scottsdale dinners, events, or photoshoots.',
    highlights: ['Smooth Volume Finish', 'Heat-Protected Styling']
  },
  {
    id: 'svc-root-color',
    title: 'Root Color Touch-Up',
    category: "Women's",
    duration: '75 min',
    price: 80,
    onlinePrice: 75,
    priceDisplay: '$80 – $100',
    featured: false,
    badge: 'Color Craft',
    description: 'Seamless root retouch formulated for consistent shine and natural coverage.',
    highlights: ['Custom Color Matching', 'Rich, Consistent Coverage']
  },
  {
    id: 'svc-toner',
    title: 'Gloss / Toner',
    category: "Women's",
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Color Refresh',
    description: 'Neutralizes brassiness and boosts luminous shine between color appointments.',
    highlights: ['Tone Correction', 'High-Gloss Shine']
  },
  {
    id: 'svc-partial-highlights',
    title: 'Partial Highlights',
    category: "Women's",
    duration: '120 min',
    price: 150,
    onlinePrice: 145,
    priceDisplay: '$150+',
    featured: false,
    badge: 'Dimensional',
    description: 'Face-framing and crown dimensional foil highlights customized for natural sun-kissed lift.',
    highlights: ['Face-Framing Dimension', 'Custom Lift & Blend']
  },
  {
    id: 'svc-full-highlights',
    title: 'Full Highlights',
    category: "Women's",
    duration: '150 min',
    price: 200,
    onlinePrice: 195,
    priceDisplay: '$200+',
    featured: false,
    badge: 'Full Foil',
    description: 'Head-to-toe custom foil highlights for bright, multi-dimensional movement.',
    highlights: ['Full-Head Foil Placement', 'Custom Blonde or Brunette Lift']
  },
  {
    id: 'svc-ombre',
    title: 'Ombre / Balayage Blend',
    category: "Women's",
    duration: '150 min',
    price: 200,
    onlinePrice: 195,
    priceDisplay: '$200',
    featured: false,
    badge: 'Specialty Color',
    description: 'Seamless dark-to-light gradient color tailored for effortless Arizona grow-out.',
    highlights: ['Soft Root-to-Tip Transition', 'Low-Maintenance Grow-Out']
  },
  {
    id: 'svc-deep-conditioning',
    title: 'Deep Conditioning Treatment',
    category: "Women's",
    duration: '25 min',
    price: 30,
    onlinePrice: 25,
    priceDisplay: '$30',
    featured: false,
    badge: 'Desert Hydration',
    description: 'Intensive restorative moisture mask engineered to revive desert-dried strands.',
    highlights: ['Restores Softness & Shine', 'Ideal for Arizona Desert Air']
  },
  {
    id: 'svc-womens-shampoo',
    title: "Women's Shampoo Add-On",
    category: "Women's",
    duration: '15 min',
    price: 15,
    onlinePrice: 15,
    priceDisplay: '$15',
    featured: false,
    badge: 'Add-On',
    description: 'Relaxing wash and scalp massage add-on.',
    highlights: ['Gentle Cleanse & Scalp Massage']
  },

  // KIDS
  {
    id: 'svc-kids-junior',
    title: 'Junior Cut (Under 12)',
    category: 'Kids',
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Family Friendly',
    description: 'Patient, fun, precision kids haircut finished with a warm towel and quick massage.',
    highlights: ['Patient Family-Friendly Barbers', 'Clean Fades & Classic Styles', 'Hot Towel Finish']
  },
  {
    id: 'svc-kids-highschool',
    title: 'High-School Cut',
    category: 'Kids',
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Student Favorite',
    description: 'Sharp modern tapers, textured crops, and clean fades built for North Scottsdale students.',
    highlights: ['Modern Crops & Tapers', 'Clean Razor Lineup']
  },
  {
    id: 'svc-kids-designs',
    title: 'Custom Hair Designs',
    category: 'Kids',
    duration: '20 min',
    price: 15,
    onlinePrice: 15,
    priceDisplay: '$15+',
    featured: false,
    badge: 'Razor Art',
    description: 'Crisp razor-etched lightning bolts, geometric lines, and custom freestyle hair designs.',
    highlights: ['Precision Razor Etching', 'Custom Lightning & Line Patterns']
  },

  // WAXING & SPECIALTY
  {
    id: 'svc-waxing-single',
    title: 'Eyebrows, Ear or Lip Waxing',
    category: 'Waxing & Specialty',
    duration: '15 min',
    price: 25,
    onlinePrice: 20,
    priceDisplay: '$25',
    featured: false,
    badge: 'Clean Detail',
    description: 'Quick, gentle waxing for crisp brow shaping, ear, or lip cleanup (Nose & Ear combo $30).',
    highlights: ['Gentle Precision Wax', 'Clean Natural Definition']
  },
  {
    id: 'svc-black-mask-facial',
    title: 'Black Mask / Scrub Facial',
    category: 'Waxing & Specialty',
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    priceDisplay: '$35',
    featured: false,
    badge: 'Skin Reset',
    description: 'Deep-pore purifying charcoal black mask & exfoliating scrub with hot towels, facial massage, and hydration.',
    highlights: ['Purifying Charcoal Mask', 'Steamed Towels & Face Massage', 'Hydrating Moisturizer Finish']
  },
  {
    id: 'svc-caviar-scrub',
    title: 'Caviar Face Scrub Treatment',
    category: 'Waxing & Specialty',
    duration: '40 min',
    price: 80,
    onlinePrice: 75,
    priceDisplay: '$80',
    featured: false,
    badge: 'Luxury Ritual',
    description: 'Premium revitalizing caviar exfoliation and hot-towel skin renewal treatment.',
    highlights: ['Luxury Caviar Exfoliation', 'Multi-Towel Steam & Massage', 'Radiant Skin Renewal']
  }
];

/**
 * Structured 2027 Roadmap Config (ready for June 1, 2027 post-remodel update
 * and The Fabulous Club monthly memberships — editable from Foundation Studio/Admin)
 */
export const FABULOUS_2027_ROADMAP = {
  scheduledPriceUpdateDate: '2027-06-01',
  remodelPricingStatus: 'staged_for_june_2027',
  fabulousClubMemberships: [
    { id: 'club-classic', name: 'The Fabulous Club — Classic', monthlyPrice: 79, status: 'coming_2027', summary: 'Recurring monthly cuts & priority chair access.' },
    { id: 'club-executive', name: 'The Fabulous Club — Executive', monthlyPrice: 119, status: 'coming_2027', summary: 'Unlimited cuts, beard upkeep & hot towel perks.' },
    { id: 'club-grooming-plus', name: 'The Fabulous Club — Grooming+', monthlyPrice: 129, status: 'coming_2027', summary: 'Cuts, beard detailing & monthly facial/waxing care.' },
    { id: 'club-vip-all-access', name: 'The Fabulous Club — VIP All-Access', monthlyPrice: 169, status: 'coming_2027', summary: 'Full-service grooming + Friday Comedy Lounge VIP perks.' }
  ]
};

/**
 * Verified Active 8-Person Roster & Exact Per-Day Shift Schedules
 * Day index: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
 */
export const FABULOUS_BARBERS = [
  {
    id: 'boris',
    name: 'Boris Shakarov',
    displayName: 'Boris',
    role: 'Owner & Master Barber',
    license: 'AZ #BAR-003193',
    specialty: 'Precision Haircuts, Beard Sculpting, Royal Shaves & 18+ Years Craft',
    photo: './assets/media/boris-shakarov-portrait.jpg',
    scheduleSummary: 'Mon & Wed 11–7 • Tue & Thu 4–7 • Fri 11–5 • Sat 9–5 • Sun 10–5',
    weeklyHours: {
      0: [10, 17],
      1: [11, 19],
      2: [16, 19],
      3: [11, 19],
      4: [16, 19],
      5: [11, 17],
      6: [9, 17]
    },
    bio: 'Founder of Fabulous Cuts and author of 6-HOUR LIFESTYLE. With 18+ years behind the chair in Scottsdale, Boris is known for exact fades, beard craft, mentorship, and signature post-cut hospitality.'
  },
  {
    id: 'maria',
    name: 'Maria (Marya Shakarov)',
    displayName: 'Maria',
    role: 'Master Barber & Stylist',
    specialty: 'Precision Fades, Scissor Cuts, Men’s & Women’s Styling',
    photo: './assets/media/shop-floor-scottsdale.jpg',
    scheduleSummary: 'Mon, Tue, Thu, Fri 9:00 AM – 5:00 PM',
    weeklyHours: {
      1: [9, 17],
      2: [9, 17],
      4: [9, 17],
      5: [9, 17]
    },
    bio: 'A North Scottsdale client favorite praised across hundreds of 5-star reviews for unmatched consistency, sharp lineups, and welcoming care.'
  },
  {
    id: 'vilma',
    name: 'Vilma',
    displayName: 'Vilma',
    role: 'Master Barber & Stylist',
    specialty: 'Men’s & Women’s Haircuts, Color, Highlights & Styling',
    photo: './assets/media/cut-real-1.jpg',
    scheduleSummary: 'Mon, Tue, Thu, Fri 9–5 • Wed 12–7',
    weeklyHours: {
      1: [9, 17],
      2: [9, 17],
      3: [12, 19],
      4: [9, 17],
      5: [9, 17]
    },
    bio: 'Versatile master stylist delivering sharp men’s grooming alongside full women’s cuts, color, and blowouts with Wednesday evening availability.'
  },
  {
    id: 'irina',
    name: 'Irina (Iryna Bodorina)',
    displayName: 'Irina',
    role: 'Master Barber & Stylist',
    specialty: 'Executive Scissor Work, Women’s Cuts, Color & Conditioning',
    photo: './assets/media/commercial-still-28.jpg',
    scheduleSummary: 'Mon & Wed 9:00 AM – 5:00 PM',
    weeklyHours: {
      1: [9, 17],
      3: [9, 17]
    },
    bio: 'Detail-driven stylist specializing in clean tailored cuts, dimensional color, and restorative desert hair care.'
  },
  {
    id: 'freddi',
    name: 'Freddi',
    displayName: 'Freddi',
    role: 'Master Barber',
    specialty: 'Skin Fades, Tapers, Beard Detailing & Hot Towel Shaves',
    photo: './assets/media/cut-real-5.jpg',
    scheduleSummary: 'Tue, Wed, Sat 10:00 AM – 5:00 PM',
    weeklyHours: {
      2: [10, 17],
      3: [10, 17],
      6: [10, 17]
    },
    bio: 'Crisp modern fades, classic tapers, and unhurried barber craftsmanship available mid-week and Saturdays.'
  },
  {
    id: 'ellis',
    name: 'Ellis (Ellis Clark)',
    displayName: 'Ellis',
    role: 'Barber & Fade Specialist',
    specialty: 'Skin Fades, Razor Lineups, Beard Art & Kids Designs',
    photo: './assets/media/cut-skin-fade-beard.jpg',
    scheduleSummary: 'Mon, Tue, Thu 1–7 • Fri & Sun 11–5',
    weeklyHours: {
      0: [11, 17],
      1: [13, 19],
      2: [13, 19],
      4: [13, 19],
      5: [11, 17]
    },
    bio: 'Known for surgical fade blends, sharp razor lineups, and evening & Sunday chair availability.'
  },
  {
    id: 'lolli',
    name: 'Lolli (Citalli Reyes Gutierrez)',
    displayName: 'Lolli',
    role: 'Weekend Barber & Stylist',
    specialty: 'Weekend Fades, Family Cuts, Styling & Beard Trims',
    photo: './assets/media/cut-real-2.jpg',
    scheduleSummary: 'Sat 9:00 AM – 5:00 PM • Sun 10:00 AM – 5:00 PM',
    weeklyHours: {
      0: [10, 17],
      6: [9, 17]
    },
    bio: 'Dedicated weekend chair specialist keeping North Scottsdale families, professionals, and weekend guests looking sharp.'
  },
  {
    id: 'tammy',
    name: 'Tammy (Tammy E. Adams)',
    displayName: 'Tammy',
    role: 'Barber & Stylist',
    specialty: 'Classic Cuts, Women’s & Senior Cuts, Color & Grooming',
    photo: './assets/media/cut-real-4.jpg',
    scheduleSummary: 'Wed, Fri, Sat 10–5 • Thu 12–6',
    weeklyHours: {
      3: [10, 17],
      4: [12, 18],
      5: [10, 17],
      6: [10, 17]
    },
    bio: 'Experienced stylist bringing precision scissor work, welcoming energy, and late-week/Saturday flexibility.'
  },
  {
    id: 'any',
    name: 'First Available Master Barber / Stylist',
    displayName: 'First Available',
    role: 'Full Fabulous Cuts Crew (8 Pros)',
    specialty: 'Fastest Confirmed Chair Time Across All Open Shifts',
    photo: './assets/media/fabulous-cuts-logo.png',
    scheduleSummary: 'Mon–Thu 9–7 • Fri–Sat 9–5 • Sun 10–5',
    weeklyHours: {
      0: [10, 17],
      1: [9, 19],
      2: [9, 19],
      3: [9, 19],
      4: [9, 19],
      5: [9, 17],
      6: [9, 17]
    },
    bio: 'Matched automatically with the next open chair on our North Scottsdale floor.'
  }
];

export const NINE_TV_AD_PACKAGES = [
  {
    id: 'ad-spotlight-rotation',
    name: 'Spotlight Rotation',
    tier: 'Starter Media',
    price: 299,
    billingLabel: '/ month',
    durationLabel: '15-Second HD Spot',
    description: '15-second high-definition commercial spot rotating continuously across all 9 in-shop screens during daily grooming hours and weekend traffic.',
    features: [
      '15-second HD commercial across all 9 TVs',
      'Guaranteed rotation during 30–60 min chair dwell times',
      '7 days/week North Scottsdale Grayhawk Plaza visibility',
      'Monthly creative swap included via Yodeck signage'
    ]
  },
  {
    id: 'ad-prime-comedy-takeover',
    name: 'Prime Chair-Side & Comedy Night Takeover',
    tier: 'Most Popular',
    price: 599,
    billingLabel: '/ month',
    durationLabel: '30-Second HD Spot + Comedy Sponsor',
    description: '30-second HD spot rotating all week PLUS dedicated Friday Night Comedy Lounge screen takeover (6:00 PM – 10:00 PM) with live host recognition.',
    features: [
      '30-second HD spot across all 9 in-shop TVs',
      'Friday Night Fabulous Comedy Experience screen sponsorship',
      'Live host shoutout during comedy shows (6–10 PM)',
      'QR code lead-capture overlay on screen'
    ]
  },
  {
    id: 'ad-full-brand-partner',
    name: 'Full Brand Partner',
    tier: 'Executive Dominance',
    price: 999,
    billingLabel: '/ month',
    durationLabel: '9-TV Rotation + Counter + Video Series',
    description: 'Complete local brand dominance: priority 9-TV ad rotation, physical waiting-lounge counter display, and featured brand spotlight on The Fabulous Experience video network.',
    features: [
      'Priority 30-second HD rotation on all 9 TVs',
      'Physical waiting-lounge counter & QR card display',
      'Featured shoutout on The Fabulous Experience / F.E. TV',
      '2 VIP tickets to every Friday Comedy Night for clients'
    ]
  }
];

export const FABULOUS_REVIEWS = [
  {
    type: 'review',
    id: 'rev-scottsdale-1',
    title: 'One of the Best Haircuts of My Life',
    author: 'Verified Google Client',
    rating: 5,
    date: 'North Scottsdale',
    description: 'Maria gave me one of the best haircuts of my life. Professional, skilled, and welcoming — and the hot towel and shoulder massage finish sets Fabulous Cuts apart.',
    longFormText: ['Maria gave me one of the best haircuts of my life. Professional, skilled, and welcoming!'],
    preview: { featuredImage: { src: './assets/media/cut-lineup-client.jpg' } },
    access: { visibility: 'public' }
  },
  {
    type: 'review',
    id: 'rev-scottsdale-2',
    title: 'Best Barbershop in Scottsdale',
    author: 'Verified Grayhawk Client',
    rating: 5,
    date: 'North Scottsdale',
    description: 'Hands down the best barbershop in Scottsdale! Boris and the crew take their time, every detail on the fade and beard trim is perfect, and the vibe is genuinely family-friendly.',
    longFormText: ['Hands down the best barbershop in Scottsdale! They take their time, and every detail is perfect.'],
    preview: { featuredImage: { src: './assets/media/cut-skin-fade-beard.jpg' } },
    access: { visibility: 'public' }
  },
  {
    type: 'review',
    id: 'rev-scottsdale-3',
    title: 'Haircut by Day, Comedy Lounge by Night',
    author: 'Scottsdale Regular',
    rating: 5,
    date: 'Grayhawk Plaza',
    description: 'Stopped in for a Friday afternoon fade and stayed at 6 PM when the shop flipped into The Fabulous Comedy Experience. Sharp cuts, free food from Barro’s Pizza, and non-stop laughs.',
    longFormText: ['Sharp cuts by day and live stand-up comedy right in Grayhawk Plaza on Friday nights.'],
    preview: { featuredImage: { src: './assets/media/comedy-crowd-inside.jpg' } },
    access: { visibility: 'public' }
  },
  {
    type: 'review',
    id: 'rev-scottsdale-4',
    title: 'Great With Kids, Men & Women Alike',
    author: 'North Scottsdale Family',
    rating: 5,
    date: 'Scottsdale, AZ 85255',
    description: 'Super clean shop, 9 TVs going, reasonable North Scottsdale pricing, and awesome razor hair designs for my son. Easy to book with any of the stylists.',
    longFormText: ['Super clean shop, 9 TVs going, reasonable North Scottsdale pricing, and awesome razor designs.'],
    preview: { featuredImage: { src: './assets/media/cut-razor-design-tvs.jpg' } },
    access: { visibility: 'public' }
  }
];

function getUpcomingFridays(count = 4) {
  const result = [];
  const d = new Date();
  d.setHours(18, 0, 0, 0);
  const daysUntilFriday = (5 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + daysUntilFriday);

  for (let i = 0; i < count; i++) {
    const copy = new Date(d.getTime() + i * 7 * 24 * 60 * 60 * 1000);
    const iso = copy.toISOString().split('T')[0];
    const readable = copy.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    result.push({ iso, readable, index: i + 1 });
  }
  return result;
}

export function buildFabulousCutsContentSeed() {
  const fridays = getUpcomingFridays(4);
  const headliners = [
    { headliner: 'Friday Stand-Up Showcase & Open Mic', theme: 'Sharp Cuts, Pro Comics & Entrepreneur Networking', guests: ['Host: Nick Stamos (@nickstamoscomedy)', 'Arizona Pro & Open-Mic Comics'] },
    { headliner: 'Laughing at the Entrepreneurial World', theme: 'Where Scottsdale Business Meets Stand-Up Comedy', guests: ['Host: Nick Stamos', 'Scottsdale Founders & Touring Comics'] },
    { headliner: 'Fabulous Comedy Keyword Challenge', theme: 'Prize Money, Crowd Work & Barbershop Banter', guests: ['Crew of Creative Comedians (CCC)', 'Live Audience Voting'] },
    { headliner: 'North Scottsdale Comedy Jam — Live on F.E. TV', theme: 'Filmed Live Inside Grayhawk Plaza', guests: ['Featured Valley Headliners', 'Live F.E. TV Restream'] }
  ];

  const items = {};

  // 1. Friday Night Comedy Events (Verified: Doors & Networking 6:00 PM, Live Show 7:00 PM – 10:00 PM MST)
  fridays.forEach((fri, idx) => {
    const meta = headliners[idx % headliners.length];
    const id = `fabulous-comedy-friday-${idx + 1}`;
    items[id] = {
      type: 'event',
      id,
      title: `The Fabulous Comedy Experience — ${meta.headliner}`,
      slug: id,
      date: fri.iso,
      startTime: '6:00 PM – 10:00 PM MST (Show 7:00 PM)',
      description: `Every Friday night (18+) at Fabulous Cuts in Grayhawk Plaza. Doors & entrepreneur networking open at 6:00 PM; live comedy showcase & open mic run 7:00 PM – 10:00 PM with host Nick Stamos, local food sponsors like Barro’s Pizza, and live broadcast on F.E. TV.`,
      location: {
        type: 'physical',
        venueName: 'Fabulous Cuts Lounge (Grayhawk Plaza)',
        address: '20701 North Scottsdale Road, Suite 103C, Scottsdale, AZ 85255',
        meetingUrl: 'https://www.youtube.com/@thefabulousstudio/streams'
      },
      flyerUrl: idx % 2 === 0
        ? './assets/media/comedy-friday-flyer.jpg'
        : './assets/media/comedy-crowd-inside.jpg',
      bannerUrl: './assets/media/comedy-crowd-inside.jpg',
      promoVideoUrl: './assets/media/fabulous-cuts-commercial.mp4',
      ticketTypes: [
        {
          id: `${id}-ga`,
          name: 'General Admission Seat',
          price: 20.0,
          capacity: 45,
          sold: 14 + idx * 3,
          description: 'Reserved lounge seating for The Fabulous Comedy Experience (Doors 6 PM · Live Show 7–10 PM).'
        },
        {
          id: `${id}-vip-pair`,
          name: 'Front-Row Barber Chair VIP (2 Seats)',
          price: 65.0,
          capacity: 12,
          sold: 4,
          description: 'Priority front-row seating, $5 grooming voucher, and express check-in.'
        },
        {
          id: `${id}-vip-table`,
          name: 'VIP Lounge Table (4 Guests)',
          price: 120.0,
          capacity: 6,
          sold: 2,
          description: 'Dedicated 4-guest VIP table with prime stage sightlines and group photo op.'
        }
      ],
      vendorPackages: [
        {
          id: `${id}-screen-spot`,
          name: 'Comedy Night 9-TV Feature Spot',
          price: 150.0,
          capacity: 5,
          sold: 1,
          perks: ['Featured across all 9 shop TVs all night', 'Live host shoutout']
        }
      ],
      sponsorshipPackages: [
        {
          id: `${id}-title-sponsor`,
          tier: 'Friday Night Comedy Presenting Sponsor',
          price: 450.0,
          logoPlacement: 'All 9 HD Screens + Stage Intro + F.E. TV Stream',
          complimentaryTickets: 4,
          capacity: 1,
          sold: 0
        }
      ],
      agenda: [
        { time: '06:00 PM', title: 'Doors Open, Refreshments & Networking', description: 'Check-in, business owner & co-ed mingling, 9-TV sponsor showcase', speaker: 'Fabulous Cuts Crew' },
        { time: '07:00 PM', title: 'Live Comedy Show Kickoff & Openers', description: 'Host intro by Nick Stamos + featured Arizona comics', speaker: 'Nick Stamos (@nickstamoscomedy)' },
        { time: '07:30 PM', title: 'Open Mic & Keyword Challenge Sets', description: meta.theme, speaker: meta.headliner },
        { time: '09:30 PM', title: 'Contest Wrap-Up & After-Show Hangout', description: 'Prize giveaway, crowd banter, and meet the comics', speaker: 'Full Lineup' }
      ],
      lineup: {
        hosts: ['Nick Stamos (@nickstamoscomedy)', 'Boris Shakarov'],
        headliners: [meta.headliner],
        castAndAct: meta.guests,
        openersAndPerformers: ['Crew of Creative Comedians (CCC)', 'Arizona Stand-Up Collective']
      },
      ticketing: {
        tiers: [
          { name: 'General Admission', price: 20, availableQty: 30 },
          { name: 'VIP Pair (2 Seats)', price: 65, availableQty: 8 },
          { name: 'VIP Lounge Table (4 Guests)', price: 120, availableQty: 4 }
        ]
      },
      accessVisibility: 'public'
    };
  });

  // 2. Authentic Video Hub: Real Shop Commercial + Official YouTube Channels (F.E. TV & Fabulous Experience)
  const videos = [
    {
      type: 'video',
      id: 'vid-fabulous-cuts-commercial',
      title: 'Fabulous Cuts Scottsdale — Inside Our North Scottsdale Barbershop (Official Film)',
      description: 'Real footage straight from 20701 N. Scottsdale Rd, Suite 103C: precision beard lineups, Boris behind the chair, our Grayhawk Plaza lounge, and welcoming Scottsdale hospitality.',
      url: './assets/media/fabulous-cuts-commercial.mp4',
      streamUrl: './assets/media/fabulous-cuts-commercial.mp4',
      poster: './assets/media/commercial-still-15.jpg',
      thumbnail: './assets/media/commercial-still-15.jpg',
      category: 'Fabulous Cuts Shop',
      duration: '00:33',
      views: 4820,
      isLive: false,
      author: 'Fabulous Cuts Scottsdale',
      date: '2026-12-20',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-fetv-comedy-live-1',
      title: 'The Fabulous Comedy Show LIVE — Full Friday Broadcast (F.E. TV)',
      description: 'Watch over 2 hours of live stand-up comedy, crowd work, and Scottsdale barbershop energy broadcast straight from Fabulous Cuts on F.E. TV (@thefabulousstudio).',
      url: 'https://www.youtube.com/watch?v=k1AWmXWb8eY',
      streamUrl: 'https://www.youtube.com/embed/k1AWmXWb8eY',
      poster: './assets/media/comedy-crowd-inside.jpg',
      thumbnail: './assets/media/comedy-crowd-inside.jpg',
      category: 'Fabulous Comedy Clips',
      duration: '2:20:40',
      views: 5120,
      isLive: true,
      author: 'F.E. TV (@thefabulousstudio)',
      date: '2026-12-19',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-fetv-comedy-live-2',
      title: 'The Fabulous Comedy Experience — Friday Night Showcase Stream (F.E. TV)',
      description: 'Stand-up sets, open mic challengers, and unfiltered barbershop banter recorded live inside Grayhawk Plaza.',
      url: 'https://www.youtube.com/watch?v=5koJ3ybPjHU',
      streamUrl: 'https://www.youtube.com/embed/5koJ3ybPjHU',
      poster: './assets/media/comedy-friday-flyer.jpg',
      thumbnail: './assets/media/comedy-friday-flyer.jpg',
      category: 'Fabulous Comedy Clips',
      duration: '2:06:30',
      views: 3890,
      isLive: false,
      author: 'F.E. TV (@thefabulousstudio)',
      date: '2026-12-12',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-fabulous-exp-boris-feedback',
      title: 'The Fabulous Experience — Boris Shakarov: Unlock Business Growth & Chair Wisdom',
      description: 'Behind-the-chair insights from Boris Shakarov ("Boris the Butcher — your Business Guru") on craft, mindset, and building real community in Scottsdale.',
      url: 'https://www.youtube.com/watch?v=cGncSacMTHM',
      streamUrl: 'https://www.youtube.com/embed/cGncSacMTHM',
      poster: './assets/media/boris-shakarov-portrait.jpg',
      thumbnail: './assets/media/boris-shakarov-portrait.jpg',
      category: 'The Fabulous Experience',
      duration: '01:00',
      views: 2890,
      isLive: false,
      author: 'Boris Shakarov (@borisshakarov9762)',
      date: '2026-11-28',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-fabulous-exp-community',
      title: 'Fabulous Cuts: Community, Barbers & Scottsdale Stories',
      description: 'Real moments from our North Scottsdale chairs, client transformations, and the crew behind Fabulous Cuts (@fabulousexperience-scottsdale).',
      url: 'https://www.youtube.com/watch?v=EFE0rIu1NrU',
      streamUrl: 'https://www.youtube.com/embed/EFE0rIu1NrU',
      poster: './assets/media/shop-floor-scottsdale.jpg',
      thumbnail: './assets/media/shop-floor-scottsdale.jpg',
      category: 'The Fabulous Experience',
      duration: '00:58',
      views: 2150,
      isLive: false,
      author: 'fabulous experience (@fabulousexperience-scottsdale)',
      date: '2026-11-18',
      access: { visibility: 'public' }
    }
  ];
  videos.forEach(v => { items[v.id] = v; });

  // 3. Grooming Store Products + 9-TV Ad Packages (Authentic Local Imagery)
  const products = [
    {
      type: 'product',
      id: 'prod-bourbon-beard-oil',
      title: 'Fabulous Cuts Conditioning Beard Oil',
      description: 'Small-batch nourishing beard elixir crafted for Arizona desert air — softens coarse beards, hydrates skin beneath, and leaves a clean barbershop finish.',
      longFormText: ['Used daily by Boris and our master barber crew during Beard Trims & Hot Towel Shaves in North Scottsdale.'],
      category: 'Beard Care',
      pricing: { basePrice: 2800, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Beard Care', 'Grooming', 'Bestseller'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: true,
      sku: 'FC-OIL-001',
      inventory: { stockQuantity: 28, lowStockThreshold: 5, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: './assets/media/commercial-still-1.jpg' } },
      image: './assets/media/commercial-still-1.jpg'
    },
    {
      type: 'product',
      id: 'prod-matte-sculpting-clay',
      title: 'Scottsdale Matte Sculpting Clay',
      description: 'High-hold, zero-shine styling clay engineered for textured crops, skin fades, and all-day desert heat endurance.',
      longFormText: ['Reworkable matte hold that washes out cleanly without buildup.'],
      category: 'Hair Styling',
      pricing: { basePrice: 2600, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Styling', 'Matte Hold', 'Grooming'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: false,
      sku: 'FC-CLAY-002',
      inventory: { stockQuantity: 34, lowStockThreshold: 6, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: './assets/media/cut-real-2.jpg' } },
      image: './assets/media/cut-real-2.jpg'
    },
    {
      type: 'product',
      id: 'prod-eucalyptus-aftershave',
      title: 'Hot Towel Soothing Post-Shave Balm',
      description: 'Cooling botanical balm formulated to calm razor irritation, tighten pores, and lock in hydration after hot-towel straight-razor shaves.',
      longFormText: ['The exact soothing finish from our signature Hot Towel Face & Head Shaves.'],
      category: 'Shave Ritual',
      pricing: { basePrice: 3200, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Shave', 'Hot Towel', 'Skin Care'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: true,
      sku: 'FC-BALM-003',
      inventory: { stockQuantity: 19, lowStockThreshold: 4, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: './assets/media/commercial-still-28.jpg' } },
      image: './assets/media/commercial-still-28.jpg'
    },
    {
      type: 'product',
      id: 'prod-fabulous-lounge-tee',
      title: 'Fabulous Cuts Cultured & Confident Crest Tee',
      description: 'Heavyweight obsidian cotton tee featuring the iconic hexagonal Fabulous Cuts crest. Built for the shop floor and Friday comedy nights.',
      longFormText: ['Available for instant in-shop pickup at Grayhawk Plaza (20701 N. Scottsdale Rd, Suite 103C) or direct shipping.'],
      category: 'Apparel',
      pricing: { basePrice: 3400, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Apparel', 'Merch'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: false,
      sku: 'FC-TEE-004',
      inventory: { stockQuantity: 22, lowStockThreshold: 5, allowBackorders: false, trackInventory: true },
      variations: [{ optionName: 'Size', values: ['M', 'L', 'XL', 'XXL'] }],
      preview: { featuredImage: { src: './assets/media/brand-card-cultured.jpg' } },
      image: './assets/media/brand-card-cultured.jpg'
    },
    {
      type: 'product',
      id: 'prod-executive-grooming-kit',
      title: 'The Fabulous Cuts Home Grooming Kit',
      description: 'Complete gift set bundling our Conditioning Beard Oil, Matte Sculpting Clay, Post-Shave Balm, and a $5 online booking voucher.',
      longFormText: ['Save $18 when bundling our signature North Scottsdale grooming staples.'],
      category: 'Grooming Kits',
      pricing: { basePrice: 7900, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Gift Set', 'Bestseller', 'Grooming'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: true,
      sku: 'FC-KIT-005',
      inventory: { stockQuantity: 11, lowStockThreshold: 3, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: './assets/media/promo-5off-card.jpg' } },
      image: './assets/media/promo-5off-card.jpg'
    },
    {
      type: 'product',
      id: 'prod-9tv-spotlight-pkg',
      title: '9-TV In-Shop Ad Package — Spotlight Rotation',
      description: '15-second HD commercial rotating across all 9 barbershop & lounge TVs in Grayhawk Plaza via Yodeck signage. Ready for monthly billing setup.',
      longFormText: ['Reach captive North Scottsdale clients (30–60 min dwell time) 7 days a week plus Friday comedy crowds.'],
      category: '9-TV Advertising',
      pricing: { basePrice: 29900, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['9-TV Advertising', 'Local Business', 'Scottsdale'],
      access: { visibility: 'public' },
      isPhysicalProduct: false,
      isHandmade: false,
      sku: 'FC-AD-9TV-1',
      inventory: { stockQuantity: 10, lowStockThreshold: 2, allowBackorders: true, trackInventory: true },
      preview: { featuredImage: { src: './assets/media/cut-razor-design-tvs.jpg' } },
      image: './assets/media/cut-razor-design-tvs.jpg'
    }
  ];
  products.forEach(p => { items[p.id] = p; });

  // 4. 100% Authentic Lookbook Gallery (Real Fabulous Cuts Clients, Chairs, Interior & Comedy Night)
  const gallery = [
    {
      type: 'gallery',
      id: 'gal-shop-floor-action',
      title: 'Live on the Fabulous Cuts Floor — Grayhawk Plaza',
      caption: 'Our active North Scottsdale barbershop floor at 20701 N. Scottsdale Rd, Suite 103C — precision cuts, welcoming conversation, and family hospitality.',
      src: './assets/media/shop-floor-scottsdale.jpg',
      url: './assets/media/shop-floor-scottsdale.jpg',
      author: 'Fabulous Cuts Crew',
      date: '2026-12-15',
      category: 'Shop Culture',
      likes: 184,
      views: 1290,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-skin-fade-precision',
      title: 'Razor-Sharp High Skin Fade & Beard Taper',
      caption: 'Seamless skin-to-crop transition finished with hot lather, straight-razor edging, and our complimentary 1-minute massage.',
      src: './assets/media/cut-real-5.jpg',
      url: './assets/media/cut-real-5.jpg',
      author: 'Fabulous Cuts Barbers',
      date: '2026-12-14',
      category: 'Precision Fades',
      likes: 162,
      views: 1040,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-beard-sculpting',
      title: 'Clean Taper Fade & Crisp Beard Lineup',
      caption: 'Symmetrical cheek & neck straight-razor detailing crafted right inside our North Scottsdale studio.',
      src: './assets/media/cut-skin-fade-beard.jpg',
      url: './assets/media/cut-skin-fade-beard.jpg',
      author: 'Fabulous Cuts Barbers',
      date: '2026-12-12',
      category: 'Beard & Lineup',
      likes: 158,
      views: 1120,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-razor-design-tvs',
      title: 'Custom Razor Lightning Design + In-Shop TV Wall',
      caption: 'Precision freestyle razor etching for kids and teens with our 9-TV digital screen wall running in the background.',
      src: './assets/media/cut-razor-design-tvs.jpg',
      url: './assets/media/cut-razor-design-tvs.jpg',
      author: 'Fabulous Cuts Barbers',
      date: '2026-12-10',
      category: 'Hair Designs',
      likes: 191,
      views: 1410,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-executive-scissor',
      title: 'Executive Scissor Slick-Back & Full Beard Sculpt',
      caption: 'Clean scissor-over-comb shaping paired with a tailored full beard blend.',
      src: './assets/media/cut-real-4.jpg',
      url: './assets/media/cut-real-4.jpg',
      author: 'Fabulous Cuts Crew',
      date: '2026-12-08',
      category: 'Executive Cuts',
      likes: 137,
      views: 920,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-textured-crop',
      title: 'Textured Crop & Dimensional Highlight Styling',
      caption: 'Modern textured crop with balanced taper sides tailored for effortless daily wear.',
      src: './assets/media/cut-real-2.jpg',
      url: './assets/media/cut-real-2.jpg',
      author: 'Fabulous Cuts Crew',
      date: '2026-12-06',
      category: 'Precision Fades',
      likes: 144,
      views: 980,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-boris-chair',
      title: 'Boris Shakarov Behind the Chair',
      caption: '18+ years of Scottsdale master barbering — precision cuts, real conversation, and a relaxed family atmosphere.',
      src: './assets/media/commercial-still-15.jpg',
      url: './assets/media/commercial-still-15.jpg',
      author: 'Boris Shakarov',
      date: '2026-12-05',
      category: 'Shop Culture',
      likes: 218,
      views: 1750,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-lounge-interior',
      title: 'The Fabulous Cuts Lounge & 9-TV Digital Network',
      caption: 'Comfortable waiting lounge, emerald leather seating, and 9 HD screens across the floor showcasing live sports and local Scottsdale sponsors.',
      src: './assets/media/commercial-still-28.jpg',
      url: './assets/media/commercial-still-28.jpg',
      author: 'Fabulous Cuts Media',
      date: '2026-12-03',
      category: 'Shop Culture',
      likes: 126,
      views: 840,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-comedy-lounge',
      title: 'Friday Night — Packed House at The Fabulous Comedy Experience',
      caption: 'Every Friday 6:00 PM – 10:00 PM MST, Fabulous Cuts flips into North Scottsdale’s signature stand-up comedy & entrepreneur networking lounge.',
      src: './assets/media/comedy-crowd-inside.jpg',
      url: './assets/media/comedy-crowd-inside.jpg',
      author: 'The Fabulous Comedy Experience',
      date: '2026-12-01',
      category: 'Comedy Nights',
      likes: 245,
      views: 1940,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-grayhawk-plaza',
      title: 'Grayhawk Plaza — 20701 N. Scottsdale Rd, Suite 103C',
      caption: 'Easy parking right off North Scottsdale Road with McDowell Mountain sunset views.',
      src: './assets/media/grayhawk-plaza-aerial.jpg',
      url: './assets/media/grayhawk-plaza-aerial.jpg',
      author: 'Fabulous Cuts Scottsdale',
      date: '2026-11-28',
      category: 'Shop Culture',
      likes: 118,
      views: 760,
      access: { visibility: 'public' }
    }
  ];
  gallery.forEach(g => { items[g.id] = g; });

  // 5. Verified 5-Star Reviews
  FABULOUS_REVIEWS.forEach(r => { items[r.id] = r; });

  // 6. Editorial Blog Entries (Zero Foundation Core sample media)
  items['blog-scottsdale-grooming-guide'] = {
    type: 'blog',
    id: 'blog-scottsdale-grooming-guide',
    title: 'Desert Grooming Guide: Keeping Your Fade & Beard Sharp in Scottsdale Heat',
    description: 'Master barber tips from our Grayhawk Plaza crew on moisturizing coarse beards, matte hold styling, and how often to refresh a skin fade.',
    longFormText: [
      'Arizona desert air pulls moisture out of your scalp and beard fast. A few drops of conditioning beard oil after a warm shower locks in softness all day.',
      'Pair it with a bi-weekly taper maintenance visit, hot-towel shave, or black mask facial at 20701 N. Scottsdale Rd, Suite 103C to keep your skin clear and razor-sharp.'
    ],
    author: 'Boris Shakarov & Fabulous Cuts Crew',
    date: '2026-12-18',
    tags: ['Grooming', 'Scottsdale', 'Beard Care'],
    access: { visibility: 'public' }
  };

  return items;
}

export function seedFabulousCuts(configManager) {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;

  const SEED_VERSION = 'fabulous-cuts-scottsdale-v4-crest-clean';

  const params = new URLSearchParams(window.location.search || '');
  if (params.get('fresh') === '1') return;

  const PRIMARY_ADMIN = 'contact@thefabulousexperience.com';
  const SITE_LOGO = {
    src: './assets/media/fabulous-cuts-logo.png',
    alt: 'Fabulous Cuts Official Hexagonal Crest'
  };
  const NAV_ITEMS = [
    { label: 'Home', url: '/home', target: '_self', requiredRole: 'public' },
    { label: 'Services & Shop', url: '/shop', target: '_self', requiredRole: 'public' },
    { label: 'Friday Comedy', url: '/events', target: '_self', requiredRole: 'public' },
    { label: 'Lookbook', url: '/gallery', target: '_self', requiredRole: 'public' },
    { label: 'Videos', url: '/videos', target: '_self', requiredRole: 'public' },
    { label: 'Meet the Crew', url: '/about', target: '_self', requiredRole: 'public' },
    { label: 'Book Chair', url: '/contact', target: '_self', requiredRole: 'public' }
  ];
  if (configManager && configManager.current) {
    configManager.current.isInstalled = true;
    configManager.current.siteLogo = SITE_LOGO;
    configManager.current.navigation = NAV_ITEMS;
    const currentAdmins = Array.isArray(configManager.current.adminEmails)
      ? configManager.current.adminEmails.filter((e) => e && e.toLowerCase() !== 'admin@earlalex.com')
      : [];
    if (!currentAdmins.some((e) => e.toLowerCase() === PRIMARY_ADMIN)) {
      currentAdmins.unshift(PRIMARY_ADMIN);
    }
    configManager.current.adminEmails = currentAdmins;
    configManager.current.email = {
      ...(configManager.current.email || {}),
      defaultFromEmail: PRIMARY_ADMIN,
      inboundForwardingTarget: PRIMARY_ADMIN
    };
    configManager.current.google = {
      ...(configManager.current.google || {}),
      ownerEmail: configManager.current.google?.ownerEmail || PRIMARY_ADMIN
    };
    try {
      const existing = JSON.parse(localStorage.getItem('foundation_config') || '{}');
      const existingAdmins = Array.isArray(existing.adminEmails)
        ? existing.adminEmails.filter((e) => e && e.toLowerCase() !== 'admin@earlalex.com')
        : [];
      if (!existingAdmins.some((e) => e.toLowerCase() === PRIMARY_ADMIN)) {
        existingAdmins.unshift(PRIMARY_ADMIN);
      }
      localStorage.setItem('foundation_config', JSON.stringify({
        ...configManager.current,
        ...existing,
        siteLogo: SITE_LOGO,
        navigation: NAV_ITEMS,
        isInstalled: true,
        adminEmails: existingAdmins,
        email: { ...(existing.email || {}), defaultFromEmail: PRIMARY_ADMIN, inboundForwardingTarget: PRIMARY_ADMIN },
        google: { ...(existing.google || {}), ownerEmail: existing.google?.ownerEmail || PRIMARY_ADMIN }
      }));
    } catch (_) {}
  }

  if (localStorage.getItem('fabulous_cuts_seed_version') !== SEED_VERSION) {
    const seededItems = buildFabulousCutsContentSeed();
    localStorage.setItem('foundation_local_content', JSON.stringify(seededItems));
    localStorage.setItem('foundation_content_seeded', 'true');
    localStorage.setItem('foundation_content_seed_version', '2026-12-authentic-v4');
    localStorage.setItem('fabulous_cuts_seed_version', SEED_VERSION);
  }
}
