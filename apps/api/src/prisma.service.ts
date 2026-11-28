import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@wallet-web-app/database';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Database connected successfully');
      await this.syncBetterAuthAccounts();
    } catch (error: any) {
      this.logger.error(
        `Failed to connect to database: ${error?.message || error}. Please make sure PostgreSQL is running.`,
      );
    }
  }

  /**
   * Automatically synchronizes users who have a passwordHash but no Better Auth
   * credential account, so Better Auth can always locate and authenticate them.
   */
  private async syncBetterAuthAccounts() {
    try {
      const usersWithoutAccount = await this.user.findMany({
        where: {
          passwordHash: { not: null },
          accounts: { none: { providerId: 'credential' } },
        },
      });

      if (usersWithoutAccount.length > 0) {
        this.logger.log(
          `Found ${usersWithoutAccount.length} user(s) needing Better Auth credential accounts. Synchronizing...`,
        );
        for (const u of usersWithoutAccount) {
          if (u.passwordHash) {
            await this.account.create({
              data: {
                userId: u.id,
                accountId: u.id,
                providerId: 'credential',
                password: u.passwordHash,
              },
            });
          }
        }
        this.logger.log('Better Auth credential accounts synchronized successfully.');
      }
    } catch (err: any) {
      this.logger.warn(`Failed to auto-sync Better Auth accounts: ${err?.message}`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
