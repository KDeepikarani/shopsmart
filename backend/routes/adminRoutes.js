const router = require('express').Router();
const multer = require('multer');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { adminOnly } = require('../middleware/auth');
const auth = require('../controllers/authController');
const p = require('../controllers/productController');
const a = require('../controllers/adminController');
const m = require('../controllers/miscController');

// ---- public admin endpoints (login only) ----
router.post('/auth/login', [body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email'), body('password').notEmpty().withMessage('Password is required')], validate, auth.adminLogin);
router.post('/auth/logout', auth.logout('admin'));
router.get('/auth/me', auth.me('admin'));

// ---- EVERYTHING BELOW REQUIRES AN ADMIN (checked on the server) ----
router.use(adminOnly);
router.get('/dashboard', a.dashboard);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (req, file, cb) => (m.EXT[file.mimetype] ? cb(null, true) : cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed'))) });
router.post('/upload', upload.array('images', 6), m.uploadImages);

router.get('/products', p.adminListProducts);
router.post('/products', p.createProduct);
router.put('/products/:id', p.updateProduct);
router.delete('/products/:id', p.deleteProduct);

router.get('/categories', (req, res, next) => { req.isAdmin = true; req.query.all = 'true'; next(); }, p.listCategories);
router.post('/categories', [body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Category name must be 2-50 characters')], validate, p.createCategory);
router.put('/categories/:id', p.updateCategory);
router.delete('/categories/:id', p.deleteCategory);

router.get('/orders', a.orders);
router.get('/orders/:orderId', a.orderDetail);
router.put('/orders/:orderId/status', [body('status').notEmpty().withMessage('Choose a status')], validate, a.updateOrderStatus);
router.get('/shipments', a.shipments);
router.put('/orders/:orderId/shipment', a.updateShipment);

router.get('/payments', a.payments);
router.post('/payments/:id/refund', a.refund);

router.get('/users', a.users);
router.get('/users/:id', a.userDetail);
router.patch('/users/:id/status', a.setUserStatus);

router.get('/inventory', a.inventory);
router.get('/inventory/logs', a.inventoryLogs);
router.patch('/inventory/:id', a.updateStock);

router.get('/reviews', a.reviews);
router.delete('/reviews/:id', a.deleteReview);
router.get('/settings', a.getSettings);
router.put('/settings', a.saveSettings);
module.exports = router;
