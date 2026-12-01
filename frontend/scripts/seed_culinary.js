const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) {
        console.log('No tenant found!');
        return;
    }
    const tenantId = tenant.id;
    console.log('Adding culinary items for tenant:', tenant.shopName, tenantId);

    // 1. Ingredients & Polfabrikatlar
    const ings = [
        { id: 'polf_gosht', name: "Go'sht (polfabrikat)", unit: 'kg', stock: 45.0, price: 95000, type: 'polfabrikat' },
        { id: 'polf_guruch', name: "Guruch (tozalangan polfabrikat)", unit: 'kg', stock: 80.0, price: 24000, type: 'polfabrikat' },
        { id: 'polf_sabzi', name: "To'g'ralgan sabzi (polfabrikat)", unit: 'kg', stock: 35.0, price: 6000, type: 'polfabrikat' },
        { id: 'xom_piyoz', name: "Piyoz (tozalangan)", unit: 'kg', stock: 30.0, price: 4000, type: 'xomashyo' },
        { id: 'xom_yog', name: "Paxta yog'i", unit: 'litr', stock: 50.0, price: 18000, type: 'xomashyo' },
        { id: 'xom_zira', name: "Zira va ziravorlar", unit: 'kg', stock: 10.0, price: 120000, type: 'xomashyo' },
    ];

    for (const item of ings) {
        await prisma.ubtIngredient.upsert({
            where: { id: item.id },
            update: { ...item, tenantId },
            create: { ...item, tenantId }
        });
    }
    console.log('✅ Polfabrikat va xomashyolar yaratildi:', ings.length);

    // 2. Batch cooked Dishes with Recipe
    const dishes = [
        {
            id: 'dish_osh',
            name: "To'y Oshi (Maxsus)",
            category: 'Milliy taomlar',
            sellingPrice: 45000,
            costPrice: 22000,
            stock: 0,
            unit: 'porsiya',
            sku: 'batch_cooked',
            recipes: JSON.stringify([
                { xomashyoId: 'polf_guruch', brutto: 0.250, lossPercent: 5, netto: 0.2375, ingredientType: 'polfabrikat' },
                { xomashyoId: 'polf_gosht', brutto: 0.150, lossPercent: 8, netto: 0.138, ingredientType: 'polfabrikat' },
                { xomashyoId: 'polf_sabzi', brutto: 0.100, lossPercent: 10, netto: 0.090, ingredientType: 'polfabrikat' },
                { xomashyoId: 'xom_yog', brutto: 0.040, lossPercent: 0, netto: 0.040, ingredientType: 'xomashyo' },
                { xomashyoId: 'xom_zira', brutto: 0.005, lossPercent: 0, netto: 0.005, ingredientType: 'xomashyo' }
            ])
        },
        {
            id: 'dish_shorva',
            name: "Qo'y go'shtli Sho'rva",
            category: 'Suyuq taomlar',
            sellingPrice: 40000,
            costPrice: 20000,
            stock: 0,
            unit: 'porsiya',
            sku: 'batch_cooked',
            recipes: JSON.stringify([
                { xomashyoId: 'polf_gosht', brutto: 0.180, lossPercent: 10, netto: 0.162, ingredientType: 'polfabrikat' },
                { xomashyoId: 'polf_sabzi', brutto: 0.060, lossPercent: 5, netto: 0.057, ingredientType: 'polfabrikat' },
                { xomashyoId: 'xom_piyoz', brutto: 0.040, lossPercent: 5, netto: 0.038, ingredientType: 'xomashyo' }
            ])
        },
        {
            id: 'dish_matsava',
            name: "Mastava (Qozonli)",
            category: 'Suyuq taomlar',
            sellingPrice: 35000,
            costPrice: 16000,
            stock: 0,
            unit: 'porsiya',
            sku: 'batch_cooked',
            recipes: JSON.stringify([
                { xomashyoId: 'polf_gosht', brutto: 0.120, lossPercent: 5, netto: 0.114, ingredientType: 'polfabrikat' },
                { xomashyoId: 'polf_guruch', brutto: 0.080, lossPercent: 5, netto: 0.076, ingredientType: 'polfabrikat' },
                { xomashyoId: 'polf_sabzi', brutto: 0.050, lossPercent: 5, netto: 0.048, ingredientType: 'polfabrikat' }
            ])
        }
    ];

    for (const d of dishes) {
        await prisma.product.upsert({
            where: { id: d.id },
            update: { ...d, tenantId },
            create: { ...d, tenantId }
        });
    }
    console.log('✅ Qozonli taomlar retseptlari bilan yaratildi:', dishes.length);
}

run()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
