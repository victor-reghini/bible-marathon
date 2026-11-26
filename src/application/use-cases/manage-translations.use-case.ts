import type { BibleTranslation, CanonType } from "@/domain/entities/bible";
import { DomainError } from "@/domain/errors/domain-error";
import type { BibleRepository } from "@/domain/repositories/bible.repository";

export class ManageTranslationsUseCase {
  constructor(private readonly bibleRepo: BibleRepository) {}

  async list(userId?: string | null): Promise<{
    translations: BibleTranslation[];
    favoriteIds: string[];
  }> {
    const [translations, favoriteIds] = await Promise.all([
      this.bibleRepo.findAllTranslationsForUser(userId),
      userId ? this.bibleRepo.findFavoriteTranslationIds(userId) : Promise.resolve([]),
    ]);
    return { translations, favoriteIds };
  }

  async toggleFavorite(
    userId: string,
    translationId: string,
  ): Promise<{ favorited: boolean; favoriteIds: string[] }> {
    const translation = await this.bibleRepo.findTranslationById(translationId);
    if (!translation) {
      throw new DomainError("Tradução não encontrada.", "NOT_FOUND");
    }
    const { favorited } = await this.bibleRepo.toggleFavoriteTranslation(
      userId,
      translationId,
    );
    const favoriteIds = await this.bibleRepo.findFavoriteTranslationIds(userId);
    return { favorited, favoriteIds };
  }

  async createCustom(
    userId: string,
    input: { code: string; name: string; language: string; canonType: CanonType },
  ): Promise<BibleTranslation> {
    const normalizedCode = input.code.trim().toUpperCase();
    const existing = await this.bibleRepo.findTranslationByCode(normalizedCode);
    if (existing) {
      throw new DomainError(
        `Já existe uma tradução cadastrada com a sigla "${normalizedCode}".`,
        "CONFLICT",
      );
    }
    return this.bibleRepo.createCustomTranslation({
      code: normalizedCode,
      name: input.name.trim(),
      language: input.language.trim(),
      canonType: input.canonType,
      ownerId: userId,
    });
  }
}
