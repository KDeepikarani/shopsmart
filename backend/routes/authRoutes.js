const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { customerOnly } = require('../middleware/auth');
const c = require('../controllers/authController');
const { MOBILE_RE, PASSWORD_RE } = require('../utils/constants');

const pwRule = (f) => body(f).matches(PASSWORD_RE).withMessage('Password must be 8-64 characters and include an uppercase letter, a lowercase letter and a number');
const email = body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address');

router.post('/register', [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'), email,
  body('mobile').trim().matches(MOBILE_RE).withMessage('Enter a valid 10-digit mobile number'), pwRule('password'),
  body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
  body('terms').equals('true').withMessage('Please accept the terms and conditions').bail().toBoolean()
    .custom((v) => v === true).withMessage('Please accept the terms and conditions')
], validate, c.register);
router.post('/login', [email, body('password').notEmpty().withMessage('Password is required')], validate, c.login);
router.post('/logout', c.logout('customer'));
router.get('/me', c.me('customer'));
router.put('/profile', customerOnly, [body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'), body('mobile').trim().matches(MOBILE_RE).withMessage('Enter a valid 10-digit mobile number')], validate, c.updateProfile);
router.put('/password', customerOnly, [body('currentPassword').notEmpty().withMessage('Enter your current password'), pwRule('newPassword'),
  body('confirmPassword').custom((v, { req }) => v === req.body.newPassword).withMessage('Passwords do not match')], validate, c.changePassword);
router.post('/forgot-password', [email], validate, c.forgotPassword);
router.post('/reset-password', [body('token').isLength({ min: 20 }).withMessage('Invalid reset link'), pwRule('password'),
  body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match')], validate, c.resetPassword);
module.exports = router;
