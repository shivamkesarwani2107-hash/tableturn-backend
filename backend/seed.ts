import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./db";

async function main() {
  const company = await prisma.company.upsert({ where: { slug: process.env.COMPANY_SLUG ?? "sunset-shacks" }, update: {}, create: { name: "Sunset Shacks LLP", slug: process.env.COMPANY_SLUG ?? "sunset-shacks" } });
  const outletNames = [{ name: "Calangute", slug: "calangute" }, { name: "Baga", slug: "baga" }, { name: "Anjuna", slug: "anjuna" }, { name: "Morjim", slug: "morjim" }];
  const outlets = [];
  for (const value of outletNames) {
    const outlet = await prisma.outlet.upsert({ where: { companyId_slug: { companyId: company.id, slug: value.slug } }, update: {}, create: { companyId: company.id, name: value.name, slug: value.slug } });
    outlets.push(outlet);
    for (let n = 1; n <= 25; n++) await prisma.servicePlace.upsert({ where: { outletId_type_label: { outletId: outlet.id, type: "TABLE", label: `Table ${n}` } }, update: {}, create: { outletId: outlet.id, type: "TABLE", label: `Table ${n}` } });
    for (let n = 1; n <= 40; n++) await prisma.servicePlace.upsert({ where: { outletId_type_label: { outletId: outlet.id, type: "SUNBED", label: `Sunbed ${n}` } }, update: {}, create: { outletId: outlet.id, type: "SUNBED", label: `Sunbed ${n}` } });
  }
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password && password.length >= 12) {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.upsert({ where: { companyId_email: { companyId: company.id, email } }, update: { passwordHash, active: true }, create: { companyId: company.id, email, name: process.env.SEED_ADMIN_NAME ?? "Sunset Administrator", passwordHash } });
    for (const outlet of outlets) await prisma.membership.upsert({ where: { userId_outletId_role_station: { userId: user.id, outletId: outlet.id, role: "ADMIN", station: null } }, update: { active: true }, create: { userId: user.id, outletId: outlet.id, role: "ADMIN" } });
    console.log(`Seeded admin account: ${email}`);
  } else {
    console.log("No admin account created. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ chars) and rerun seed.");
  }
  await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "one_active_tab_per_place" ON "Tab" ("outletId", "placeId") WHERE "status" IN ('OPEN', 'PARTIALLY_PAID')`);
  console.log("Sunset Shacks company, four outlets, 100 tables and 160 sunbeds are ready.");
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
