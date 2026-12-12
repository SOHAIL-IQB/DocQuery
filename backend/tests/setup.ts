// Runs before every test file: isolated in-memory database, no network calls to the LLM.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
process.env.GROQ_API_KEY = '';
process.env.JWT_SECRET = 'test-secret';
