import { ADMIN_EMAIL, type UserProfile } from "@/domain/entities/user";
import { DomainError } from "@/domain/errors/domain-error";
import type { UserRepository } from "@/domain/repositories/user.repository";
import {
  buildPaginationMeta,
  normalizePagination,
  type PaginationMeta,
} from "@/domain/value-objects/pagination";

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

  async listUsers(
    requesterId: string,
    options?: { search?: string; page?: number; pageSize?: number },
  ): Promise<{ users: UserProfile[]; pagination: PaginationMeta }> {
    await this.assertAdmin(requesterId);
    const { page, pageSize } = normalizePagination(
      options?.page,
      options?.pageSize,
      15,
      50,
    );
    const initial = await this.userRepo.findPaginated({
      search: options?.search,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    const pagination = buildPaginationMeta(initial.total, page, pageSize);
    if (pagination.page !== page && initial.total > 0) {
      const clamped = await this.userRepo.findPaginated({
        search: options?.search,
        limit: pagination.pageSize,
        offset: (pagination.page - 1) * pagination.pageSize,
      });
      return { users: clamped.users, pagination };
    }
    return { users: initial.users, pagination };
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
