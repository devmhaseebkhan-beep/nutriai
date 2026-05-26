export type FoodCategory =
  | "breads"
  | "rice"
  | "dal"
  | "meat"
  | "vegetables"
  | "eggs"
  | "dairy"
  | "snacks"
  | "drinks";

export interface QuickFoodItem {
  id: string;
  category: FoodCategory;
  name: string;
  nameUrdu: string;
  defaultQty: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const FOOD_CATEGORIES: Array<{
  key: FoodCategory;
  labelEn: string;
  labelUr: string;
}> = [
  { key: "breads", labelEn: "Breads", labelUr: "روٹی" },
  { key: "rice", labelEn: "Rice", labelUr: "چاول" },
  { key: "dal", labelEn: "Dal", labelUr: "دال" },
  { key: "meat", labelEn: "Meat", labelUr: "گوشت" },
  { key: "vegetables", labelEn: "Veg", labelUr: "سبزی" },
  { key: "eggs", labelEn: "Eggs", labelUr: "انڈے" },
  { key: "dairy", labelEn: "Dairy", labelUr: "دودھ" },
  { key: "snacks", labelEn: "Snacks", labelUr: "سنیک" },
  { key: "drinks", labelEn: "Drinks", labelUr: "مشروبات" },
];

export const PAKISTANI_FOODS: QuickFoodItem[] = [
  // Breads / Roti (9)
  { id: "roti", category: "breads", name: "Roti", nameUrdu: "روٹی", defaultQty: 1, unit: "roti", calories: 120, protein: 3, carbs: 22, fat: 2 },
  { id: "naan", category: "breads", name: "Naan", nameUrdu: "نان", defaultQty: 1, unit: "naan", calories: 260, protein: 7, carbs: 45, fat: 5 },
  { id: "paratha-plain", category: "breads", name: "Paratha (Plain)", nameUrdu: "سادہ پرatha", defaultQty: 1, unit: "paratha", calories: 180, protein: 4, carbs: 24, fat: 8 },
  { id: "paratha-aloo", category: "breads", name: "Paratha (Aloo)", nameUrdu: "آلو پرatha", defaultQty: 1, unit: "paratha", calories: 220, protein: 5, carbs: 28, fat: 10 },
  { id: "pao", category: "breads", name: "Pao (4 rotis)", nameUrdu: "پاؤ", defaultQty: 1, unit: "pao", calories: 480, protein: 12, carbs: 88, fat: 8 },
  { id: "bread-slice", category: "breads", name: "Bread Slice", nameUrdu: "بریڈ سلائس", defaultQty: 1, unit: "slice", calories: 75, protein: 2, carbs: 14, fat: 1 },
  { id: "rumali-roti", category: "breads", name: "Rumali Roti", nameUrdu: "رومالی روٹی", defaultQty: 1, unit: "roti", calories: 90, protein: 2, carbs: 16, fat: 2 },
  { id: "kulcha", category: "breads", name: "Kulcha", nameUrdu: "کلچہ", defaultQty: 1, unit: "kulcha", calories: 200, protein: 5, carbs: 32, fat: 6 },
  { id: "sheermal", category: "breads", name: "Sheermal", nameUrdu: "شیرمل", defaultQty: 1, unit: "piece", calories: 240, protein: 5, carbs: 38, fat: 8 },

  // Rice (9)
  { id: "plain-rice", category: "rice", name: "Plain Rice", nameUrdu: "سادہ چاول", defaultQty: 1, unit: "plate", calories: 200, protein: 4, carbs: 44, fat: 1 },
  { id: "chicken-biryani", category: "rice", name: "Chicken Biryani", nameUrdu: "چکن بریانی", defaultQty: 1, unit: "plate", calories: 450, protein: 22, carbs: 55, fat: 16 },
  { id: "beef-biryani", category: "rice", name: "Beef Biryani", nameUrdu: "بیف بریانی", defaultQty: 1, unit: "plate", calories: 520, protein: 24, carbs: 55, fat: 22 },
  { id: "pulao", category: "rice", name: "Pulao", nameUrdu: "پلاؤ", defaultQty: 1, unit: "plate", calories: 380, protein: 12, carbs: 52, fat: 12 },
  { id: "khichdi", category: "rice", name: "Khichdi", nameUrdu: "کھچڑی", defaultQty: 1, unit: "bowl", calories: 280, protein: 10, carbs: 48, fat: 6 },
  { id: "zeera-rice", category: "rice", name: "Zeera Rice", nameUrdu: "زیرہ چاول", defaultQty: 1, unit: "plate", calories: 220, protein: 4, carbs: 46, fat: 3 },
  { id: "tahari", category: "rice", name: "Tahari", nameUrdu: "تحری", defaultQty: 1, unit: "plate", calories: 400, protein: 14, carbs: 58, fat: 12 },
  { id: "kashmiri-pulao", category: "rice", name: "Kashmiri Pulao", nameUrdu: "کشمیری پلاؤ", defaultQty: 1, unit: "plate", calories: 420, protein: 10, carbs: 60, fat: 14 },
  { id: "mutton-biryani", category: "rice", name: "Mutton Biryani", nameUrdu: "مٹن بریانی", defaultQty: 1, unit: "plate", calories: 550, protein: 26, carbs: 54, fat: 24 },

  // Dal / Lentils (9)
  { id: "daal-mash", category: "dal", name: "Daal Mash", nameUrdu: "دال ماش", defaultQty: 1, unit: "bowl", calories: 180, protein: 10, carbs: 24, fat: 5 },
  { id: "daal-chana", category: "dal", name: "Daal Chana", nameUrdu: "دال چنا", defaultQty: 1, unit: "bowl", calories: 190, protein: 11, carbs: 26, fat: 4 },
  { id: "daal-moong", category: "dal", name: "Daal Moong", nameUrdu: "دال مونگ", defaultQty: 1, unit: "bowl", calories: 160, protein: 9, carbs: 22, fat: 4 },
  { id: "rajma", category: "dal", name: "Rajma", nameUrdu: "راجما", defaultQty: 1, unit: "bowl", calories: 200, protein: 12, carbs: 28, fat: 5 },
  { id: "daal-masoor", category: "dal", name: "Daal Masoor", nameUrdu: "دال مسور", defaultQty: 1, unit: "bowl", calories: 170, protein: 10, carbs: 24, fat: 3 },
  { id: "chana-dal-fry", category: "dal", name: "Chana Dal Fry", nameUrdu: "چنا دال فرائی", defaultQty: 1, unit: "bowl", calories: 210, protein: 11, carbs: 28, fat: 7 },
  { id: "lobia", category: "dal", name: "Lobia", nameUrdu: "لوبیا", defaultQty: 1, unit: "bowl", calories: 185, protein: 11, carbs: 26, fat: 4 },
  { id: "mixed-daal", category: "dal", name: "Mixed Daal", nameUrdu: "مکس دال", defaultQty: 1, unit: "bowl", calories: 175, protein: 10, carbs: 25, fat: 4 },
  { id: "daal-makhani", category: "dal", name: "Daal Makhani", nameUrdu: "دال مکھنی", defaultQty: 1, unit: "bowl", calories: 240, protein: 10, carbs: 26, fat: 10 },

  // Meat (9)
  { id: "chicken-curry", category: "meat", name: "Chicken Curry", nameUrdu: "چکن کری", defaultQty: 1, unit: "serving", calories: 280, protein: 28, carbs: 8, fat: 16 },
  { id: "beef-curry", category: "meat", name: "Beef Curry", nameUrdu: "بیف کری", defaultQty: 1, unit: "serving", calories: 350, protein: 30, carbs: 6, fat: 22 },
  { id: "mutton-curry", category: "meat", name: "Mutton Curry", nameUrdu: "مٹن کری", defaultQty: 1, unit: "serving", calories: 380, protein: 32, carbs: 6, fat: 24 },
  { id: "qeema", category: "meat", name: "Qeema", nameUrdu: "قیمہ", defaultQty: 1, unit: "serving", calories: 320, protein: 26, carbs: 8, fat: 20 },
  { id: "seekh-kebab", category: "meat", name: "Seekh Kebab", nameUrdu: "سیخ کباب", defaultQty: 1, unit: "piece", calories: 180, protein: 16, carbs: 4, fat: 12 },
  { id: "chicken-tikka", category: "meat", name: "Chicken Tikka", nameUrdu: "چکن تکہ", defaultQty: 1, unit: "piece", calories: 150, protein: 22, carbs: 2, fat: 6 },
  { id: "karahi-chicken", category: "meat", name: "Karahi Chicken", nameUrdu: "کڑاہی چکن", defaultQty: 1, unit: "serving", calories: 340, protein: 30, carbs: 10, fat: 20 },
  { id: "nihari", category: "meat", name: "Nihari", nameUrdu: "نہاری", defaultQty: 1, unit: "bowl", calories: 420, protein: 28, carbs: 12, fat: 28 },
  { id: "haleem", category: "meat", name: "Haleem", nameUrdu: "حلیم", defaultQty: 1, unit: "bowl", calories: 380, protein: 22, carbs: 40, fat: 14 },

  // Vegetables (9)
  { id: "aloo-sabzi", category: "vegetables", name: "Aloo Sabzi", nameUrdu: "آلو سبزی", defaultQty: 1, unit: "serving", calories: 140, protein: 3, carbs: 22, fat: 5 },
  { id: "bhindi", category: "vegetables", name: "Bhindi", nameUrdu: "بھنڈی", defaultQty: 1, unit: "serving", calories: 120, protein: 3, carbs: 14, fat: 6 },
  { id: "karela", category: "vegetables", name: "Karela", nameUrdu: "کریلا", defaultQty: 1, unit: "serving", calories: 90, protein: 2, carbs: 10, fat: 5 },
  { id: "palak", category: "vegetables", name: "Palak", nameUrdu: "پالک", defaultQty: 1, unit: "serving", calories: 100, protein: 4, carbs: 8, fat: 6 },
  { id: "mix-veg", category: "vegetables", name: "Mix Veg", nameUrdu: "مکس سبزی", defaultQty: 1, unit: "serving", calories: 130, protein: 4, carbs: 16, fat: 6 },
  { id: "baingan", category: "vegetables", name: "Baingan", nameUrdu: "بینگن", defaultQty: 1, unit: "serving", calories: 110, protein: 2, carbs: 12, fat: 6 },
  { id: "aloo-gobhi", category: "vegetables", name: "Aloo Gobhi", nameUrdu: "آلو گوبھی", defaultQty: 1, unit: "serving", calories: 135, protein: 4, carbs: 18, fat: 6 },
  { id: "shimla-mirch", category: "vegetables", name: "Shimla Mirch", nameUrdu: "شملہ مرچ", defaultQty: 1, unit: "serving", calories: 115, protein: 3, carbs: 12, fat: 6 },
  { id: "saag", category: "vegetables", name: "Saag", nameUrdu: "ساگ", defaultQty: 1, unit: "serving", calories: 105, protein: 5, carbs: 10, fat: 5 },

  // Eggs (8)
  { id: "boiled-egg", category: "eggs", name: "Boiled Egg", nameUrdu: "ابلا انڈا", defaultQty: 1, unit: "egg", calories: 78, protein: 6, carbs: 1, fat: 5 },
  { id: "fried-egg", category: "eggs", name: "Fried Egg", nameUrdu: "فرائی انڈا", defaultQty: 1, unit: "egg", calories: 120, protein: 6, carbs: 1, fat: 10 },
  { id: "omelette-2", category: "eggs", name: "Omelette (2 egg)", nameUrdu: "آملیٹ (2 انڈے)", defaultQty: 1, unit: "omelette", calories: 220, protein: 14, carbs: 2, fat: 18 },
  { id: "anda-bhurji", category: "eggs", name: "Anda Bhurji", nameUrdu: "انڈا بھرجی", defaultQty: 1, unit: "serving", calories: 200, protein: 12, carbs: 4, fat: 16 },
  { id: "half-fry", category: "eggs", name: "Half Fry", nameUrdu: "ہاف فرائی", defaultQty: 1, unit: "egg", calories: 110, protein: 6, carbs: 1, fat: 9 },
  { id: "egg-curry", category: "eggs", name: "Egg Curry", nameUrdu: "انڈے کی کری", defaultQty: 1, unit: "serving", calories: 240, protein: 14, carbs: 8, fat: 16 },
  { id: "boiled-egg-2", category: "eggs", name: "Boiled Egg (2)", nameUrdu: "ابلا انڈا (2)", defaultQty: 2, unit: "eggs", calories: 156, protein: 12, carbs: 2, fat: 10 },
  { id: "scrambled-egg", category: "eggs", name: "Scrambled Egg", nameUrdu: "سکرامبل انڈا", defaultQty: 1, unit: "serving", calories: 180, protein: 12, carbs: 2, fat: 14 },

  // Dairy (9)
  { id: "milk-glass", category: "dairy", name: "Milk (1 glass)", nameUrdu: "دودھ (1 گلاس)", defaultQty: 1, unit: "glass", calories: 150, protein: 8, carbs: 12, fat: 8 },
  { id: "dahi-katori", category: "dairy", name: "Dahi (1 katori)", nameUrdu: "دہی (1 کٹوری)", defaultQty: 1, unit: "katori", calories: 100, protein: 6, carbs: 8, fat: 4 },
  { id: "lassi", category: "dairy", name: "Lassi", nameUrdu: "لسی", defaultQty: 1, unit: "glass", calories: 180, protein: 6, carbs: 22, fat: 6 },
  { id: "chai-milk", category: "dairy", name: "Chai with Milk", nameUrdu: "دودھ والی چائے", defaultQty: 1, unit: "cup", calories: 80, protein: 3, carbs: 10, fat: 3 },
  { id: "sweet-lassi", category: "dairy", name: "Sweet Lassi", nameUrdu: "میٹھی لسی", defaultQty: 1, unit: "glass", calories: 220, protein: 6, carbs: 32, fat: 6 },
  { id: "paneer-100g", category: "dairy", name: "Paneer (100g)", nameUrdu: "پنیر", defaultQty: 1, unit: "100g", calories: 260, protein: 18, carbs: 4, fat: 20 },
  { id: "buttermilk", category: "dairy", name: "Buttermilk", nameUrdu: "چھاچھ", defaultQty: 1, unit: "glass", calories: 60, protein: 4, carbs: 6, fat: 2 },
  { id: "khoya-50g", category: "dairy", name: "Khoya (50g)", nameUrdu: "کھoya", defaultQty: 1, unit: "50g", calories: 180, protein: 6, carbs: 14, fat: 12 },
  { id: "rabri", category: "dairy", name: "Rabri", nameUrdu: "ربڑی", defaultQty: 1, unit: "katori", calories: 200, protein: 6, carbs: 24, fat: 10 },

  // Snacks (9)
  { id: "samosa", category: "snacks", name: "Samosa", nameUrdu: "سموسہ", defaultQty: 1, unit: "piece", calories: 150, protein: 4, carbs: 18, fat: 8 },
  { id: "pakora", category: "snacks", name: "Pakora", nameUrdu: "پکوڑا", defaultQty: 1, unit: "piece", calories: 80, protein: 2, carbs: 8, fat: 5 },
  { id: "biscuit", category: "snacks", name: "Biscuit", nameUrdu: "بسکٹ", defaultQty: 1, unit: "piece", calories: 50, protein: 1, carbs: 7, fat: 2 },
  { id: "banana", category: "snacks", name: "Banana", nameUrdu: "کیلا", defaultQty: 1, unit: "piece", calories: 105, protein: 1, carbs: 27, fat: 0 },
  { id: "apple", category: "snacks", name: "Apple", nameUrdu: "سیب", defaultQty: 1, unit: "piece", calories: 95, protein: 0, carbs: 25, fat: 0 },
  { id: "orange", category: "snacks", name: "Orange", nameUrdu: "مالٹا", defaultQty: 1, unit: "piece", calories: 62, protein: 1, carbs: 15, fat: 0 },
  { id: "nimko", category: "snacks", name: "Nimko", nameUrdu: "نمکو", defaultQty: 1, unit: "handful", calories: 120, protein: 3, carbs: 14, fat: 6 },
  { id: "samosa-chaat", category: "snacks", name: "Samosa Chaat", nameUrdu: "سموسہ چاٹ", defaultQty: 1, unit: "plate", calories: 280, protein: 6, carbs: 36, fat: 12 },
  { id: "jalebi", category: "snacks", name: "Jalebi", nameUrdu: "جلیبی", defaultQty: 1, unit: "piece", calories: 150, protein: 1, carbs: 30, fat: 4 },

  // Drinks (9)
  { id: "coke-can", category: "drinks", name: "Coke (1 can)", nameUrdu: "کوک (1 کین)", defaultQty: 1, unit: "can", calories: 140, protein: 0, carbs: 39, fat: 0 },
  { id: "juice-glass", category: "drinks", name: "Juice (1 glass)", nameUrdu: "جوس (1 گلاس)", defaultQty: 1, unit: "glass", calories: 110, protein: 1, carbs: 26, fat: 0 },
  { id: "water", category: "drinks", name: "Water", nameUrdu: "پانی", defaultQty: 1, unit: "glass", calories: 0, protein: 0, carbs: 0, fat: 0 },
  { id: "green-tea", category: "drinks", name: "Green Tea", nameUrdu: "گرین ٹی", defaultQty: 1, unit: "cup", calories: 2, protein: 0, carbs: 0, fat: 0 },
  { id: "lemonade", category: "drinks", name: "Lemonade", nameUrdu: "لیموں پانی", defaultQty: 1, unit: "glass", calories: 90, protein: 0, carbs: 22, fat: 0 },
  { id: "rooh-afza", category: "drinks", name: "Rooh Afza", nameUrdu: "روح افزا", defaultQty: 1, unit: "glass", calories: 120, protein: 0, carbs: 30, fat: 0 },
  { id: "coffee", category: "drinks", name: "Coffee", nameUrdu: "کافی", defaultQty: 1, unit: "cup", calories: 50, protein: 1, carbs: 6, fat: 2 },
  { id: "doodh-soda", category: "drinks", name: "Doodh Soda", nameUrdu: "دودھ سوڈا", defaultQty: 1, unit: "glass", calories: 160, protein: 4, carbs: 24, fat: 5 },
  { id: "black-tea", category: "drinks", name: "Black Tea", nameUrdu: "کالی چائے", defaultQty: 1, unit: "cup", calories: 5, protein: 0, carbs: 1, fat: 0 },
];
