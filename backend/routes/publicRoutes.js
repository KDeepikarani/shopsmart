const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { customerOnly } = require('../middleware/auth');
const p = require('../controllers/productController');
const o = require('../controllers/orderController');
const m = require('../controllers/miscController');

router.get('/products', p.listProducts);
router.get('/products/:id', p.getProduct);
router.get('/products/:id/related', p.related);
router.get('/products/:id/reviews', p.listReviews);
router.post('/products/:id/reviews', customerOnly, [body('rating').isInt({ min: 1, max: 5 }).withMessage('Choose a star rating from 1 to 5'), body('comment').trim().isLength({ min: 5, max: 1000 }).withMessage('Review must be 5-1000 characters')], validate, p.addReview);
router.get('/categories', p.listCategories);
router.get('/delivery/options', o.deliveryOptions);
router.post('/newsletter', [body('email').trim().isEmail().withMessage('Enter a valid email address')], validate, m.newsletter);
module.exports = router;
