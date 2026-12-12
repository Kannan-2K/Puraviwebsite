import dotenv from 'dotenv';
import path from 'node:path';
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

import { PrismaClient, TeeSize } from '@prisma/client';
import argon2 from 'argon2';
import { BRAND_CONFIG } from '@puravi/shared';

const prisma = new PrismaClient();

const CATEGORIES = [
  {
    name: 'Oversized Drops',
    slug: 'oversized-drops',
    description: '240 GSM boxy-fit streetwear silhouettes with puff & screen prints.',
    sortOrder: 1,
  },
  {
    name: 'Cyber & Glitch',
    slug: 'cyber-glitch',
    description: 'High-contrast acid graphics inspired by late-night terminal culture.',
    sortOrder: 2,
  },
  {
    name: 'Retro Bootleg',
    slug: 'retro-bootleg',
    description: 'Washed charcoal and vintage halftone graphic tees.',
    sortOrder: 3,
  },
  {
    name: 'Minimalist Heavy',
    slug: 'minimalist-heavy',
    description: 'Clean typographic back-prints on heavyweight combed cotton.',
    sortOrder: 4,
  },
];

const SAMPLE_TEES = [
  { name: 'ACID PROTOCOL OVERSIZED TEE', slug: 'acid-protocol-oversized-tee', cat: 'cyber-glitch', price: 149900, compare: 189900, featured: true, best: true, tags: ['oversized', 'acid', 'cyber', '240gsm'] },
  { name: 'NO SIGNAL STATIC TEE', slug: 'no-signal-static-tee', cat: 'cyber-glitch', price: 129900, compare: 159900, featured: true, best: false, tags: ['glitch', 'static', 'dark'] },
  { name: 'CONCRETE JUNGLE BOXY TEE', slug: 'concrete-jungle-boxy-tee', cat: 'oversized-drops', price: 159900, compare: null, featured: true, best: true, tags: ['boxy', 'streetwear', 'puff-print'] },
  { name: 'MIDNIGHT RAVE 99 TEE', slug: 'midnight-rave-99-tee', cat: 'retro-bootleg', price: 139900, compare: 169900, featured: false, best: true, tags: ['retro', 'bootleg', 'washed'] },
  { name: 'VOID WALKER HEAVY TEE', slug: 'void-walker-heavy-tee', cat: 'minimalist-heavy', price: 119900, compare: null, featured: true, best: false, tags: ['minimal', 'heavyweight', 'black'] },
  { name: 'SYNTHETIC DREAMS TEE', slug: 'synthetic-dreams-tee', cat: 'cyber-glitch', price: 149900, compare: 179900, featured: false, best: true, tags: ['synth', 'neon', 'graphic'] },
  { name: 'ZERO GRAVITY DROP TEE', slug: 'zero-gravity-drop-tee', cat: 'oversized-drops', price: 169900, compare: 199900, featured: true, best: false, tags: ['oversized', 'space', 'drop'] },
  { name: 'STATIC NOISE ARCHIVE TEE', slug: 'static-noise-archive-tee', cat: 'retro-bootleg', price: 134900, compare: null, featured: false, best: false, tags: ['archive', 'vintage', 'halftone'] },
  { name: 'SYSTEM OVERRIDE TEE', slug: 'system-override-tee', cat: 'cyber-glitch', price: 144900, compare: 169900, featured: false, best: true, tags: ['terminal', 'code', 'cyber'] },
  { name: 'RAW CONCRETE BACKPRINT TEE', slug: 'raw-concrete-backprint-tee', cat: 'minimalist-heavy', price: 124900, compare: null, featured: false, best: false, tags: ['backprint', 'minimal', 'cotton'] },
  { name: 'NEON PARASITE OVERSIZED TEE', slug: 'neon-parasite-oversized-tee', cat: 'oversized-drops', price: 154900, compare: 184900, featured: true, best: false, tags: ['neon', 'oversized', 'bold'] },
  { name: 'BOOTLEG TAPE 04 TEE', slug: 'bootleg-tape-04-tee', cat: 'retro-bootleg', price: 139900, compare: null, featured: false, best: false, tags: ['cassette', 'retro', '90s'] },
  { name: 'DARK MATTER 240GSM TEE', slug: 'dark-matter-240gsm-tee', cat: 'minimalist-heavy', price: 129900, compare: 149900, featured: false, best: true, tags: ['240gsm', 'stealth', 'minimal'] },
  { name: 'CHROME SKULL GRAPHIC TEE', slug: 'chrome-skull-graphic-tee', cat: 'cyber-glitch', price: 159900, compare: 189900, featured: false, best: false, tags: ['chrome', 'metal', 'graphic'] },
  { name: 'UNDERGROUND TRANSIT TEE', slug: 'underground-transit-tee', cat: 'oversized-drops', price: 149900, compare: null, featured: false, best: true, tags: ['metro', 'transit', 'street'] },
  { name: 'ANALOG HORROR TEE', slug: 'analog-horror-tee', cat: 'retro-bootleg', price: 144900, compare: 174900, featured: false, best: false, tags: ['vhs', 'analog', 'bootleg'] },
  { name: 'MONO TYPEFACE 01 TEE', slug: 'mono-typeface-01-tee', cat: 'minimalist-heavy', price: 114900, compare: null, featured: false, best: false, tags: ['typography', 'mono', 'clean'] },
  { name: 'HYPERDRIVE BOXY TEE', slug: 'hyperdrive-boxy-tee', cat: 'oversized-drops', price: 164900, compare: 194900, featured: true, best: false, tags: ['boxy', 'racing', 'acid'] },
  { name: 'CORRUPTED DATA TEE', slug: 'corrupted-data-tee', cat: 'cyber-glitch', price: 139900, compare: null, featured: false, best: false, tags: ['glitch', 'data', 'cyber'] },
  { name: 'PURAVI FOUNDERS EDITION TEE', slug: 'puravi-founders-edition-tee', cat: 'oversized-drops', price: 179900, compare: 219900, featured: true, best: true, tags: ['founders', 'limited', '240gsm'] },
];

const COLORS = [
  { color: 'Pitch Black', hex: '#0A0A0B' },
  { color: 'Washed Charcoal', hex: '#27272A' },
];

const SIZES: TeeSize[] = ['S', 'M', 'L', 'XL'];

function makeSvgPlaceholder(title: string, bg: string, accent: string): string {
  const encoded = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="${bg}"/><rect x="60" y="60" width="680" height="880" fill="none" stroke="${accent}" stroke-width="4"/><text x="400" y="470" fill="${accent}" font-family="monospace" font-size="42" font-weight="bold" text-anchor="middle">${BRAND_CONFIG.name}</text><text x="400" y="530" fill="#F4F4F5" font-family="sans-serif" font-size="24" text-anchor="middle">${title.slice(0, 26)}</text></svg>`,
  );
  return `data:image/svg+xml;utf8,${encoded}`;
}

async function main() {
  await prisma.storeSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      storeName: BRAND_CONFIG.name,
      supportEmail: BRAND_CONFIG.supportEmail,
      codEnabled: false,
      flatShippingPaise: 9900,
      freeShippingThresholdPaise: 199900,
      gstPercent: 12,
    },
  });

  const adminPasswordHash = await argon2.hash('Admin@Puravi123!', { type: argon2.argon2id });
  await prisma.adminUser.upsert({
    where: { email: 'admin@puravi.in' },
    update: {},
    create: {
      email: 'admin@puravi.in',
      passwordHash: adminPasswordHash,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  });

  const customerPasswordHash = await argon2.hash('Customer@123!', { type: argon2.argon2id });
  await prisma.user.upsert({
    where: { email: 'demo@puravi.in' },
    update: {},
    create: {
      email: 'demo@puravi.in',
      passwordHash: customerPasswordHash,
      name: 'Demo Streetwear Fan',
      phone: '9876543210',
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'MAD10' },
    update: {},
    create: {
      code: 'MAD10',
      type: 'PERCENT',
      value: 10,
      minCartPaise: 99900,
      maxDiscountPaise: 50000,
      usageLimit: 500,
      perUserLimit: 2,
      isActive: true,
    },
  });

  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  for (let i = 0; i < SAMPLE_TEES.length; i++) {
    const tee = SAMPLE_TEES[i]!;
    const categoryId = categoryMap.get(tee.cat)!;

    const existing = await prisma.product.findUnique({ where: { slug: tee.slug } });
    if (existing) continue;

    await prisma.product.create({
      data: {
        categoryId,
        name: tee.name,
        slug: tee.slug,
        description: `${tee.name} — Heavyweight 240 GSM 100% combed cotton jersey. Dropped shoulders, ribbed collar, high-density screen print. Built for everyday street rotation.`,
        basePricePaise: tee.price,
        compareAtPricePaise: tee.compare,
        status: 'PUBLISHED',
        tags: tee.tags,
        seoTitle: `${tee.name} | ${BRAND_CONFIG.name}`,
        seoDescription: `Shop ${tee.name} in heavyweight 240 GSM cotton at ${BRAND_CONFIG.name}.`,
        isFeatured: tee.featured,
        isBestseller: tee.best,
        salesCount: tee.best ? 45 + i * 3 : 10 + i,
        images: {
          create: [
            {
              url: makeSvgPlaceholder(tee.name, '#141417', '#D9FF00'),
              altText: `${tee.name} front view`,
              sortOrder: 0,
            },
            {
              url: makeSvgPlaceholder(`${tee.name} BACK`, '#0A0A0B', '#FF3B30'),
              altText: `${tee.name} back print view`,
              sortOrder: 1,
            },
          ],
        },
        variants: {
          create: COLORS.flatMap((c) =>
            SIZES.map((size) => ({
              sku: `MT-${String(i + 1).padStart(2, '0')}-${c.color.slice(0, 3).toUpperCase()}-${size}`,
              size,
              color: c.color,
              colorHex: c.hex,
              pricePaise: tee.price,
              stock: 25,
              lowStockThreshold: 5,
              isActive: true,
            })),
          ),
        },
      },
    });
  }

  console.log(`Seeded ${SAMPLE_TEES.length} products, 4 categories, coupons, admin & demo user.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
