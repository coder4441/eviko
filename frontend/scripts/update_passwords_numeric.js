const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    console.log("Yangilash boshlandi...");
    const numericPassword = "123456";
    const passwordHash = await bcrypt.hash(numericPassword, 10);

    // 1. Super Admin
    await prisma.superAdmin.deleteMany({});
    await prisma.superAdmin.create({
        data: {
            passwordHash,
        }
    });
    console.log("✅ Super Admin paroli yangilandi: 123456");

    // 2. Tenants (Do'kon va Restoranlar)
    const tenants = await prisma.tenant.findMany();
    for (const t of tenants) {
        await prisma.tenant.update({
            where: { id: t.id },
            data: {
                adminPasswordHash: passwordHash,
            }
        });
        console.log(`✅ Tenant [${t.shopName}] (${t.phone}): parol = ${numericPassword}`);
    }

    // 3. Staff (Kassir, Ofitsiantlar)
    const staffList = await prisma.staff.findMany();
    for (const s of staffList) {
        await prisma.staff.update({
            where: { id: s.id },
            data: {
                passwordHash,
            }
        });
    }
    console.log(`✅ Barcha xodimlar (${staffList.length} ta) paroli yangilandi: ${numericPassword}`);

    console.log("\n🎉 Barcha hisoblarga FAQAT RAQAMLI parol (123456) muvaffaqiyatli o'rnatildi!");
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
