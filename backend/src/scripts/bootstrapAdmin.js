import { connectDatabase } from "../config/database.js";
import { bootstrapAdmin } from "../services/authService.js";
await connectDatabase();
await bootstrapAdmin();
console.log("Bootstrap admin check completed. Remove bootstrap credentials from the environment after use.");
process.exit(0);