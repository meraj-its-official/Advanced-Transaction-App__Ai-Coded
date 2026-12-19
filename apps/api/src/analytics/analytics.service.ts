import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

const MS_PER_DAY = 86_400_000;
const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const FULL_DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;
const CATEGORY_PALETTE = [
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
] as const;

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Computes percentage change in O(1) time and O(1) space.
   */
  private calculatePercentageChange(
    current: number,
    previous: number,
  ): { label: string; isPositive: boolean } {
    if (previous > 0) {
      const diff = ((current - previous) / previous) * 100;
      return {
        label: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`,
        isPositive: diff >= 0,
      };
    }
    if (current > 0) {
      return { label: '+100%', isPositive: true };
    }
    return { label: '+0%', isPositive: true };
  }

  private mapRecentTransaction(t: any, walletId: string) {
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

  async getDashboard(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const sevenDaysAgoMs = sevenDaysAgo.getTime();

    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // Parallelize all 10 independent DB aggregations/queries into a single concurrent batch
    // Reduces network round-trip latency from 5 sequential stages down to 1 batch.
    const [
      sentAgg,
      receivedAgg,
      rawRecent,
      weekTransactions,
      sentThisMonthAgg,
      sentLastMonthAgg,
      rcvdThisMonthAgg,
      rcvdLastMonthAgg,
      allTxnsCount,
      completedTxnsCount,
    ] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { fromWalletId: wallet.id, status: 'COMPLETED' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.prisma.transaction.aggregate({
        where: { toWalletId: wallet.id, status: 'COMPLETED' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      this.prisma.transaction.findMany({
        where: { OR: [{ fromWalletId: wallet.id }, { toWalletId: wallet.id }] },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          fromWallet: { include: { user: { select: { name: true, phone: true } } } },
          toWallet: { include: { user: { select: { name: true, phone: true } } } },
        },
      }),
      // Minimal column projection reduces heap & wire space O(W)
      this.prisma.transaction.findMany({
        where: {
          OR: [{ fromWalletId: wallet.id }, { toWalletId: wallet.id }],
          status: 'COMPLETED',
          createdAt: { gte: sevenDaysAgo },
        },
        select: {
          fromWalletId: true,
          toWalletId: true,
          amount: true,
          createdAt: true,
        },
      }),
      this.prisma.transaction.aggregate({
        where: {
          fromWalletId: wallet.id,
          status: 'COMPLETED',
          createdAt: { gte: startOfThisMonth },
        },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: {
          fromWalletId: wallet.id,
          status: 'COMPLETED',
          createdAt: { gte: startOfLastMonth, lt: startOfThisMonth },
        },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: {
          toWalletId: wallet.id,
          status: 'COMPLETED',
          createdAt: { gte: startOfThisMonth },
        },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: {
          toWalletId: wallet.id,
          status: 'COMPLETED',
          createdAt: { gte: startOfLastMonth, lt: startOfThisMonth },
        },
        _sum: { amount: true },
      }),
      this.prisma.transaction.count({
        where: { OR: [{ fromWalletId: wallet.id }, { toWalletId: wallet.id }] },
      }),
      this.prisma.transaction.count({
        where: {
          OR: [{ fromWalletId: wallet.id }, { toWalletId: wallet.id }],
          status: 'COMPLETED',
        },
      }),
    ]);

    const recentTransactions = rawRecent.map((t: any) =>
      this.mapRecentTransaction(t, wallet.id),
    );

    // Direct-mapped fixed-size 7-day bucket array:
    // Time: O(W) single pass with O(1) arithmetic indexing (zero string/Date allocations)
    // Space: O(1) fixed 7-element array
    const weeklyTrend = Array.from({ length: 7 }, (_, idx) => {
      const dayDate = new Date(sevenDaysAgoMs + idx * MS_PER_DAY);
      return {
        name: SHORT_DAY_NAMES[dayDate.getDay()],
        sent: 0,
        received: 0,
      };
    });

    for (const txn of weekTransactions) {
      const dayIdx = Math.floor(
        (txn.createdAt.getTime() - sevenDaysAgoMs) / MS_PER_DAY,
      );
      if (dayIdx >= 0 && dayIdx < 7) {
        const amt = Number(txn.amount);
        if (txn.fromWalletId === wallet.id) {
          weeklyTrend[dayIdx].sent += amt;
        }
        if (txn.toWalletId === wallet.id) {
          weeklyTrend[dayIdx].received += amt;
        }
      }
    }

    const totalSent = Number(sentAgg._sum.amount ?? 0);
    const totalReceived = Number(receivedAgg._sum.amount ?? 0);
    const transactionCount =
      (sentAgg._count.id ?? 0) + (receivedAgg._count.id ?? 0);

    const sentChange = this.calculatePercentageChange(
      Number(sentThisMonthAgg._sum.amount ?? 0),
      Number(sentLastMonthAgg._sum.amount ?? 0),
    );
    const receivedChange = this.calculatePercentageChange(
      Number(rcvdThisMonthAgg._sum.amount ?? 0),
      Number(rcvdLastMonthAgg._sum.amount ?? 0),
    );

    const settlementRate =
      allTxnsCount > 0
        ? `${Math.round((completedTxnsCount / allTxnsCount) * 100)}%`
        : '100%';

    return {
      walletBalance: Number(wallet.balance),
      currency: wallet.currency,
      totalSent,
      totalReceived,
      transactionCount,
      sentPercentageChange: sentChange.label,
      sentIsPositive: sentChange.isPositive,
      receivedPercentageChange: receivedChange.label,
      receivedIsPositive: receivedChange.isPositive,
      settlementRate,
      weeklyTrend,
      monthlyTrend: weeklyTrend,
      recentTransactions,
    };
  }

  async getSpending(userId: string, monthsCount: number = 6) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const months = Math.max(1, Math.min(Number(monthsCount || 6), 12));
    // Set day to 1 before subtracting months to avoid end-of-month rollover bugs (e.g., Mar 31 -> Mar 3)
    const startDate = new Date();
    startDate.setDate(1);
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setHours(0, 0, 0, 0);

    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth();

    // Minimal field projection keeps memory & payload compact: O(N) minimal fields
    const transactions = await this.prisma.transaction.findMany({
      where: {
        OR: [{ fromWalletId: wallet.id }, { toWalletId: wallet.id }],
        status: 'COMPLETED',
        createdAt: { gte: startDate },
      },
      select: {
        fromWalletId: true,
        toWalletId: true,
        amount: true,
        type: true,
        createdAt: true,
        metadata: true,
      },
    });

    // Direct-mapped fixed-size monthly bucket array: O(M) space where M <= 12, O(1) index access
    const monthlyTrendData = Array.from({ length: months }, (_, idx) => {
      const monthIndex = (startMonth + idx) % 12;
      return {
        month: MONTH_NAMES[monthIndex],
        spend: 0,
        income: 0,
        count: 0,
      };
    });

    // Hash Map for dynamic categories: O(1) amortized insert/update
    const categoryMap = new Map<string, number>();
    // Typed array for day-of-week frequencies: O(1) fixed space (28 bytes)
    const dayCounts = new Int32Array(7);

    let totalOutflow = 0;
    let totalInflow = 0;
    let biggestTransaction = 0;
    let allTxnCount = 0;
    let allTxnTotalAmount = 0;
    let busiestDayIdx = -1;
    let maxDayCount = 0;

    // Single O(N) pass over all transactions computing all metrics simultaneously
    for (const txn of transactions) {
      const amt = Number(txn.amount);
      const date = txn.createdAt;
      const monthIdx =
        (date.getFullYear() - startYear) * 12 + (date.getMonth() - startMonth);
      const dow = date.getDay();

      allTxnCount++;
      allTxnTotalAmount += amt;

      const updatedDayCount = ++dayCounts[dow];
      if (updatedDayCount > maxDayCount) {
        maxDayCount = updatedDayCount;
        busiestDayIdx = dow;
      }

      if (monthIdx >= 0 && monthIdx < months) {
        const bucket = monthlyTrendData[monthIdx];
        bucket.count += 1;
        if (txn.fromWalletId === wallet.id) {
          bucket.spend += amt;
        }
        if (txn.toWalletId === wallet.id) {
          bucket.income += amt;
        }
      }

      if (txn.fromWalletId === wallet.id) {
        totalOutflow += amt;
        if (amt > biggestTransaction) {
          biggestTransaction = amt;
        }

        const cat =
          (txn.metadata as any)?.category ||
          (txn.type === 'TRANSFER'
            ? 'Transfer & Friends'
            : txn.type === 'WITHDRAWAL'
            ? 'Bank Settlement'
            : txn.type === 'PAYMENT'
            ? 'Bills & Utilities'
            : 'Other');
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + amt);
      } else if (txn.toWalletId === wallet.id) {
        totalInflow += amt;
      }
    }

    // Sort categories descending by spend: O(C log C) where C is small category count
    let categoryData = Array.from(categoryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], idx) => ({
        name,
        value,
        color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
      }));

    if (categoryData.length === 0) {
      categoryData = [
        { name: 'Transfers', value: 0, color: '#6366f1' },
        { name: 'Withdrawals', value: 0, color: '#8b5cf6' },
        { name: 'Utilities', value: 0, color: '#ec4899' },
      ];
    }

    const busiestDayName =
      busiestDayIdx >= 0
        ? `${FULL_DAY_NAMES[busiestDayIdx]} (${maxDayCount} Txns)`
        : 'No activity';

    const avgTransaction =
      allTxnCount > 0 ? Math.round(allTxnTotalAmount / allTxnCount) : 0;
    const savingsRate =
      totalInflow > 0
        ? `${Math.max(0, Math.round(((totalInflow - totalOutflow) / totalInflow) * 100))}%`
        : '0%';

    return {
      totalSpent: totalOutflow,
      totalOutflow,
      totalInflow,
      monthlySpending: monthlyTrendData,
      monthlyTrend: monthlyTrendData,
      categoryBreakdown: categoryData,
      categories: categoryData,
      metrics: {
        avgTransaction,
        biggestTransaction,
        busiestDay: busiestDayName,
        savingsRate,
        totalOutflow,
        totalInflow,
      },
    };
  }
}
