// Validates required environment variables at startup so misconfigurations fail fast.

const REQUIRED_ENV_VARS = ['MONGO_URI', 'JWT_SECRET'];

// Checks that required environment variables are present and exits cleanly if any are missing.
function validateEnv() {
  const missingVars = REQUIRED_ENV_VARS.filter(
    (varName) => !process.env[varName] || !process.env[varName].trim()
  );

  if (missingVars.length > 0) {
    console.error(`Missing required environment variable(s): ${missingVars.join(', ')}`);
    process.exit(1);
  }
}

export default validateEnv;
