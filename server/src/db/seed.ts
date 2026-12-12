import bcrypt from 'bcryptjs';
import type Database from 'better-sqlite3';
import { createDatabase } from './connection.js';
import { initSchema } from './schema.js';
import type { CustomizationGroup } from '../types.js';

const PORTION_GROUP: CustomizationGroup = {
  id: 'portion',
  name: 'Choose Portion Size',
  required: true,
  maxSelect: 1,
  options: [
    { id: 'small', name: 'Small (Solo)', priceDelta: 0 },
    { id: 'medium', name: 'Medium (Good for 2-3)', priceDelta: 145 },
    { id: 'large', name: 'Large (Barkada 4-5)', priceDelta: 295 },
  ],
};

const SPICE_GROUP: CustomizationGroup = {
  id: 'spice',
  name: 'Spice Level',
  required: true,
  maxSelect: 1,
  options: [
    { id: 'mild', name: 'Mild / Classic', priceDelta: 0 },
    { id: 'medium', name: 'Medium Kick', priceDelta: 0 },
    { id: 'extra', name: 'Extra Spicy (Siling Labuyo)', priceDelta: 15 },
  ],
};

const FILIPINO_ADDONS: CustomizationGroup = {
  id: 'addons',
  name: 'Add Extras',
  required: false,
  maxSelect: 3,
  options: [
    { id: 'garlic-rice', name: 'Garlic Fried Rice', priceDelta: 55 },
    { id: 'salted-egg', name: 'Salted Egg & Tomato Side', priceDelta: 65 },
    { id: 'atchara', name: 'House Atchara', priceDelta: 45 },
    { id: 'calamansi', name: 'Fresh Calamansi Juice', priceDelta: 85 },
  ],
};

const RAMEN_BROTH_GROUP: CustomizationGroup = {
  id: 'noodle',
  name: 'Noodle Firmness',
  required: true,
  maxSelect: 1,
  options: [
    { id: 'soft', name: 'Soft', priceDelta: 0 },
    { id: 'normal', name: 'Normal (Recommended)', priceDelta: 0 },
    { id: 'firm', name: 'Katame (Firm)', priceDelta: 0 },
  ],
};

const RAMEN_TOPPINGS: CustomizationGroup = {
  id: 'toppings',
  name: 'Extra Toppings',
  required: false,
  maxSelect: 4,
  options: [
    { id: 'ajitama', name: 'Ajitama Soft-Boiled Egg', priceDelta: 80 },
    { id: 'chashu', name: 'Extra Torched Chashu (2 pcs)', priceDelta: 150 },
    { id: 'nori', name: 'Roasted Nori Sheets (3 pcs)', priceDelta: 55 },
    { id: 'kaedama', name: 'Kaedama (Extra Noodles)', priceDelta: 110 },
  ],
};

const PIZZA_EXTRAS: CustomizationGroup = {
  id: 'pizza-extras',
  name: 'Crust & Dip Extras',
  required: false,
  maxSelect: 3,
  options: [
    { id: 'hot-honey', name: 'Mike’s Hot Honey Drizzle', priceDelta: 75 },
    { id: 'burrata', name: 'Fresh Burrata Ball', priceDelta: 185 },
    { id: 'garlic-dip', name: 'Roasted Garlic Aioli Dip', priceDelta: 55 },
    { id: 'arugula', name: 'Wild Arugula Topping', priceDelta: 65 },
  ],
};

const COFFEE_MILK: CustomizationGroup = {
  id: 'milk',
  name: 'Milk Choice',
  required: true,
  maxSelect: 1,
  options: [
    { id: 'whole', name: 'Full Cream Milk', priceDelta: 0 },
    { id: 'oat', name: 'Oatside Oat Milk', priceDelta: 45 },
    { id: 'soy', name: 'Soy Milk', priceDelta: 35 },
  ],
};

interface SeedMenuItem {
  category: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isVeg?: boolean;
  isBestseller?: boolean;
  customizationGroups?: CustomizationGroup[];
}

interface SeedRestaurant {
  ownerEmail: string;
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  address: string;
  city: string;
  lat: number;
  lng: number;
  coverImage: string;
  priceForTwo: number;
  deliveryFee: number;
  prepTimeMin: number;
  ratingAvg: number;
  ratingCount: number;
  isPromoted?: boolean;
  menu: SeedMenuItem[];
}

const SEED_RESTAURANTS: SeedRestaurant[] = [
  {
    ownerEmail: 'partner@manam.ph',
    name: 'Manam Comfort Filipino',
    slug: 'manam-comfort-filipino',
    description: 'Beloved classics and bold twists on Filipino comfort food, cooked fresh in BGC.',
    cuisines: ['Filipino', 'Comfort Food', 'Grill'],
    address: 'Net Park, 5th Ave, Bonifacio Global City',
    city: 'Taguig',
    lat: 14.5504,
    lng: 121.0472,
    coverImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 950,
    deliveryFee: 59,
    prepTimeMin: 25,
    ratingAvg: 4.8,
    ratingCount: 342,
    isPromoted: true,
    menu: [
      {
        category: 'House Specials',
        name: 'House Crispy Sisig',
        description: 'Sizzling crunchy pork jowl and cheek tossed with calamansi, onion, chili, and chicharon.',
        price: 295,
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [PORTION_GROUP, SPICE_GROUP, FILIPINO_ADDONS],
      },
      {
        category: 'House Specials',
        name: 'Sinigang na Beef Short Rib & Watermelon',
        description: 'Signature tamarind broth brightened with sweet watermelon cubes and fork-tender beef ribs.',
        price: 385,
        imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [PORTION_GROUP, FILIPINO_ADDONS],
      },
      {
        category: 'Mains',
        name: 'Crispy Pancit Palabok',
        description: 'Glass noodles topped with rich annatto shrimp sauce, smoked tinapa flakes, and chicharon.',
        price: 265,
        imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80',
        customizationGroups: [PORTION_GROUP],
      },
      {
        category: 'Mains',
        name: 'Gising-Gising with Crispy Pork',
        description: 'Winged beans simmered in spicy coconut cream and shrimp paste, crowned with pork belly.',
        price: 245,
        imageUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=600&q=80',
        customizationGroups: [SPICE_GROUP, FILIPINO_ADDONS],
      },
      {
        category: 'Vegetables',
        name: 'Crispy Tofu & Eggplant Kare-Kare',
        description: 'Golden tofu and roasted eggplant in velvety house-ground peanut sauce with vegan bagoong.',
        price: 275,
        imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        customizationGroups: [PORTION_GROUP],
      },
      {
        category: 'Desserts & Drinks',
        name: 'Ube + Sago Shake',
        description: 'Thick purple yam milkshake layered with chewy pandan sago pearls.',
        price: 165,
        imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
      },
    ],
  },
  {
    ownerEmail: 'partner@mendokoro.ph',
    name: 'Mendokoro Ramenba',
    slug: 'mendokoro-ramenba',
    description: 'Rich 18-hour tonkotsu broth and handmade Kyushu noodles crafted in Salcedo Village.',
    cuisines: ['Japanese', 'Ramen', 'Noodles'],
    address: 'V Corporate Center, Soliman St, Salcedo Village',
    city: 'Makati',
    lat: 14.5608,
    lng: 121.0235,
    coverImage: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 1100,
    deliveryFee: 69,
    prepTimeMin: 22,
    ratingAvg: 4.9,
    ratingCount: 518,
    isPromoted: true,
    menu: [
      {
        category: 'Signature Ramen',
        name: 'Shoyu Tonkotsu Ramen',
        description: 'Velvety pork bone broth seasoned with aged Japanese soy tare and thick torched chashu.',
        price: 495,
        imageUrl: 'https://images.unsplash.com/photo-1557872943-16a5ac26437e?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [RAMEN_BROTH_GROUP, RAMEN_TOPPINGS],
      },
      {
        category: 'Signature Ramen',
        name: 'Tantanmen',
        description: 'Creamy sesame-chili tonkotsu broth with savory spiced minced pork and bok choy.',
        price: 535,
        imageUrl: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [RAMEN_BROTH_GROUP, SPICE_GROUP, RAMEN_TOPPINGS],
      },
      {
        category: 'Signature Ramen',
        name: 'Shio Ramen',
        description: 'Clean sea-salt tare highlighting pure collagen-rich tonkotsu broth.',
        price: 485,
        imageUrl: 'https://images.unsplash.com/photo-1591814468924-caf88d1232e1?auto=format&fit=crop&w=600&q=80',
        customizationGroups: [RAMEN_BROTH_GROUP, RAMEN_TOPPINGS],
      },
      {
        category: 'Sides',
        name: 'Pan-Seared Pork Gyoza (5 pcs)',
        description: 'Crispy lace-skirted dumplings stuffed with juicy Kurobuta pork and garlic chives.',
        price: 255,
        imageUrl: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
      },
      {
        category: 'Sides',
        name: 'Chashu Karaage',
        description: 'Japanese fried chicken thighs marinated in ginger-soy with Kewpie mayo.',
        price: 290,
        imageUrl: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80',
      },
      {
        category: 'Sides',
        name: 'Edamame with Sea Salt',
        description: 'Steamed young soybeans tossed with flaky Okinawa sea salt.',
        price: 160,
        imageUrl: 'https://images.unsplash.com/photo-1615361200141-f45040f367be?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
    ],
  },
  {
    ownerEmail: 'partner@crosta.ph',
    name: 'Crosta Pizzeria',
    slug: 'crosta-pizzeria',
    description: 'Naturally leavened 48-hour sourdough pizzas & Detroit-style squares from Makati.',
    cuisines: ['Pizza', 'Italian', 'Artisanal'],
    address: '104 HV Dela Costa, Salcedo Village',
    city: 'Makati',
    lat: 14.5614,
    lng: 121.0217,
    coverImage: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 1200,
    deliveryFee: 65,
    prepTimeMin: 28,
    ratingAvg: 4.9,
    ratingCount: 412,
    isPromoted: true,
    menu: [
      {
        category: 'Sourdough Pizzas',
        name: 'The Roni Sicilian',
        description: 'Crispy square crust loaded with cupping pepperoni, San Marzano sauce, and hot honey.',
        price: 680,
        imageUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [PIZZA_EXTRAS],
      },
      {
        category: 'Sourdough Pizzas',
        name: 'Margherita Classica',
        description: 'Crushed Italian tomatoes, fior di latte mozzarella, fresh basil, and EVOO.',
        price: 520,
        imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
        customizationGroups: [PIZZA_EXTRAS],
      },
      {
        category: 'Sourdough Pizzas',
        name: 'Shroomed Out',
        description: 'Roasted cremini & shiitake mushrooms, truffle cream base, thyme, and aged grana.',
        price: 620,
        imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        customizationGroups: [PIZZA_EXTRAS],
      },
      {
        category: 'Sourdough Pizzas',
        name: 'Mortadella & Pistachio',
        description: 'Whipped ricotta, Italian mortadella, crushed Bronte pistachios, and lemon zest.',
        price: 690,
        imageUrl: 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?auto=format&fit=crop&w=600&q=80',
        customizationGroups: [PIZZA_EXTRAS],
      },
      {
        category: 'Sides & Sweets',
        name: 'Garlic Knots (6 pcs)',
        description: 'Warm sourdough knots brushed with roasted garlic herb butter and marinara.',
        price: 240,
        imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Sides & Sweets',
        name: 'Tiramisu Cup',
        description: 'Espresso-soaked savoiardi layered with mascarpone zabaglione and cocoa.',
        price: 260,
        imageUrl: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
    ],
  },
  {
    ownerEmail: 'partner@manam.ph',
    name: 'Sarsa Kitchen + Bar',
    slug: 'sarsa-kitchen-bar',
    description: 'Modern Negrense comfort food — charcoal-grilled inasal, sizzling kansi, and batchoy.',
    cuisines: ['Filipino', 'Grill', 'Seafood'],
    address: '109 Rada St, Legazpi Village',
    city: 'Makati',
    lat: 14.5553,
    lng: 121.0168,
    coverImage: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 880,
    deliveryFee: 55,
    prepTimeMin: 24,
    ratingAvg: 4.6,
    ratingCount: 229,
    menu: [
      {
        category: 'Inasal Grill',
        name: 'Chicken Inasal Pecho with Garlic Rice',
        description: 'Lemongrass and annatto marinated chicken breast grilled over glowing charcoal.',
        price: 265,
        imageUrl: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [SPICE_GROUP, FILIPINO_ADDONS],
      },
      {
        category: 'Inasal Grill',
        name: 'Isol (Grilled Chicken Tail Skewers)',
        description: 'Smoky glazed chicken tails served with spiced sinamak vinegar.',
        price: 195,
        imageUrl: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=600&q=80',
      },
      {
        category: 'Negrense Classics',
        name: 'Sizzling Kansi',
        description: 'Bacolod’s signature sour beef shank braised with batwan fruit on a hot plate.',
        price: 495,
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [FILIPINO_ADDONS],
      },
      {
        category: 'Negrense Classics',
        name: 'La Paz Batchoy',
        description: 'Rich pork-shrimp broth with miki noodles, chicharon, and toasted garlic.',
        price: 255,
        imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
      },
      {
        category: 'Vegetables',
        name: 'Ensaladang Talong',
        description: 'Charred eggplant salad with ripe tomatoes, red onions, and calamansi dressing.',
        price: 175,
        imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Drinks',
        name: 'Iced Lemongrass Pandan Tea',
        description: 'Refreshing house-brewed tanglad iced tea with muscovado syrup.',
        price: 115,
        imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
    ],
  },
  {
    ownerEmail: 'partner@mendokoro.ph',
    name: '24 Chicken',
    slug: '24-chicken',
    description: 'Double-fried Korean boneless chicken tossed in addictive Jack Daniel’s and Yangnyeom glazes.',
    cuisines: ['Korean', 'Chicken', 'Fast Food'],
    address: '309 Katipunan Ave, Loyola Heights',
    city: 'Quezon City',
    lat: 14.6391,
    lng: 121.0745,
    coverImage: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 550,
    deliveryFee: 49,
    prepTimeMin: 18,
    ratingAvg: 4.7,
    ratingCount: 684,
    menu: [
      {
        category: 'Boneless Chicken',
        name: 'Jack Daniel’s Boneless (Half - 7 pcs)',
        description: 'Sweet, smoky, savory whiskey-glazed crispy boneless chicken.',
        price: 275,
        imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [SPICE_GROUP],
      },
      {
        category: 'Boneless Chicken',
        name: 'Yangnyeom x Garlic Combo (Half - 7 pcs)',
        description: 'Half spicy-sweet Korean red sauce and half aromatic soy garlic.',
        price: 285,
        imageUrl: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
        customizationGroups: [SPICE_GROUP],
      },
      {
        category: 'Boneless Chicken',
        name: 'Snow Cheese Boneless (Half - 7 pcs)',
        description: 'Crunchy golden chicken dusted generously with sweet-savory cheddar snow powder.',
        price: 285,
        imageUrl: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=600&q=80',
      },
      {
        category: 'Solo Meals',
        name: '3-Piece Chicken + Kimchi Rice Box',
        description: 'Three crispy boneless pieces over wok-fried kimchi rice and sunny-side egg.',
        price: 195,
        imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80',
      },
      {
        category: 'Sides',
        name: 'Tteokbokki Cheese Cup',
        description: 'Chewy rice cakes in sweet gochujang sauce topped with melted mozzarella.',
        price: 165,
        imageUrl: 'https://images.unsplash.com/photo-1635363638580-c2809d049eee?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Sides',
        name: 'Pickled Radish (Chicken-Mu)',
        description: 'Crisp sweet-tangy cubed radish to refresh every bite.',
        price: 45,
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
    ],
  },
  {
    ownerEmail: 'partner@crosta.ph',
    name: 'Wildflour Café + Bakery',
    slug: 'wildflour-cafe-bakery',
    description: 'All-day brunch, flaky croissants, specialty coffee, and hearty bowls in Ortigas.',
    cuisines: ['Cafe', 'Bakery', 'Brunch', 'Healthy'],
    address: 'The Podium, ADB Ave, Ortigas Center',
    city: 'Mandaluyong',
    lat: 14.5855,
    lng: 121.0593,
    coverImage: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 1300,
    deliveryFee: 65,
    prepTimeMin: 20,
    ratingAvg: 4.7,
    ratingCount: 289,
    menu: [
      {
        category: 'All-Day Brunch',
        name: 'Wildflour Big Breakfast',
        description: 'Two free-range eggs, house-cured bacon, sourdough toast, and roasted herb potatoes.',
        price: 545,
        imageUrl: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
      },
      {
        category: 'All-Day Brunch',
        name: 'Avocado & Poached Egg Sourdough',
        description: 'Smashed Hass avocado, chili oil, microgreens, and feta on country loaf.',
        price: 425,
        imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
      },
      {
        category: 'Bakery',
        name: 'Original Cronut',
        description: 'Flaky croissant-doughnut hybrid rolled in cinnamon sugar and filled with vanilla cream.',
        price: 195,
        imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
      },
      {
        category: 'Bakery',
        name: 'Pain au Chocolat',
        description: 'French butter laminated pastry baked with Valrhona dark chocolate batons.',
        price: 185,
        imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Coffee',
        name: 'Iced Spanish Latte',
        description: 'Double ristretto over velvety condensed milk and chilled milk.',
        price: 210,
        imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        customizationGroups: [COFFEE_MILK],
      },
      {
        category: 'Coffee',
        name: 'Ceremonial Matcha Latte',
        description: 'Uji matcha whisked to order over ice with your choice of milk.',
        price: 225,
        imageUrl: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        customizationGroups: [COFFEE_MILK],
      },
    ],
  },
  {
    ownerEmail: 'partner@manam.ph',
    name: 'Panco Café',
    slug: 'panco-cafe',
    description: 'Melbourne-style specialty coffee paired with modern Filipino brunch plates.',
    cuisines: ['Cafe', 'Filipino', 'Brunch'],
    address: '110 C. Palanca St, Legazpi Village',
    city: 'Makati',
    lat: 14.5542,
    lng: 121.0184,
    coverImage: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 780,
    deliveryFee: 49,
    prepTimeMin: 18,
    ratingAvg: 4.8,
    ratingCount: 194,
    menu: [
      {
        category: 'Signature Plates',
        name: 'Vigan Longganisa Benedict',
        description: 'Garlicky Ilocos sausage patties on brioche with poached eggs and calamansi hollandaise.',
        price: 395,
        imageUrl: 'https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
      },
      {
        category: 'Signature Plates',
        name: 'Tapa Grain Bowl',
        description: 'Cured beef tapa over adlai-brown rice blend, pickled papaya, and soft-boiled egg.',
        price: 365,
        imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
      },
      {
        category: 'Pastries',
        name: 'Calamansi Polvoron Cookie',
        description: 'Thick browned-butter cookie studded with toasted milk crumbs and calamansi glaze.',
        price: 145,
        imageUrl: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Coffee',
        name: 'Pandan Cold Brew',
        description: '16-hour cold brew infused with fresh pandan leaf syrup and oat foam.',
        price: 195,
        imageUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
        customizationGroups: [COFFEE_MILK],
      },
      {
        category: 'Coffee',
        name: 'Flat White',
        description: 'Velvety microfoam over double-shot Benguet-Brazil espresso blend.',
        price: 175,
        imageUrl: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        customizationGroups: [COFFEE_MILK],
      },
      {
        category: 'Pastries',
        name: 'Bibingka Basque Cheesecake',
        description: 'Caramelized burnt cheesecake with salted egg crumble and grated coconut.',
        price: 255,
        imageUrl: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
      },
    ],
  },
  {
    ownerEmail: 'partner@crosta.ph',
    name: 'SaladStop! Green Hub',
    slug: 'saladstop-green-hub',
    description: 'Crisp farm-to-bowl salads, warm grain bowls, and cold-pressed juices in BGC.',
    cuisines: ['Healthy', 'Salads', 'Bowls'],
    address: 'Central Square, Bonifacio High Street',
    city: 'Taguig',
    lat: 14.5516,
    lng: 121.0508,
    coverImage: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80',
    priceForTwo: 760,
    deliveryFee: 45,
    prepTimeMin: 15,
    ratingAvg: 4.5,
    ratingCount: 162,
    menu: [
      {
        category: 'Signature Salads',
        name: 'Hail Caesar',
        description: 'Crisp romaine, herb-roasted chicken, shaved parmesan, bacon bits, and classic Caesar.',
        price: 365,
        imageUrl: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=600&q=80',
        isBestseller: true,
      },
      {
        category: 'Signature Salads',
        name: 'Oh Crab Lah! Bowl',
        description: 'Romaine, crabsticks, vermicelli, cherry tomatoes, egg, and Singapore chili crab dressing.',
        price: 395,
        imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
        customizationGroups: [SPICE_GROUP],
      },
      {
        category: 'Warm Grain Bowls',
        name: 'Tofu Miso Harvest Bowl',
        description: 'Warm quinoa, glazed tofu, roasted sweet potato, edamame, and sesame-miso dressing.',
        price: 345,
        imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
        isBestseller: true,
      },
      {
        category: 'Warm Grain Bowls',
        name: 'Mediterranean Falafel Wrap',
        description: 'Herb falafel, hummus, cucumber, pickled red onion, and tahini in whole-wheat wrap.',
        price: 325,
        imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Cold-Pressed Juices',
        name: 'Green Glow Juice',
        description: 'Kale, green apple, cucumber, celery, and fresh calamansi.',
        price: 165,
        imageUrl: 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
      {
        category: 'Cold-Pressed Juices',
        name: 'Mango Ginger Immunity',
        description: 'Guimaras mango, carrot, orange, and fresh ginger root.',
        price: 165,
        imageUrl: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=600&q=80',
        isVeg: true,
      },
    ],
  },
];

export function seedDatabase(db: Database.Database): void {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as {
    count: number;
  };
  if (existingUsers.count > 0) {
    return;
  }

  const passwordHash = bcrypt.hashSync('demo1234', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, phone, is_online)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const seedTx = db.transaction(() => {
    const customerId = Number(
      insertUser.run(
        'Maya Santos',
        'maya@crave.ph',
        passwordHash,
        'customer',
        '+63 917 555 0101',
        0
      ).lastInsertRowid
    );

    const manamOwnerId = Number(
      insertUser.run(
        'Chef Marco Reyes',
        'partner@manam.ph',
        passwordHash,
        'restaurant',
        '+63 917 555 0201',
        1
      ).lastInsertRowid
    );

    const mendokoroOwnerId = Number(
      insertUser.run(
        'Kenji Sato',
        'partner@mendokoro.ph',
        passwordHash,
        'restaurant',
        '+63 917 555 0202',
        1
      ).lastInsertRowid
    );

    const crostaOwnerId = Number(
      insertUser.run(
        'Sofia Mendoza',
        'partner@crosta.ph',
        passwordHash,
        'restaurant',
        '+63 917 555 0203',
        1
      ).lastInsertRowid
    );

    const riderId = Number(
      insertUser.run(
        'Kuya Jun Dela Cruz',
        'kuya.jun@crave.ph',
        passwordHash,
        'rider',
        '+63 917 555 0301',
        1
      ).lastInsertRowid
    );

    const ownerByEmail: Record<string, number> = {
      'partner@manam.ph': manamOwnerId,
      'partner@mendokoro.ph': mendokoroOwnerId,
      'partner@crosta.ph': crostaOwnerId,
    };

    const insertRestaurant = db.prepare(`
      INSERT INTO restaurants (
        owner_id, name, slug, description, cuisines, address, city, lat, lng,
        cover_image, price_for_two, delivery_fee, prep_time_min, rating_avg,
        rating_count, is_open, is_promoted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const insertMenuItem = db.prepare(`
      INSERT INTO menu_items (
        restaurant_id, category, name, description, price, image_url,
        is_veg, is_bestseller, is_available, customization_groups
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    let firstRestaurantId = 0;
    let firstMenuItemId = 0;

    for (const r of SEED_RESTAURANTS) {
      const restId = Number(
        insertRestaurant.run(
          ownerByEmail[r.ownerEmail],
          r.name,
          r.slug,
          r.description,
          JSON.stringify(r.cuisines),
          r.address,
          r.city,
          r.lat,
          r.lng,
          r.coverImage,
          r.priceForTwo,
          r.deliveryFee,
          r.prepTimeMin,
          r.ratingAvg,
          r.ratingCount,
          r.isPromoted ? 1 : 0
        ).lastInsertRowid
      );

      if (firstRestaurantId === 0) firstRestaurantId = restId;

      for (const item of r.menu) {
        const itemId = Number(
          insertMenuItem.run(
            restId,
            item.category,
            item.name,
            item.description,
            item.price,
            item.imageUrl,
            item.isVeg ? 1 : 0,
            item.isBestseller ? 1 : 0,
            JSON.stringify(item.customizationGroups ?? [])
          ).lastInsertRowid
        );
        if (firstMenuItemId === 0) firstMenuItemId = itemId;
      }
    }

    // Promo codes
    const insertPromo = db.prepare(`
      INSERT INTO promo_codes (code, description, discount_type, discount_value, min_order, max_discount, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    insertPromo.run('CRAVE20', '20% off orders ₱400+ (up to ₱150)', 'percent', 20, 400, 150);
    insertPromo.run('FREEDEL', '₱60 off delivery on orders ₱300+', 'flat', 60, 300, 60);
    insertPromo.run('MANILA100', '₱100 off feast orders ₱600+', 'flat', 100, 600, 100);

    // Seed one historical completed order & review so history, reviews, and stats look alive immediately
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_code, customer_id, restaurant_id, rider_id, status, kitchen_status,
        delivery_address, delivery_lat, delivery_lng, subtotal, delivery_fee,
        promo_code, discount_amount, tip_amount, total_amount, payment_method,
        payment_status, rider_lat, rider_lng, estimated_minutes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'DELIVERED', 'READY', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GCASH', 'PAID', ?, ?, 25, datetime('now', '-2 hours'), datetime('now', '-90 minutes'))
    `);

    const histOrderId = Number(
      insertOrder.run(
        'CRV-1042',
        customerId,
        firstRestaurantId,
        riderId,
        'Unit 18B, One Serendra, BGC, Taguig',
        14.5498,
        121.0545,
        680,
        59,
        'CRAVE20',
        136,
        40,
        643,
        14.5498,
        121.0545
      ).lastInsertRowid
    );

    db.prepare(`
      INSERT INTO order_items (order_id, menu_item_id, name, unit_price, quantity, selected_addons, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      histOrderId,
      firstMenuItemId,
      'House Crispy Sisig',
      295,
      2,
      JSON.stringify([{ groupId: 'addons', groupName: 'Add Extras', optionId: 'garlic-rice', optionName: 'Garlic Fried Rice', priceDelta: 45 }]),
      680
    );

    db.prepare(`
      INSERT INTO reviews (order_id, customer_id, restaurant_id, rider_id, restaurant_rating, rider_rating, comment)
      VALUES (?, ?, ?, ?, 5, 5, ?)
    `).run(
      histOrderId,
      customerId,
      firstRestaurantId,
      riderId,
      'Still piping hot and super crispy when Kuya Jun arrived! Best sisig in BGC.'
    );
  });

  seedTx();
}

// Allow running directly via `npm run seed`
const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirectRun) {
  const db = createDatabase();
  initSchema(db);
  seedDatabase(db);
  console.log('Crave database seeded successfully.');
  db.close();
}
