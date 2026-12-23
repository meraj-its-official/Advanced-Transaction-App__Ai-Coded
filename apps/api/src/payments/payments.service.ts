import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma.service';
import { SendMoneyDto, GetHistoryDto } from './dto/payments.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Computes deterministic PayFlow UPI ID matching the Receive QR Code format:
   * `<10-digit-mobile | email-local>.<last-6-walletId>@payflow` in O(1).
   */
  computePayflowUpiId(
    user: { id: string; phone?: string | null; email?: string | null },
    walletId?: string | null,
  ): string {
    const normalizedPhone = (user.phone || '').replace(/^\+91/, '').replace(/\D/g, '');
    const walletSuffix = (walletId || user.id || 'wallet').slice(-6);
    const identifier = normalizedPhone
      ? normalizedPhone
      : (user.email?.split('@')[0] || 'user')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
    return `${identifier}.${walletSuffix}@payflow`;
  }

  private extractPayeeTarget(rawInput: string): {
    target: string;
    paymentChannel: 'UPI' | 'MOBILE';
  } {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) {
      throw new BadRequestException('Recipient Mobile Number or PayFlow UPI ID is required');
    }

    if (/^upi:\/\//i.test(trimmed)) {
      const qIdx = trimmed.indexOf('?');
      if (qIdx === -1) {
        throw new BadRequestException('Invalid UPI QR link payload');
      }
      const params = new URLSearchParams(trimmed.slice(qIdx + 1));
      const pa = (params.get('pa') || '').trim().toLowerCase();
      if (!pa) {
        throw new BadRequestException('UPI QR code does not contain a payee address (pa)');
      }
      return { target: pa, paymentChannel: 'UPI' };
    }

    if (trimmed.includes('@')) {
      return { target: trimmed.toLowerCase(), paymentChannel: 'UPI' };
    }

    return { target: trimmed, paymentChannel: 'MOBILE' };
  }

  /**
   * Resolves a recipient user + wallet by PayFlow UPI ID (`9876543210.a1b2c3@payflow`),
   * QR `upi://pay?pa=...` URI, Wallet ID, or 10-digit mobile number.
   */
  private async resolveRecipient(rawInput: string) {
    const { target, paymentChannel } = this.extractPayeeTarget(rawInput);

    const userSelect = {
      id: true,
      name: true,
      phone: true,
      email: true,
      isActive: true,
      isDeleted: true,
      kycStatus: true,
      wallet: true,
    } as const;

    let matchedUser: any = null;

    if (paymentChannel === 'UPI') {
      const atIdx = target.indexOf('@');
      const localPart = target.slice(0, atIdx);
      const domain = target.slice(atIdx + 1);

      if (domain !== 'payflow') {
        throw new BadRequestException(
          'Unsupported UPI handle. Please enter a PayFlow UPI ID (e.g. 9876543210.xxxxxx@payflow)',
        );
      }

      const dotIdx = localPart.lastIndexOf('.');
      if (dotIdx > 0) {
        const prefix = localPart.slice(0, dotIdx);
        const suffix = localPart.slice(dotIdx + 1);

        if (/^[6-9]\d{9}$/.test(prefix)) {
          // Exact phone + wallet-suffix match (with fallback to user.id suffix if wallet was loading)
          matchedUser = await this.prisma.user.findFirst({
            where: {
              isActive: true,
              isDeleted: false,
              OR: [{ phone: prefix }, { phone: `+91${prefix}` }],
              AND: [
                {
                  OR: [
                    { wallet: { id: { endsWith: suffix } } },
                    { id: { endsWith: suffix } },
                  ],
                },
              ],
            },
            select: userSelect,
          });
        } else if (prefix && suffix) {
          // Email-based UPI ID (e.g. Google OAuth user without phone)
          const candidates = await this.prisma.user.findMany({
            where: {
              isActive: true,
              isDeleted: false,
              email: { startsWith: prefix[0], mode: 'insensitive' },
              OR: [
                { wallet: { id: { endsWith: suffix } } },
                { id: { endsWith: suffix } },
              ],
            },
            select: userSelect,
            take: 10,
          });
          matchedUser =
            candidates.find(
              (u) => this.computePayflowUpiId(u, u.wallet?.id) === target,
            ) || null;
        }
      } else if (/^[6-9]\d{9}$/.test(localPart)) {
        matchedUser = await this.prisma.user.findFirst({
          where: {
            isActive: true,
            isDeleted: false,
            OR: [{ phone: localPart }, { phone: `+91${localPart}` }],
          },
          select: userSelect,
        });
      }
    } else {
      const cleanPhone = target.replace(/^\+91/, '').replace(/\D/g, '');
      if (/^[6-9]\d{9}$/.test(cleanPhone)) {
        matchedUser = await this.prisma.user.findFirst({
          where: {
            isActive: true,
            isDeleted: false,
            OR: [
              { phone: target },
              { phone: cleanPhone },
              { phone: `+91${cleanPhone}` },
            ],
          },
          select: userSelect,
        });
      } else if (target.length >= 16) {
        matchedUser = await this.prisma.user.findFirst({
          where: {
            isActive: true,
            isDeleted: false,
            wallet: { id: target },
          },
          select: userSelect,
        });
      } else {
        throw new BadRequestException(
          'Please enter a valid 10-digit mobile number or PayFlow UPI ID',
        );
      }
    }

    if (!matchedUser || !matchedUser.isActive || matchedUser.isDeleted) {
      throw new NotFoundException(
        paymentChannel === 'UPI'
          ? 'No active PayFlow wallet found for this UPI ID'
          : 'User not found with this mobile number',
      );
    }

    return {
      user: matchedUser,
      upiId: this.computePayflowUpiId(matchedUser, matchedUser.wallet?.id),
      paymentChannel,
    };
  }

  async sendMoney(userId: string, dto: SendMoneyDto) {
    const rawIdentifier =
      dto.recipientIdentifier?.trim() ||
      dto.recipientUpiId?.trim() ||
      dto.recipientPhone?.trim() ||
      '';

    // 1. Fetch sender & resolve recipient (supports UPI ID, upi://pay QR URI, Wallet ID, or Mobile) concurrently
    const [sender, resolved] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        include: { wallet: true },
      }),
      this.resolveRecipient(rawIdentifier),
    ]);

    const { user: recipient, upiId: recipientUpiId, paymentChannel } = resolved;

    if (!sender || !sender.wallet) throw new NotFoundException('Sender wallet not found');
    if (sender.wallet.isLocked) throw new BadRequestException('Sender wallet is locked');

    if (!recipient || !recipient.wallet) {
      throw new NotFoundException('Recipient not found or does not have an active wallet');
    }
    if (recipient.id === userId) {
      throw new BadRequestException('Cannot send money to yourself');
    }
    if (recipient.wallet.isLocked) {
      throw new BadRequestException('Recipient wallet is locked');
    }

    // 3. Check sender balance
    if (Number(sender.wallet.balance) < dto.amount) {
      throw new BadRequestException('Insufficient wallet balance');
    }

    // 4. Verify PIN
    if (sender.pin) {
      const pinValid = await bcrypt.compare(dto.pin, sender.pin);
      if (!pinValid) throw new UnauthorizedException('Invalid PIN');
    }

    const refId = `TXN_${uuidv4()}`;

    // 5. Emit event for fraud check (async)
    this.eventEmitter.emit('payment.initiated', {
      senderId: userId,
      amount: dto.amount,
      walletId: sender.wallet.id,
      reference: refId,
    });

    const transferNote = dto.note || dto.description || `Transfer to ${recipient.name}`;

    // 6. Execute atomic transfer in single Prisma transaction
    const transaction = await this.prisma.$transaction(async (tx: any) => {
      // Debit sender
      await tx.wallet.update({
        where: { id: sender.wallet!.id },
        data: { balance: { decrement: dto.amount } },
      });

      // Credit recipient
      await tx.wallet.update({
        where: { id: recipient.wallet!.id },
        data: { balance: { increment: dto.amount } },
      });

      // Create transaction linking fromWallet to toWallet
      return tx.transaction.create({
        data: {
          fromWalletId: sender.wallet!.id,
          toWalletId: recipient.wallet!.id,
          amount: dto.amount,
          currency: 'INR',
          type: 'TRANSFER',
          status: 'COMPLETED',
          description: transferNote,
          referenceId: refId,
          metadata: {
            senderPhone: sender.phone,
            senderUpiId: this.computePayflowUpiId(sender, sender.wallet?.id),
            recipientPhone: recipient.phone,
            recipientUpiId,
            recipientName: recipient.name,
            paymentMethod: paymentChannel,
            note: transferNote,
            ...(dto.category ? { category: dto.category.trim() } : {}),
          },
        },
      });
    });

    // 7. Emit notification events
    this.eventEmitter.emit('payment.completed', {
      senderId: userId,
      senderName: sender.name,
      recipientId: recipient.id,
      recipientName: recipient.name,
      amount: dto.amount,
      transactionId: transaction.id,
      reference: refId,
    });

    return {
      message: 'Payment successful',
      transactionId: transaction.id,
      referenceId: transaction.referenceId,
      amount: dto.amount,
      paymentMethod: paymentChannel,
      recipient: {
        id: recipient.id,
        name: recipient.name,
        phone: recipient.phone,
        email: recipient.email,
        upiId: recipientUpiId,
      },
    };
  }

  async getRecipients(userId: string, query?: string) {
    const where: any = {
      id: { not: userId },
      isActive: true,
      isDeleted: false,
      wallet: { isNot: null },
    };

    if (query && query.trim()) {
      const q = query.trim();
      const upiPrefix = q.includes('@') ? q.split('@')[0].split('.')[0] : q;
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { phone: { contains: upiPrefix } },
        { email: { contains: upiPrefix, mode: 'insensitive' } },
      ];
    }

    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        kycStatus: true,
        wallet: {
          select: {
            id: true,
            isLocked: true,
          },
        },
      },
      take: 20,
      orderBy: { createdAt: 'desc' },
    });

    return users.map((u: any) => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email,
      upiId: this.computePayflowUpiId(u, u.wallet?.id),
      isVerified: u.kycStatus === 'VERIFIED',
      hasWallet: !!u.wallet && !u.wallet.isLocked,
    }));
  }

  private mapTransactionItem(t: any, walletId: string) {
    const isCredit = t.toWalletId === walletId;
    const meta = t.metadata as Record<string, any> | null;
    return {
      id: t.id,
      type: t.type,
      status: t.status,
      amount: Number(t.amount),
      currency: t.currency,
      description: t.description,
      referenceId: t.referenceId,
      metadata: t.metadata,
      createdAt: t.createdAt,
      isCredit,
      recipientName: t.toWallet?.user?.name || meta?.recipientName,
      recipientPhone: t.toWallet?.user?.phone || meta?.recipientPhone,
      senderName: t.fromWallet?.user?.name || meta?.senderName,
      senderPhone: t.fromWallet?.user?.phone || meta?.senderPhone,
    };
  }

  async getHistory(userId: string, dto: GetHistoryDto) {
    const page = Number(dto.page ?? 1);
    const limit = Math.min(Number(dto.limit ?? 20), 100);
    const skip = (page - 1) * limit;

    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const where: any = {
      OR: [
        { fromWalletId: wallet.id },
        { toWalletId: wallet.id },
      ],
    };

    if (dto.type && dto.type !== 'ALL') {
      where.type = dto.type;
    }

    if (dto.search && dto.search.trim()) {
      const q = dto.search.trim();
      where.AND = [
        {
          OR: [
            { description: { contains: q, mode: 'insensitive' } },
            { referenceId: { contains: q, mode: 'insensitive' } },
            { id: { contains: q, mode: 'insensitive' } },
            { fromWallet: { user: { name: { contains: q, mode: 'insensitive' } } } },
            { fromWallet: { user: { phone: { contains: q } } } },
            { toWallet: { user: { name: { contains: q, mode: 'insensitive' } } } },
            { toWallet: { user: { phone: { contains: q } } } },
          ],
        },
      ];
    }

    const [transactions, total] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          fromWallet: { include: { user: { select: { name: true, phone: true } } } },
          toWallet: { include: { user: { select: { name: true, phone: true } } } },
        },
      }),
      this.prisma.transaction.count({ where }),
    ]);

    const items = transactions.map((t: any) => this.mapTransactionItem(t, wallet.id));

    return {
      items,
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getTransaction(userId: string, txnId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const transaction = await this.prisma.transaction.findFirst({
      where: {
        id: txnId,
        OR: [
          { fromWalletId: wallet.id },
          { toWalletId: wallet.id },
        ],
      },
      include: {
        fromWallet: { include: { user: { select: { name: true, phone: true } } } },
        toWallet: { include: { user: { select: { name: true, phone: true } } } },
      },
    });
    if (!transaction) throw new NotFoundException('Transaction not found');

    const isCredit = transaction.toWalletId === wallet.id;
    return {
      ...transaction,
      amount: Number(transaction.amount),
      isCredit,
      recipientName: transaction.toWallet?.user?.name || (transaction.metadata as any)?.recipientName,
      recipientPhone: transaction.toWallet?.user?.phone || (transaction.metadata as any)?.recipientPhone,
      senderName: transaction.fromWallet?.user?.name || (transaction.metadata as any)?.senderName,
      senderPhone: transaction.fromWallet?.user?.phone || (transaction.metadata as any)?.senderPhone,
    };
  }

  async lookupUser(identifier: string) {
    const { user, upiId, paymentChannel } = await this.resolveRecipient(identifier);
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      upiId,
      matchedBy: paymentChannel,
      isVerified: user.kycStatus === 'VERIFIED',
      hasWallet: !!user.wallet && !user.wallet.isLocked,
    };
  }
}
