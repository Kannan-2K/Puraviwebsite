process.env.NODE_ENV = 'test';
process.env.PORT = '4000';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL = 'postgresql://puravi:test@localhost:5432/puravi_test';
process.env.STOREFRONT_ORIGIN = 'http://localhost:5173';
process.env.ADMIN_ORIGIN = 'http://localhost:5174';
process.env.JWT_CUSTOMER_SECRET = 'test_customer_jwt_secret_minimum_32_characters_long';
process.env.JWT_CUSTOMER_REFRESH_SECRET = 'test_customer_refresh_secret_minimum_32_chars_long';
process.env.JWT_ADMIN_SECRET = 'test_admin_jwt_secret_minimum_32_characters_long_xx';
process.env.JWT_ADMIN_REFRESH_SECRET = 'test_admin_refresh_secret_minimum_32_chars_long_xx';
process.env.TOTP_ENCRYPTION_KEY =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.RAZORPAY_KEY_ID = 'rzp_test_unit';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_unit';
process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_secret_unit';
