/**
 * Creates the admin account (if missing) and one open invite code.
 * The admin password is printed ONCE to the terminal — save it somewhere
 * safe and change it after first login. Never written to disk.
 */
import "../src/env";
import { randomBytes } from "crypto";
import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME ?? "admin";
  const email = process.env.ADMIN_EMAIL ?? "admin@example.com";

  let admin = await prisma.user.findUnique({ where: { username } });
  if (!admin) {
    const password = randomBytes(12).toString("base64url");
    admin = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
        isAdmin: true,
        profile: { create: { displayName: username } },
      },
    });
    console.log(`Admin created:  username=${username}  password=${password}`);
    console.log("(shown once — save it somewhere safe, change after first login)");
  } else {
    console.log(`Admin '${username}' already exists, leaving it alone.`);
  }

  const code = randomBytes(9).toString("base64url");
  await prisma.invite.create({
    data: {
      code,
      createdBy: admin.id,
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });
  console.log(`Open invite: /register?code=${code}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
