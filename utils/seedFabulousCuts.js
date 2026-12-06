/**
 * utils/seedFabulousCuts.js
 * Seeds Foundation's native config, contentDB local catalog, events, videos,
 * reviews, grooming products, gallery lookbook, and custom pages for
 * Fabulous Cuts — Scottsdale, AZ.
 *
 * Ensures the complete site renders immediately on boot while preserving
 * Clean-Slate Handoff compatibility and ProtectJS runtime contracts.
 */

export const FABULOUS_SERVICES = [
  {
    id: 'svc-haircuts-fades',
    title: 'Haircuts & Precision Fades',
    category: 'Haircuts',
    duration: '45 min',
    price: 45,
    onlinePrice: 40,
    badge: 'Most Popular',
    description: 'Modern & classic scissor cuts, razor-sharp skin fades, tapers, undercuts, and personalized styling consultations tailored to your head shape and growth pattern.',
    highlights: ['Skin, Drop, Mid & Taper Fades', 'Precision Scissor Over Comb', 'Hot-Lather Neck Clean-Up', 'Personalized Style Consultation']
  },
  {
    id: 'svc-beard-grooming',
    title: 'Beard Grooming & Straight-Razor Shaving',
    category: 'Beard & Shave',
    duration: '30 min',
    price: 35,
    onlinePrice: 30,
    badge: 'Signature Craft',
    description: 'Precision beard trims, full beard sculpting, straight-razor neck and cheek lineups, and small-batch conditioning beard oil finishes built for a sharp, disciplined edge.',
    highlights: ['Full Beard Sculpting & Blending', 'Straight-Razor Cheek & Neck Lineup', 'Conditioning Bourbon-Cedar Oil Finish', 'Symmetry Detailing']
  },
  {
    id: 'svc-facial-hair-art',
    title: 'Facial Hair Design & Beard Art',
    category: 'Specialty Art',
    duration: '45 min',
    price: 55,
    onlinePrice: 50,
    badge: 'Bespoke Lookbook',
    description: 'Intricate razor linework, custom geometric or themed facial hair patterns, and bespoke beard artistry crafted by Scottsdale\'s premier detail specialists.',
    highlights: ['Custom Geometric Razor Linework', 'Bespoke Themed Beard Artistry', 'Pre-Design Mapping Consultation', 'Featured in Our Lookbook Gallery']
  },
  {
    id: 'svc-hot-towel-shave',
    title: 'Hot Towel Treatments & Royal Shaves',
    category: 'Ritual',
    duration: '40 min',
    price: 50,
    onlinePrice: 45,
    badge: 'Scottsdale Classic',
    description: 'Eucalyptus steamed-towel wraps, gentle charcoal facial exfoliation, rich hot-lather straight-razor shaves, and soothing cooling post-shave balm rituals.',
    highlights: ['Eucalyptus Steamed-Towel Wraps', 'Charcoal Facial Exfoliation', 'Two-Pass Straight-Razor Shave', 'Cold Towel & Soothing Post-Shave Balm']
  },
  {
    id: 'svc-executive-package',
    title: 'The Full Executive Package',
    category: 'Executive',
    duration: '75 min',
    price: 85,
    onlinePrice: 80,
    badge: 'Complete Experience',
    description: 'Complete head-to-beard transformation combining a precision haircut or skin fade, full beard sculpt or royal straight-razor shave, eucalyptus hot towel ritual, and styling finish.',
    highlights: ['Signature Cut or Skin Fade', 'Beard Sculpt or Royal Shave', 'Eucalyptus Hot Towel Treatment', 'Complimentary Lounge Refreshment']
  }
];

export const FABULOUS_BARBERS = [
  {
    id: 'maria',
    name: 'Maria',
    role: 'Master Barber & Detail Specialist',
    specialty: 'Precision Fades, Scissor Work & Executive Cuts',
    bio: 'Praised across North Scottsdale for unmatched consistency, sharp lineups, and welcoming hospitality.'
  },
  {
    id: 'marcus',
    name: 'Marcus V.',
    role: 'Senior Fade & Beard Art Specialist',
    specialty: 'Skin Fades, Geometric Razor Art & Beard Sculpting',
    bio: 'Over 12 years crafting razor-sharp fades and custom facial hair designs featured on The Fabulous Experience.'
  },
  {
    id: 'devon',
    name: 'Devon R.',
    role: 'Master Barber & Royal Shave Specialist',
    specialty: 'Hot Towel Rituals, Classic Tapers & Straight-Razor Shaves',
    bio: 'Old-school hot-lather craft meets modern North Scottsdale style.'
  },
  {
    id: 'any',
    name: 'First Available Master Barber',
    role: 'Full Fabulous Cuts Crew',
    specialty: 'Fastest Confirmed Chair Time',
    bio: 'Matched with the next available master barber on the floor.'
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
      '7 days/week North Scottsdale visibility',
      'Monthly creative swap included'
    ]
  },
  {
    id: 'ad-prime-comedy-takeover',
    name: 'Prime Chair-Side & Comedy Night Takeover',
    tier: 'Most Popular',
    price: 599,
    billingLabel: '/ month',
    durationLabel: '30-Second HD Spot + Comedy Sponsor',
    description: '30-second HD spot rotating all week PLUS dedicated Friday Night Comedy Lounge screen takeover (7:00 PM – 10:00 PM) with live host recognition.',
    features: [
      '30-second HD spot across all 9 in-shop TVs',
      'Friday Night Fabulous Comedy Experience screen sponsorship',
      'Live Emcee brand shoutout during comedy shows',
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
    description: 'Complete local brand dominance: priority 9-TV ad rotation, physical waiting-lounge counter display, and featured brand shoutout on The Fabulous Experience video series.',
    features: [
      'Priority 30-second HD rotation on all 9 TVs',
      'Physical waiting-lounge counter & QR card display',
      'Featured shoutout on "The Fabulous Experience" web series',
      '2 VIP tickets to every Friday Comedy Night for clients'
    ]
  }
];

export const FABULOUS_REVIEWS = [
  {
    type: 'review',
    id: 'rev-scottsdale-1',
    title: 'Best Fade in North Scottsdale',
    author: 'Daniel K.',
    rating: 5,
    date: '2 weeks ago',
    description: 'Maria gave me the cleanest skin fade and beard lineup I have had in Arizona. Spotless shop, great energy, 9 TVs going, and zero rush. Booking online saved me $5 too.',
    longFormText: ['Maria gave me the cleanest skin fade and beard lineup I have had in Arizona. Spotless shop, great energy, 9 TVs going, and zero rush.'],
    preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80' } },
    access: { visibility: 'public' }
  },
  {
    type: 'review',
    id: 'rev-scottsdale-2',
    title: 'Haircut by Day, Comedy Lounge by Night',
    author: 'Trevor M.',
    rating: 5,
    date: '1 month ago',
    description: 'Came in for the Full Executive Package on Friday afternoon and stayed for The Fabulous Comedy Experience at 7 PM. Unbelievable Scottsdale gem—sharp cuts and non-stop laughs.',
    longFormText: ['Came in for the Full Executive Package on Friday afternoon and stayed for The Fabulous Comedy Experience at 7 PM.'],
    preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80' } },
    access: { visibility: 'public' }
  },
  {
    type: 'review',
    id: 'rev-scottsdale-3',
    title: 'True Master Barber Craftsmanship',
    author: 'Carlos R.',
    rating: 5,
    date: '3 weeks ago',
    description: 'The eucalyptus hot towel shave and beard sculpting are next level. You walk out feeling like a million bucks. Easily the best barbershop on North Scottsdale Road.',
    longFormText: ['The eucalyptus hot towel shave and beard sculpting are next level. Easily the best barbershop on North Scottsdale Road.'],
    preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=120&q=80' } },
    access: { visibility: 'public' }
  },
  {
    type: 'review',
    id: 'rev-scottsdale-4',
    title: 'Consistent, Welcoming & Sharp Every Time',
    author: 'Jason H.',
    rating: 5,
    date: '1 week ago',
    description: 'Been coming to Maria and the Fabulous Cuts crew for over two years. Always on time, immaculate detail on tapers and razor lineups, and a genuine neighborhood vibe.',
    longFormText: ['Been coming to Maria and the Fabulous Cuts crew for over two years. Always on time and immaculate detail.'],
    preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=120&q=80' } },
    access: { visibility: 'public' }
  }
];

function getUpcomingFridays(count = 4) {
  const result = [];
  const d = new Date();
  d.setHours(19, 0, 0, 0);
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
    { headliner: 'Scottsdale Headliner Showcase', theme: 'Sharp Cuts & Sharp Punchlines', guests: ['DJ SpinCraft', '3 Arizona Stand-Up Comics'] },
    { headliner: 'Desert Mic Masters Live', theme: 'Crowd Work & Barbershop Banter', guests: ['Special Surprise Headliner', 'Local Phoenix Favorites'] },
    { headliner: 'Late Chair Laughs Edition', theme: 'No-Filter Stand-Up Night', guests: ['Touring Club Headliner', 'Hosted by Fabulous Crew'] },
    { headliner: 'North Scottsdale Comedy Jam', theme: 'Monthly All-Star Lineup', guests: ['4 Featured Comics', 'VIP Lounge Experience'] }
  ];

  const items = {};

  // 1. Friday Night Comedy Events (4 upcoming Fridays)
  fridays.forEach((fri, idx) => {
    const meta = headliners[idx % headliners.length];
    const id = `fabulous-comedy-friday-${idx + 1}`;
    items[id] = {
      type: 'event',
      id,
      title: `The Fabulous Comedy Experience — ${meta.headliner}`,
      slug: id,
      date: fri.iso,
      startTime: '7:00 PM – 10:00 PM',
      description: `Every Friday night after the clippers power down, Fabulous Cuts transforms into an intimate, high-energy Scottsdale comedy lounge. Featuring ${meta.theme}, stand-up headliners, crowd work, and barbershop banter.`,
      location: {
        type: 'physical',
        venueName: 'Fabulous Cuts Lounge',
        address: '20701 North Scottsdale Road, Suite 103C, Scottsdale, AZ 85255',
        meetingUrl: ''
      },
      flyerUrl: idx % 2 === 0
        ? 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=800&q=80'
        : 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=800&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1200&q=80',
      promoVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      ticketTypes: [
        {
          id: `${id}-ga`,
          name: 'General Admission Seat',
          price: 20.0,
          capacity: 45,
          sold: 14 + idx * 3,
          description: 'Reserved lounge seating for The Fabulous Comedy Experience (7:00 PM – 10:00 PM).'
        },
        {
          id: `${id}-vip-pair`,
          name: 'Front-Row Barber Chair VIP (2 Seats)',
          price: 65.0,
          capacity: 12,
          sold: 4,
          description: 'Priority front-row seating, $5 grooming voucher, and express lounge check-in.'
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
          logoPlacement: 'All 9 HD Screens + Stage Intro',
          complimentaryTickets: 4,
          capacity: 1,
          sold: 0
        }
      ],
      agenda: [
        { time: '06:30 PM', title: 'Doors Open & Lounge Warmup', description: 'Check-in, music, and 9-TV local spotlight', speaker: 'Fabulous Cuts Crew' },
        { time: '07:00 PM', title: 'Opening Acts & Crowd Work', description: 'Local Scottsdale & Phoenix rising comics', speaker: meta.guests[0] },
        { time: '08:15 PM', title: 'Main Headliner Set', description: meta.theme, speaker: meta.headliner },
        { time: '09:30 PM', title: 'Barbershop Banter Finale & Hangout', description: 'Meet the comics and after-show social', speaker: 'Full Lineup' }
      ],
      lineup: {
        hosts: ['Fabulous Cuts Host'],
        headliners: [meta.headliner],
        castAndAct: meta.guests,
        openersAndPerformers: ['Arizona Comedy Collective']
      },
      ticketing: {
        tiers: [
          { name: 'General Admission', price: 20, availableQty: 30 },
          { name: 'VIP Table (4 Guests)', price: 120, availableQty: 4 }
        ]
      },
      accessVisibility: 'public'
    };
  });

  // 2. Dual-Channel Video Hub: "The Fabulous Experience" + "Fabulous Comedy Clips"
  const videos = [
    {
      type: 'video',
      id: 'vid-fabulous-exp-ep1',
      title: 'The Fabulous Experience — Ep. 01: Inside North Scottsdale\'s Premier Chair Culture',
      description: 'Go behind the clippers at Fabulous Cuts: precision skin fades, straight-razor craftsmanship, client chair interviews, and how a neighborhood barbershop became a Friday night comedy destination.',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      poster: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
      category: 'The Fabulous Experience',
      duration: '14:22',
      views: 3420,
      isLive: false,
      author: 'Fabulous Cuts Media',
      date: '2026-08-15',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-fabulous-exp-ep2',
      title: 'The Fabulous Experience — Ep. 02: Master Barber Transformations & Facial Hair Art',
      description: 'Watch Maria and Marcus execute full head-to-beard transformations, geometric razor linework, and eucalyptus hot-towel royal shaves live on camera.',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      poster: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
      category: 'The Fabulous Experience',
      duration: '11:48',
      views: 2890,
      isLive: false,
      author: 'Fabulous Cuts Media',
      date: '2026-08-10',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-fabulous-exp-ep3',
      title: 'The Fabulous Experience — Ep. 03: Scottsdale Entrepreneurs in the Chair',
      description: 'Chair-side conversations with North Scottsdale founders, athletes, and local 9-TV brand partners while getting dialed in for the weekend.',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      poster: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
      category: 'The Fabulous Experience',
      duration: '16:05',
      views: 2150,
      isLive: false,
      author: 'Fabulous Cuts Media',
      date: '2026-08-04',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-comedy-clip-1',
      title: 'Fabulous Comedy Clips — Friday Night Crowd Work & Front-Row Roasts',
      description: 'Packed Friday night highlights from The Fabulous Comedy Experience (7 PM – 10 PM). Unfiltered crowd work and barbershop banter right in the heart of Scottsdale.',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      poster: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=900&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=900&q=80',
      category: 'Fabulous Comedy Clips',
      duration: '06:40',
      views: 5120,
      isLive: true,
      author: 'Fabulous Comedy Lounge',
      date: '2026-08-14',
      access: { visibility: 'public' }
    },
    {
      type: 'video',
      id: 'vid-comedy-clip-2',
      title: 'Fabulous Comedy Clips — Stand-Up Headliner Full Set: "Barber Chair Confessions"',
      description: 'A killer 12-minute stand-up set recorded live at 20701 N. Scottsdale Rd during our sold-out Friday showcase.',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
      poster: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=900&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=900&q=80',
      category: 'Fabulous Comedy Clips',
      duration: '12:15',
      views: 4380,
      isLive: false,
      author: 'Fabulous Comedy Lounge',
      date: '2026-08-08',
      access: { visibility: 'public' }
    }
  ];
  videos.forEach(v => { items[v.id] = v; });

  // 3. Grooming Store Products + 9-TV Ad Packages
  const products = [
    {
      type: 'product',
      id: 'prod-bourbon-beard-oil',
      title: 'Fabulous Cuts Bourbon & Cedar Beard Oil',
      description: 'Cold-pressed jojoba, argan, and cedarwood elixir crafted to soften coarse beards, hydrate skin beneath, and leave a refined masculine finish.',
      longFormText: ['Used daily by our master barbers during every Beard Grooming & Straight-Razor Shave service in North Scottsdale.'],
      category: 'Beard Care',
      pricing: { basePrice: 2800, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Beard Care', 'Grooming', 'Bestseller'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: true,
      sku: 'FC-OIL-001',
      inventory: { stockQuantity: 28, lowStockThreshold: 5, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=600&q=80' } },
      image: 'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&w=600&q=80'
    },
    {
      type: 'product',
      id: 'prod-matte-sculpting-clay',
      title: 'Scottsdale Matte Sculpting Clay',
      description: 'High-hold, zero-shine kaolin clay pomade engineered for textured crops, clean tapers, and all-day desert heat endurance.',
      longFormText: ['Reworkable matte finish that washes out effortlessly without buildup.'],
      category: 'Hair Styling',
      pricing: { basePrice: 2600, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Styling', 'Matte Hold', 'Grooming'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: false,
      sku: 'FC-CLAY-002',
      inventory: { stockQuantity: 34, lowStockThreshold: 6, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=600&q=80' } },
      image: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=600&q=80'
    },
    {
      type: 'product',
      id: 'prod-eucalyptus-aftershave',
      title: 'Eucalyptus & Charcoal Post-Shave Balm',
      description: 'Cooling botanical post-shave balm formulated to calm razor irritation, tighten pores, and lock in hydration after straight-razor shaves.',
      longFormText: ['The exact soothing finish from our signature Hot Towel Treatments & Royal Shaves.'],
      category: 'Shave Ritual',
      pricing: { basePrice: 3200, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Shave', 'Hot Towel', 'Skin Care'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: true,
      sku: 'FC-BALM-003',
      inventory: { stockQuantity: 19, lowStockThreshold: 4, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=600&q=80' } },
      image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=600&q=80'
    },
    {
      type: 'product',
      id: 'prod-fabulous-lounge-tee',
      title: 'Fabulous Cuts Heavyweight Obsidian Tee',
      description: '260GSM combed cotton tee in deep obsidian with burnished brass chest crest. Built for the barbershop floor and Friday comedy nights.',
      longFormText: ['Available for instant in-shop pickup at 20701 N. Scottsdale Rd or direct shipping.'],
      category: 'Apparel',
      pricing: { basePrice: 3400, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Apparel', 'Merch'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: false,
      sku: 'FC-TEE-004',
      inventory: { stockQuantity: 22, lowStockThreshold: 5, allowBackorders: false, trackInventory: true },
      variations: [{ optionName: 'Size', values: ['M', 'L', 'XL', 'XXL'] }],
      preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80' } },
      image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80'
    },
    {
      type: 'product',
      id: 'prod-executive-grooming-kit',
      title: 'The Executive Home Grooming Kit',
      description: 'Complete gift set bundling Bourbon Beard Oil, Matte Sculpting Clay, Eucalyptus Post-Shave Balm, and a boar-bristle fade brush.',
      longFormText: ['Save $18 when bundling our three signature Scottsdale grooming staples.'],
      category: 'Grooming Kits',
      pricing: { basePrice: 7900, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['Gift Set', 'Bestseller', 'Grooming'],
      access: { visibility: 'public' },
      isPhysicalProduct: true,
      isHandmade: true,
      sku: 'FC-KIT-005',
      inventory: { stockQuantity: 11, lowStockThreshold: 3, allowBackorders: false, trackInventory: true },
      preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=600&q=80' } },
      image: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=600&q=80'
    },
    {
      type: 'product',
      id: 'prod-9tv-spotlight-pkg',
      title: '9-TV In-Shop Ad Package — Spotlight Rotation',
      description: '15-second HD commercial rotating across all 9 barbershop & lounge TVs in North Scottsdale. Ready for monthly billing setup.',
      longFormText: ['Reach captive grooming clients (30–60 min dwell time) 7 days a week.'],
      category: '9-TV Advertising',
      pricing: { basePrice: 29900, currency: 'USD', paymentType: 'full_upfront' },
      tags: ['9-TV Advertising', 'Local Business', 'Scottsdale'],
      access: { visibility: 'public' },
      isPhysicalProduct: false,
      isHandmade: false,
      sku: 'FC-AD-9TV-1',
      inventory: { stockQuantity: 10, lowStockThreshold: 2, allowBackorders: true, trackInventory: true },
      preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80' } },
      image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80'
    }
  ];
  products.forEach(p => { items[p.id] = p; });

  // 4. Lookbook Gallery (Fades, Facial Hair Art, Hot Towel Ritual, Comedy Lounge)
  const gallery = [
    {
      type: 'gallery',
      id: 'gal-skin-fade-precision',
      title: 'Precision Mid-Skin Fade & Razor Lineup',
      caption: 'Seamless skin-to-crop transition finished with hot lather and straight-razor detailing.',
      src: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=800&q=80',
      url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=800&q=80',
      author: 'Maria — Fabulous Cuts',
      date: '2026-08-14',
      category: 'Precision Fades',
      likes: 124,
      views: 890,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-beard-sculpting',
      title: 'Full Beard Sculpt & Geometric Cheek Line',
      caption: 'Symmetrical beard architecture conditioned with Bourbon & Cedar Beard Oil.',
      src: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
      url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
      author: 'Marcus V.',
      date: '2026-08-12',
      category: 'Facial Hair Design',
      likes: 158,
      views: 1120,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-hot-towel-ritual',
      title: 'Eucalyptus Hot Towel & Royal Straight-Razor Shave',
      caption: 'Steamed eucalyptus towels and rich traditional lather for the ultimate Scottsdale reset.',
      src: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=800&q=80',
      url: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=800&q=80',
      author: 'Devon R.',
      date: '2026-08-10',
      category: 'Hot Towel Shave',
      likes: 112,
      views: 740,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-comedy-lounge',
      title: 'Friday Night — The Fabulous Comedy Experience',
      caption: 'Every Friday 7:00 PM – 10:00 PM, the shop flips into an intimate Scottsdale stand-up lounge.',
      src: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=800&q=80',
      url: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=800&q=80',
      author: 'Fabulous Cuts Lounge',
      date: '2026-08-08',
      category: 'Comedy Nights',
      likes: 205,
      views: 1640,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-razor-art-detail',
      title: 'Bespoke Beard Art & Razor Linework',
      caption: 'Custom geometric razor craftsmanship for clients who want an unmistakable signature look.',
      src: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80',
      url: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80',
      author: 'Marcus V.',
      date: '2026-08-05',
      category: 'Facial Hair Design',
      likes: 141,
      views: 980,
      access: { visibility: 'public' }
    },
    {
      type: 'gallery',
      id: 'gal-shop-floor-tvs',
      title: 'The Lounge & 9-TV Digital Network',
      caption: 'Nine HD screens across the chairs and lounge showcasing live sports, The Fabulous Experience, and local Scottsdale sponsors.',
      src: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=800&q=80',
      url: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=800&q=80',
      author: 'Fabulous Cuts Media',
      date: '2026-08-01',
      category: 'Shop Culture',
      likes: 96,
      views: 685,
      access: { visibility: 'public' }
    }
  ];
  gallery.forEach(g => { items[g.id] = g; });

  // 5. Verified 5-Star Reviews
  FABULOUS_REVIEWS.forEach(r => { items[r.id] = r; });

  // 6. Blog & Podcast items so no Foundation hub is empty
  items['blog-scottsdale-grooming-guide'] = {
    type: 'blog',
    id: 'blog-scottsdale-grooming-guide',
    title: 'Desert Grooming Guide: Keeping Your Fade & Beard Sharp in Scottsdale Heat',
    description: 'Master barber tips on moisturizing coarse beards, matte hold styling, and how often to refresh a skin fade.',
    longFormText: [
      'Arizona desert air pulls moisture out of your scalp and beard fast. A few drops of cold-pressed Bourbon & Cedar oil after a warm shower locks in softness all day.',
      'Pair it with a bi-weekly taper maintenance visit and hot-towel exfoliation to keep your skin clear and razor-sharp.'
    ],
    author: 'Fabulous Cuts Crew',
    date: '2026-08-12',
    tags: ['Grooming', 'Scottsdale', 'Beard Care'],
    access: { visibility: 'public' }
  };

  items['podcast-barbershop-banter-ep1'] = {
    type: 'podcast',
    id: 'podcast-barbershop-banter-ep1',
    title: 'Barbershop Banter Ep. 01: Behind The Fabulous Comedy Experience',
    description: 'Uncut audio from the chairs—local comics, Scottsdale founders, and our master barbers talk craft, laughs, and community.',
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    audio: { src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
    cover: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=600&q=80',
    preview: { featuredImage: { src: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=600&q=80' } },
    longFormText: ['Recorded straight from North Scottsdale Road between cuts and Friday showtime.'],
    author: 'Fabulous Cuts Crew',
    date: '2026-08-11',
    tags: ['Comedy', 'Scottsdale', 'Barbershop'],
    access: { visibility: 'public' }
  };

  return items;
}

export function seedFabulousCuts(configManager) {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;

  const SEED_VERSION = 'fabulous-cuts-scottsdale-v1';

  // Ensure site renders immediately on boot (bypassing Setup Wizard unless explicitly reset via ?fresh=1)
  const params = new URLSearchParams(window.location.search || '');
  if (params.get('fresh') === '1') return;

  if (configManager && configManager.current) {
    configManager.current.isInstalled = true;
    try {
      const existing = JSON.parse(localStorage.getItem('foundation_config') || '{}');
      if (existing.isInstalled !== true) {
        localStorage.setItem('foundation_config', JSON.stringify({
          ...configManager.current,
          ...existing,
          isInstalled: true
        }));
      }
    } catch (_) {}
  }

  // Seed Fabulous Cuts catalog into Foundation's local content store once
  if (localStorage.getItem('fabulous_cuts_seed_version') !== SEED_VERSION) {
    const seededItems = buildFabulousCutsContentSeed();
    localStorage.setItem('foundation_local_content', JSON.stringify(seededItems));
    localStorage.setItem('foundation_content_seeded', 'true');
    localStorage.setItem('foundation_content_seed_version', '2026-08-media-v1');
    localStorage.setItem('fabulous_cuts_seed_version', SEED_VERSION);
  }
}
