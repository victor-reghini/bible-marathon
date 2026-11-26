import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { PlanScheduleService } from "@/domain/services/plan-schedule.service";
import { BIBLE_BOOKS_SEED, BIBLE_TRANSLATIONS_SEED } from "./bible-data";
import * as schema from "./schema";

config({ path: ".env.local" });

async function seed() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL_UNPOOLED ou DATABASE_URL não encontrada.");
  }
  const sql = neon(url);
  const db = drizzle(sql, { schema });

  console.log("Semeando livros bíblicos...");
  for (const book of BIBLE_BOOKS_SEED) {
    await db
      .insert(schema.bibleBooks)
      .values(book)
      .onConflictDoUpdate({
        target: schema.bibleBooks.id,
        set: {
          orderIndex: book.orderIndex,
          name: book.name,
          abbrev: book.abbrev,
          testament: book.testament,
          chaptersProtestant: book.chaptersProtestant,
          chaptersCatholic: book.chaptersCatholic,
          isDeuterocanonical: book.isDeuterocanonical,
        },
      });
  }

  console.log("Semeando traduções bíblicas...");
  for (const translation of BIBLE_TRANSLATIONS_SEED) {
    await db
      .insert(schema.bibleTranslations)
      .values({
        code: translation.code,
        name: translation.name,
        language: translation.language,
        canonType: translation.canonType,
        isCustom: false,
        ownerId: null,
      })
      .onConflictDoUpdate({
        target: schema.bibleTranslations.code,
        set: {
          name: translation.name,
          language: translation.language,
          canonType: translation.canonType,
        },
      });
  }

  const scheduleService = new PlanScheduleService();
  const protestantBooks = BIBLE_BOOKS_SEED.filter((b) => b.chaptersProtestant > 0);
  const catholicBooks = BIBLE_BOOKS_SEED.filter((b) => b.chaptersCatholic > 0);
  const ntBooks = BIBLE_BOOKS_SEED.filter((b) => b.testament === "new");
  const otWithoutPsalmsProverbs = protestantBooks.filter(
    (b) => b.testament === "old" && b.id !== "psa" && b.id !== "pro",
  );
  const psalmsAndProverbs = protestantBooks.filter(
    (b) => b.id === "psa" || b.id === "pro",
  );

  const systemPlans = [
    {
      title: "Bíblia em 1 Ano (Sequência Canônica)",
      description:
        "Leitura sequencial dos 66 livros de Gênesis a Apocalipse distribuídos em 365 dias.",
      mode: "by_books" as const,
      canonScope: "protestant_66" as const,
      isDated: true,
      generated: scheduleService.generateByBooksSchedule({
        books: protestantBooks,
        canon: "protestant_66",
        isDated: true,
        totalDays: 365,
      }),
    },
    {
      title: "Bíblia em 1 Ano (AT, NT e Salmos Intercalados)",
      description:
        "Cada dia combina passagens do Antigo Testamento, Salmos ou Provérbios e Novo Testamento.",
      mode: "interleaved" as const,
      canonScope: "protestant_66" as const,
      isDated: true,
      generated: scheduleService.generateInterleavedSchedule({
        tracks: [otWithoutPsalmsProverbs, psalmsAndProverbs, ntBooks],
        canon: "protestant_66",
        isDated: true,
        totalDays: 365,
      }),
    },
    {
      title: "Bíblia Católica em 1 Ano (73 Livros)",
      description:
        "Plano anual completo incluindo os 7 livros deuterocanônicos e os capítulos adicionais de Daniel.",
      mode: "by_books" as const,
      canonScope: "catholic_73" as const,
      isDated: true,
      generated: scheduleService.generateByBooksSchedule({
        books: catholicBooks,
        canon: "catholic_73",
        isDated: true,
        totalDays: 365,
      }),
    },
    {
      title: "Novo Testamento no Seu Ritmo",
      description:
        "Os 27 livros do Novo Testamento sem divisão fixa de dias, com previsão automática baseada no seu ritmo real.",
      mode: "by_books" as const,
      canonScope: "protestant_66" as const,
      isDated: false,
      generated: scheduleService.generateByBooksSchedule({
        books: ntBooks,
        canon: "protestant_66",
        isDated: false,
        chaptersPerDay: 2,
      }),
    },
  ];

  console.log("Semeando planos públicos do sistema...");
  for (const planDef of systemPlans) {
    const existing = await db
      .select({ id: schema.readingPlans.id })
      .from(schema.readingPlans)
      .where(eq(schema.readingPlans.title, planDef.title))
      .limit(1);

    if (existing.length > 0) {
      console.log(`Plano já existe: ${planDef.title}`);
      continue;
    }

    const [createdPlan] = await db
      .insert(schema.readingPlans)
      .values({
        ownerId: null,
        title: planDef.title,
        description: planDef.description,
        mode: planDef.mode,
        canonScope: planDef.canonScope,
        isPublic: true,
        isSystem: true,
        isDated: planDef.isDated,
        totalDays: planDef.generated.totalDays,
        totalItems: planDef.generated.items.length,
      })
      .returning({ id: schema.readingPlans.id });

    // Insert items in chunks to keep query size clean
    const itemsToInsert = planDef.generated.items.map((item) => ({
      planId: createdPlan.id,
      orderIndex: item.orderIndex,
      dayNumber: item.dayNumber,
      bookId: item.bookId,
      chapterStart: item.chapterStart,
      chapterEnd: item.chapterEnd,
      verseStart: item.verseStart,
      verseEnd: item.verseEnd,
      label: item.label,
    }));

    const chunkSize = 200;
    for (let i = 0; i < itemsToInsert.length; i += chunkSize) {
      await db.insert(schema.planItems).values(itemsToInsert.slice(i, i + chunkSize));
    }
    console.log(`Criado plano "${planDef.title}" com ${itemsToInsert.length} etapas.`);
  }

  console.log("Seed concluído com sucesso.");
}

seed().catch((err) => {
  console.error("Erro no seed:", err);
  process.exit(1);
});
