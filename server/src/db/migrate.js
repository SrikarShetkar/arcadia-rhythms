import { migrate, db } from "./index.js";

migrate();
console.log("Migration complete.");
db.close();
