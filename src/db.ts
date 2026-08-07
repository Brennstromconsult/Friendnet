import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

export const prisma = new PrismaClient();

// Separate pg pool for the session store (connect-pg-simple manages its own queries)
export const pgPool = new Pool({ connectionString: process.env.DATABASE_URL });
