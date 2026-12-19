// Everything here needs a logged-in CUSTOMER.
const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { customerOnly } = require('../middleware/auth');
const cart = require('../controllers/cartController');
const wish = require('../controllers/wishlistController');
const addr = require('../controllers/addressController');
const ord = require('../controllers/orderController');
const pay = require('../controllers/paymentController');
const { MOBILE_RE, PINCODE_RE, STATES } = require('../utils/constants');
router.use(customerOnly);

// cart
router.get('/cart', cart.getCart);
router.get('/cart/count', cart.getCount);
router.post('/cart', [body('productId').notEmpty().withMessage('Product is required'), body('quantity').optional().isInt({ min: 1, max: 10 }).withMessage('Quantity must be 1-10')], validate, cart.add);
router.put('/cart/items/:itemId', cart.updateQty);
router.delete('/cart/items/:itemId', cart.removeItem);
router.delete('/cart', cart.clear);

// wishlist
router.get('/wishlist', wish.get);
router.get('/wishlist/ids', wish.ids);
router.get('/wishlist/count', wish.count);
router.post('/wishlist', wish.add);
router.post('/wishlist/:productId/move-to-cart', wish.moveToCart);
router.delete('/wishlist/:productId', wish.remove);

// addresses
const addrRules = [
  body('fullName').trim().isLength({ min: 2, max: 60 }).withMessage('Enter the full name'),
  body('mobile').trim().matches(MOBILE_RE).withMessage('Enter a valid 10-digit mobile number'),
  body('house').trim().notEmpty().withMessage('House / flat number is required'),
  body('street').trim().notEmpty().withMessage('Street is required'),
  body('area').trim().notEmpty().withMessage('Area is required'),
  body('city').trim().isLength({ min: 2 }).withMessage('City is required').matches(/^[A-Za-z .'-]+$/).withMessage('City can contain letters only'),
  body('state').isIn(STATES).withMessage('Select a valid state'),
  body('pincode').trim().matches(PINCODE_RE).withMessage('Enter a valid 6-digit pincode')
];
router.get('/addresses', addr.list);
router.post('/addresses', addrRules, validate, addr.create);
router.put('/addresses/:id', addrRules, validate, addr.update);
router.delete('/addresses/:id', addr.remove);

// orders
router.post('/orders/preview', ord.preview);
router.post('/orders', ord.placeCod);
router.get('/orders', ord.list);
router.get('/orders/:orderId', ord.get);
router.get('/orders/:orderId/tracking', ord.tracking);
router.post('/orders/:orderId/cancel', [body('reason').optional().trim().isLength({ max: 300 })], validate, ord.cancel);
router.post('/orders/:orderId/return', [body('reason').trim().isLength({ min: 5, max: 300 }).withMessage('Please tell us why you want to return (5+ characters)')], validate, ord.requestReturn);
router.get('/notifications', ord.notifications);

// payments (the webhook is registered separately in server.js because it needs the raw body)
router.post('/payments/create-order', pay.createOrder);
router.post('/payments/verify', [body('razorpay_order_id').notEmpty(), body('razorpay_payment_id').notEmpty(), body('razorpay_signature').notEmpty()], validate, pay.verify);
router.post('/payments/failed', pay.failed);
router.get('/payments/history', pay.history);
module.exports = router;
