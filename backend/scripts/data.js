// Shared catalogue data used by seed.js and generate-images.js
const slugify = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const CATEGORIES = [
  { name: 'Electronics', icon: 'bi-phone', colors: ['#2874F0', '#172337'] },
  { name: 'Fashion', icon: 'bi-stars', colors: ['#d946ef', '#6d28d9'] },
  { name: 'Clothing', icon: 'bi-bag', colors: ['#0ea5e9', '#1e3a8a'] },
  { name: 'Footwear', icon: 'bi-bootstrap', colors: ['#f97316', '#9a3412'] },
  { name: 'Home & Kitchen', icon: 'bi-house-heart', colors: ['#10b981', '#065f46'] },
  { name: 'Beauty', icon: 'bi-brush', colors: ['#f43f5e', '#9f1239'] },
  { name: 'Books', icon: 'bi-book', colors: ['#a16207', '#451a03'] },
  { name: 'Sports', icon: 'bi-trophy', colors: ['#16a34a', '#14532d'] },
  { name: 'Accessories', icon: 'bi-watch', colors: ['#8b5cf6', '#312e81'] }
].map((c) => ({ ...c, slug: slugify(c.name), description: `Shop the best of ${c.name}` }));

const S = ['S', 'M', 'L', 'XL'], SH = ['6', '7', '8', '9', '10'];
// [category, emoji, name, brand, mrp, price, stock, rating, reviews, sold, flags(F=featured,T=trending), colors, sizes, specs, description, returnDays]
const RAW = [
  ['Electronics','📱','Nova X5 5G Smartphone (128 GB)','Nova',24999,19999,40,4.4,2310,860,'FT',['Midnight Black','Ocean Blue'],[],{Display:'6.6" AMOLED, 120 Hz',Processor:'Octa-core 5G chipset',RAM:'8 GB',Storage:'128 GB',Camera:'50 MP + 8 MP rear, 16 MP front',Battery:'5000 mAh, 33W fast charging',Warranty:'1 year manufacturer warranty'},'A fast 5G smartphone with a bright AMOLED display, a 50 MP camera and a battery that lasts all day.',7],
  ['Electronics','💻','Zenix Air 14 Laptop (i5, 16 GB, 512 GB SSD)','Zenix',62999,52999,18,4.5,980,240,'FT',['Silver','Space Grey'],[],{Display:'14" Full HD IPS',Processor:'Intel Core i5 12th Gen',RAM:'16 GB DDR4',Storage:'512 GB NVMe SSD',Weight:'1.35 kg',OS:'Windows 11 Home',Warranty:'1 year onsite warranty'},'A light and powerful laptop for students and professionals with all-day battery life and a crisp display.',10],
  ['Electronics','🎧','Pulse Pro Wireless Headphones','Pulse',5999,2999,120,4.3,5420,2100,'T',['Black','White','Blue'],[],{Type:'Over-ear, Bluetooth 5.3',Battery:'Up to 40 hours',Features:'Active noise cancellation, mic',Charging:'USB-C fast charge',Warranty:'1 year'},'Immersive sound with active noise cancellation and 40 hours of playtime on a single charge.',7],
  ['Electronics','⌚','FitBand Active Smartwatch','FitBand',6999,3499,75,4.1,3105,1500,'F',['Black','Rose Gold'],[],{Display:'1.69" colour touch',Battery:'Up to 10 days',Sensors:'Heart rate, SpO2, sleep tracking',Water:'IP68 water resistant',Compatibility:'Android & iOS'},'Track your steps, heart rate and sleep with a stylish smartwatch that lasts up to 10 days.',7],
  ['Electronics','🔊','Boom Mini Bluetooth Speaker','Boom',2999,1499,90,4.2,4410,1900,'T',['Black','Red','Teal'],[],{Output:'12 W stereo',Battery:'12 hours',Connectivity:'Bluetooth 5.0, AUX',Water:'IPX7 waterproof'},'A pocket-sized waterproof speaker with surprisingly big sound for parties, trips and the beach.',7],
  ['Electronics','📺','Vista 43" 4K Smart LED TV','Vista',39999,27999,12,4.4,1650,310,'F',['Black'],[],{Size:'43 inch (108 cm)',Resolution:'4K Ultra HD, 3840x2160',Smart:'Android TV with Chromecast',Ports:'3 HDMI, 2 USB',Sound:'20 W Dolby Audio',Warranty:'1 year + 1 year on panel'},'Enjoy movies and streaming in stunning 4K with a smart TV that comes with all your favourite apps.',10],
  ['Fashion','👘','Cotton Kurta Set with Dupatta','Ethnix',2499,1299,60,4.2,870,420,'F',['Mustard','Maroon','Teal'],S,{Fabric:'100% cotton',Fit:'Regular',Includes:'Kurta, pants and dupatta',Care:'Machine wash cold'},'A breathable cotton kurta set with a printed dupatta, perfect for festivals and everyday wear.',7],
  ['Fashion','🥻','Silk Blend Festive Saree','Ethnix',4999,2799,25,4.5,610,190,'T',['Royal Blue','Green','Pink'],[],{Fabric:'Silk blend',Length:'5.5 m with blouse piece',Work:'Woven zari border',Care:'Dry clean only'},'A graceful silk-blend saree with a rich zari border and a matching blouse piece.',7],
  ['Clothing','👕','Classic Cotton Round-Neck T-Shirt','Urbano',999,449,300,4.1,8900,5200,'T',['White','Black','Navy','Olive'],S,{Fabric:'100% combed cotton',Fit:'Regular fit',Neck:'Round neck',Care:'Machine wash'},'A soft everyday t-shirt in premium combed cotton that keeps its shape wash after wash.',7],
  ['Clothing','👖','Slim Fit Stretch Jeans','Denimo',2499,1199,140,4.0,3320,1400,'F',['Dark Blue','Light Blue','Black'],['28','30','32','34','36'],{Fabric:'98% cotton, 2% elastane',Fit:'Slim',Rise:'Mid rise',Care:'Machine wash cold'},'Comfortable stretch denim with a modern slim fit that goes with everything.',7],
  ['Clothing','🧥','Fleece Zip-Up Hoodie','Urbano',2199,1099,85,4.3,1980,760,'',['Grey','Black','Maroon'],S,{Fabric:'Cotton-polyester fleece',Fit:'Relaxed',Pockets:'2 side pockets',Care:'Machine wash'},'A cosy fleece hoodie with a full zip and soft lining for chilly evenings.',7],
  ['Footwear','👟','AirRun Lightweight Running Shoes','StrideX',3999,1999,95,4.3,6150,2800,'FT',['Black/Red','Grey/Blue'],SH,{Upper:'Breathable mesh',Sole:'EVA cushioned',Use:'Running & gym',Closure:'Lace-up'},'Lightweight running shoes with cushioned soles and breathable mesh for long comfortable runs.',10],
  ['Footwear','🩴','Comfort Flex Slide Sandals','StrideX',999,499,200,4.0,2750,1700,'',['Black','Navy'],SH,{Material:'Soft EVA foam',Style:'Slide',Care:'Wipe clean',Use:'Casual / home'},'Super-soft slide sandals that are easy on your feet, perfect for home and short walks.',7],
  ['Footwear','👞','Classic Leather Formal Shoes','Oxford&Co',3499,2199,45,4.2,890,330,'',['Black','Brown'],SH,{Upper:'Genuine leather',Sole:'TPR',Closure:'Lace-up',Use:'Formal / office'},'Handsome leather formal shoes with a cushioned insole for long office days.',7],
  ['Home & Kitchen','🍹','Turbo 750W Mixer Grinder (3 Jars)','KitchenPro',4499,2699,55,4.3,7600,2400,'T',['White/Blue'],[],{Power:'750 W',Jars:'3 stainless steel jars',Speed:'3-speed + pulse',Warranty:'2 years on product, 5 years on motor'},'A powerful 750W mixer grinder with three jars for grinding, mixing and blending everything.',7],
  ['Home & Kitchen','🍟','AirCrisp 4.2L Digital Air Fryer','KitchenPro',9999,5499,30,4.4,2240,640,'F',['Black'],[],{Capacity:'4.2 litres',Power:'1500 W',Controls:'Digital touch, 8 presets',Temperature:'80-200 C'},'Cook crispy fries, snacks and more with up to 90% less oil using rapid air technology.',7],
  ['Home & Kitchen','☕','Steel Electric Kettle 1.8L','HomeEase',1799,899,150,4.1,9300,3900,'',['Silver'],[],{Capacity:'1.8 litres',Power:'1500 W',Body:'Stainless steel',Safety:'Auto shut-off, boil-dry protection'},'Boil water in minutes with a stainless-steel electric kettle that switches off automatically.',7],
  ['Home & Kitchen','🧹','CleanMate Cordless Vacuum Cleaner','HomeEase',7999,4999,22,4.2,1120,380,'',['Grey/Orange'],[],{Suction:'12 kPa',Runtime:'Up to 40 minutes',Bin:'0.6 L dust cup',Weight:'1.5 kg'},'A light cordless vacuum with strong suction for floors, sofas and cars.',7],
  ['Beauty','💄','Velvet Matte Lipstick - Rosewood','GlowUp',799,449,200,4.2,4100,2600,'T',['Rosewood','Ruby Red','Nude Pink'],[],{Finish:'Matte',Weight:'4.2 g',Wear:'Up to 8 hours',Type:'Dermatologically tested'},'A richly pigmented matte lipstick that feels comfortable and lasts through the day.',0],
  ['Beauty','🧴','Aura Eau de Parfum 100 ml','Aura',2499,1499,80,4.4,1530,720,'F',[],[],{Volume:'100 ml',Notes:'Citrus, jasmine, musk',Longevity:'6-8 hours',Gender:'Unisex'},'A fresh, long-lasting fragrance with citrus top notes and a warm musky finish.',0],
  ['Beauty','🧼','Vitamin C Brightening Face Wash','GlowUp',399,249,250,4.1,6200,3300,'',[],[],{Volume:'150 ml',SkinType:'All skin types',KeyIngredient:'Vitamin C',Free:'Paraben & sulphate free'},'A gentle daily face wash with vitamin C that cleans deeply and leaves skin fresh.',0],
  ['Books','📚','Atomic Habits - James Clear','Penguin Random House',799,479,150,4.8,12500,6800,'FT',[],[],{Author:'James Clear',Language:'English',Format:'Paperback',Pages:'320'},'A practical guide to building good habits and breaking bad ones through tiny daily changes.',7],
  ['Books','📖','The Alchemist - Paulo Coelho','HarperCollins',399,299,180,4.6,9800,5400,'T',[],[],{Author:'Paulo Coelho',Language:'English',Format:'Paperback',Pages:'208'},'A beloved story of a shepherd boy who follows his dreams across the desert in search of treasure.',7],
  ['Books','📘','Wings of Fire - A.P.J. Abdul Kalam','Universities Press',350,260,130,4.7,7300,3900,'',[],[],{Author:'A.P.J. Abdul Kalam with Arun Tiwari',Language:'English',Format:'Paperback',Pages:'180'},'The inspiring autobiography of Dr. A.P.J. Abdul Kalam, from a small town to the heights of Indian science.',7],
  ['Sports','🏏','Kashmir Willow Cricket Bat','SportsPro',2499,1599,40,4.1,860,310,'',['Natural'],['Short Handle','Full Size'],{Wood:'Kashmir willow',Weight:'1100-1200 g',Grip:'Rubber',Use:'Leather & tennis ball'},'A well-balanced Kashmir willow bat for practice and weekend matches.',7],
  ['Sports','⚽','Pro Match Football (Size 5)','SportsPro',1299,799,110,4.3,2120,1250,'F',['White/Black'],[],{Size:'5',Material:'PU leather, machine-stitched',Bladder:'Butyl',Use:'Grass & turf'},'A durable size-5 football with good bounce, made for training and matches.',7],
  ['Sports','🧘','Anti-Skid Yoga Mat 6 mm','FlexFit',1499,699,170,4.2,3980,2300,'T',['Purple','Teal','Black'],[],{Thickness:'6 mm',Size:'183 x 61 cm',Material:'Eco-friendly TPE',Extras:'Carry strap included'},'A cushioned, anti-skid yoga mat that gives your joints comfort and your poses a firm grip.',7],
  ['Sports','🏋️','Adjustable Dumbbell Set 20 kg','FlexFit',3999,2499,35,4.3,1450,520,'',['Black'],[],{TotalWeight:'20 kg (2 x 10 kg)',Handle:'Anti-slip grip',Use:'Home gym',Adjustable:'Yes, with weight plates'},'Build strength at home with an adjustable dumbbell set that stores neatly.',7],
  ['Accessories','👛','Genuine Leather Bi-fold Wallet','Oxford&Co',1299,649,120,4.1,5300,2900,'',['Brown','Black'],[],{Material:'Genuine leather',Slots:'6 card slots, 2 note compartments',Closure:'Bi-fold',Extras:'Gift box'},'A slim genuine-leather wallet with plenty of space for your cards and cash.',7],
  ['Accessories','🎒','Urban 30L Laptop Backpack','TrailMate',2199,1099,90,4.3,6700,3100,'T',['Black','Grey','Navy'],[],{Capacity:'30 litres',Laptop:'Fits up to 15.6"',Features:'USB charging port, rain cover',Material:'Water-resistant polyester'},'A roomy, water-resistant backpack with a padded laptop sleeve and a built-in USB charging port.',7],
  ['Accessories','🕶️','Polarized Aviator Sunglasses','ShadeCo',1999,899,100,4.0,2240,1100,'',['Gold/Green','Black'],[],{Lens:'Polarized, UV400',Frame:'Lightweight metal',Includes:'Case and cleaning cloth'},'Classic aviator sunglasses with polarized lenses that cut glare and protect against UV.',7]
];

const PRODUCTS = RAW.map(([category, emoji, name, brand, mrp, price, stock, rating, numReviews, sold, flags, colors, sizes, specs, description, returnDays]) => ({
  category, emoji, name, brand, mrp, price, stock, rating, numReviews, sold, isFeatured: flags.includes('F'), isTrending: flags.includes('T'), colors, sizes,
  specifications: Object.entries(specs).map(([key, value]) => ({ key: key.replace(/([a-z])([A-Z])/g, '$1 $2'), value })), description, returnDays,
  tags: [category.toLowerCase(), brand.toLowerCase(), ...name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2)],
  slug: slugify(name),
  returnPolicy: returnDays ? `${returnDays}-day easy return if the product is unused and in its original packaging.` : 'This product is not returnable because of hygiene reasons.',
  sellerName: 'ShopSmart Retail'
}));
module.exports = { CATEGORIES, PRODUCTS, slugify };
