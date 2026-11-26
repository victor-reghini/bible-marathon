import { ADMIN_EMAIL, type UserProfile } from "@/domain/entities/user";
import { DomainError } from "@/domain/errors/domain-error";
import type { UserRepository } from "@/domain/repositories/user.repository";

export class ManageAdminRolesUseCase {
  constructor(private readonly userRepo: UserRepository) {}

  private async assertAdmin(requesterId: string): Promise<UserProfile> {
    const requester = await this.userRepo.findById(requesterId);
    if (
      !requester ||
      (requester.role !== "admin" &&
        requester.email.toLowerCase() !== ADMIN_EMAIL)
    ) {
      throw new DomainError(
        "Apenas o administrador pode gerenciar papéis de organizadores.",
        "FORBIDDEN",
      );
    }
    return requester;
  }

  async listUsers(requesterId: string, search?: string): Promise<UserProfile[]> {
    await this.assertAdmin(requesterId);
    return this.userRepo.findAll(search);
  }

  async setUserRole(
    requesterId: string,
    targetUserId: string,
    role: "member" | "organizer",
  ): Promise<UserProfile> {
    await this.assertAdmin(requesterId);
    const target = await this.userRepo.findById(targetUserId);
    if (!target) {
      throw new DomainError("Usuário não encontrado.", "NOT_FOUND");
    }
    if (target.email.toLowerCase() === ADMIN_EMAIL) {
      throw new DomainError(
        "Não é possível alterar o papel do administrador principal.",
        "VALIDATION_ERROR",
      );
    }
    return this.userRepo.updateRole(targetUserId, role);
  }
}
