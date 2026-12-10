// Test-only configuration. Never used by the production start command.
process.env.NODE_ENV ||= "test";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/marketpulse_test";
process.env.JWT_SECRET ||= "marketpulse-test-only-secret-value-at-least-32-chars";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
