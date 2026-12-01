import { prisma } from "@/lib/backend/db";

export type ItemType = "xomashyo" | "polfabrikat" | "mahsulot" | "taom";

export interface StockAdjustParams {
    tenantId: string;
    warehouseName: string;
    itemId: string;
    itemType?: string;
    changeQty: number; // Musbat: kirim/qo'shish (+), Manfiy: chiqim/kamaytirish (-)
    newPrice?: number;  // Agar kirim bo'lsa yangi tannarx (UZS da)
    unit?: string;
    isExactSet?: boolean; // Agar true bo'lsa (masalan inventarizatsiyada), changeQty bevosita yangi qoldiq bo'ladi
}

/**
 * Har qanday ombor harakati (kirim, chiqim, ko'chirish, inventarizatsiya, sotuv)
 * uchun har ikkala joyda (WarehouseStock va Product/UbtIngredient) zaxirani sinxron yangilaydi
 */
export async function adjustWarehouseStock(params: StockAdjustParams) {
    const { tenantId, warehouseName, itemId, changeQty, newPrice, unit, isExactSet } = params;
    const itemType = (params.itemType?.toLowerCase() || "xomashyo") as ItemType;
    const warehouse = warehouseName || "Asosiy Ombor";

    const isIngredient = itemType === "xomashyo" || itemType === "polfabrikat";

    // 1. Asosiy modelni (Product yoki UbtIngredient) tekshiramiz va yangilaymiz
    let itemName = "";
    let itemUnit = unit || "kg";
    let globalStock = 0;
    let costPrice = 0;

    if (isIngredient) {
        const ing = await prisma.ubtIngredient.findFirst({
            where: { id: itemId, tenantId }
        });
        if (ing) {
            itemName = ing.name;
            itemUnit = ing.unit || itemUnit;
            costPrice = Number(ing.price || 0);

            const oldStock = Number(ing.stock || 0);
            const targetStock = isExactSet ? Math.max(0, changeQty) : Math.max(0, oldStock + changeQty);
            globalStock = targetStock;

            let updatedPrice = costPrice;
            // O'rtacha tortilgan tannarx hisoblash (Faqat kirimda va musbat bo'lganda)
            if (!isExactSet && changeQty > 0 && newPrice && newPrice > 0) {
                const totalOldVal = oldStock * costPrice;
                const totalNewVal = changeQty * newPrice;
                const totalQty = oldStock + changeQty;
                if (totalQty > 0) {
                    updatedPrice = Math.round((totalOldVal + totalNewVal) / totalQty);
                } else {
                    updatedPrice = newPrice;
                }
            }

            await prisma.ubtIngredient.update({
                where: { id: ing.id },
                data: {
                    stock: targetStock,
                    price: updatedPrice
                }
            });
        }
    } else {
        const prod = await prisma.product.findFirst({
            where: { id: itemId, tenantId }
        });
        if (prod) {
            itemName = prod.name;
            itemUnit = prod.unit || itemUnit;
            costPrice = Number(prod.costPrice || 0);

            const oldStock = Number(prod.stock || 0);
            const targetStock = isExactSet ? Math.max(0, changeQty) : Math.max(0, oldStock + changeQty);
            globalStock = targetStock;

            let updatedPrice = costPrice;
            if (!isExactSet && changeQty > 0 && newPrice && newPrice > 0) {
                const totalOldVal = oldStock * costPrice;
                const totalNewVal = changeQty * newPrice;
                const totalQty = oldStock + changeQty;
                if (totalQty > 0) {
                    updatedPrice = Math.round((totalOldVal + totalNewVal) / totalQty);
                } else {
                    updatedPrice = newPrice;
                }
            }

            await prisma.product.update({
                where: { id: prod.id },
                data: {
                    stock: targetStock,
                    costPrice: updatedPrice
                }
            });
        }
    }

    // 2. Har bir alohida ombor bo'yicha WarehouseStock jadvalini yangilaymiz
    const existingWarehouseStock = await prisma.warehouseStock.findUnique({
        where: {
            tenantId_warehouseName_itemId: {
                tenantId,
                warehouseName: warehouse,
                itemId
            }
        }
    });

    const currentWStock = Number(existingWarehouseStock?.stock || 0);
    const targetWStock = isExactSet ? Math.max(0, changeQty) : Math.max(0, currentWStock + changeQty);

    const warehouseRecord = await prisma.warehouseStock.upsert({
        where: {
            tenantId_warehouseName_itemId: {
                tenantId,
                warehouseName: warehouse,
                itemId
            }
        },
        update: {
            stock: targetWStock,
            unit: itemUnit,
            itemType
        },
        create: {
            tenantId,
            warehouseName: warehouse,
            itemId,
            itemType,
            stock: targetWStock,
            unit: itemUnit
        }
    });

    return {
        itemName,
        itemUnit,
        globalStock,
        warehouseStock: targetWStock,
        warehouseRecord
    };
}

/**
 * Omborlararo ko'chirish (fromWarehouse -> toWarehouse)
 */
export async function transferWarehouseStock(params: {
    tenantId: string;
    fromWarehouse: string;
    toWarehouse: string;
    itemId: string;
    itemType: string;
    quantity: number;
    unit?: string;
}) {
    const { tenantId, fromWarehouse, toWarehouse, itemId, itemType, quantity, unit } = params;
    const qty = Math.max(0, Number(quantity) || 0);
    if (qty <= 0) return;

    // 1. Chiqaruvchi ombordan ayirish (-)
    const fromRes = await adjustWarehouseStock({
        tenantId,
        warehouseName: fromWarehouse,
        itemId,
        itemType,
        changeQty: -qty,
        unit
    });

    // 2. Qabul qiluvchi omborga qo'shish (+)
    // DIQQAT: Umumiy globalStock qayta oshmasligi uchun umumiy bazada o'zgarishsiz qoldirishimiz kerak!
    // Shuning uchun qabul qiluvchi omborning faqat WarehouseStock jadvalini oshiramiz
    const existingToWStock = await prisma.warehouseStock.findUnique({
        where: {
            tenantId_warehouseName_itemId: {
                tenantId,
                warehouseName: toWarehouse,
                itemId
            }
        }
    });

    const toNewStock = Number(existingToWStock?.stock || 0) + qty;

    await prisma.warehouseStock.upsert({
        where: {
            tenantId_warehouseName_itemId: {
                tenantId,
                warehouseName: toWarehouse,
                itemId
            }
        },
        update: {
            stock: toNewStock,
            unit: fromRes.itemUnit || unit || "kg",
            itemType
        },
        create: {
            tenantId,
            warehouseName: toWarehouse,
            itemId,
            itemType,
            stock: toNewStock,
            unit: fromRes.itemUnit || unit || "kg"
        }
    });
}
