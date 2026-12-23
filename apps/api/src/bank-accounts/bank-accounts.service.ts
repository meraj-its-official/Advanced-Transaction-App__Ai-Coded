import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { createHash, randomInt } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma.service';
import { OtpDeliveryService } from '../auth/otp-delivery.service';
import {
  CreateBankAccountDto,
  SendEkycOtpDto,
  VerifyEkycDto,
  OpenNewBankAccountDto,
} from './dto/bank-account.dto';
import { generateDemographicIfsc } from './ifsc-generator';

const EKYC_OTP_IDENTIFIER_PREFIX = 'ekyc_otp:';
const EKYC_OTP_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class BankAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otpDelivery: OtpDeliveryService,
  ) {}

  private normalizePhone(phone: string): string {
    return (phone || '').trim().replace(/^\+91/, '').replace(/\D/g, '');
  }

  private hashAadhaar(aadhaar: string): string {
    return createHash('sha256').update(aadhaar).digest('hex');
  }

  private sanitizeBankAddress(branchName?: string | null): string | null {
    if (!branchName) return branchName ?? null;
    return branchName
      .replace(/,\s*Banking Hub\b/gi, '')
      .replace(/\bBanking Hub\s*,?\s*/gi, '')
      .replace(/\s*,\s*,+/g, ',')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  private maskPan(pan?: string | null): string | null {
    if (!pan || pan.length < 10) return pan || null;
    return `${pan.slice(0, 2)}XXXX${pan.slice(-4)}`;
  }

  private maskEmail(email: string): string {
    const [local = '', domain = ''] = email.split('@');
    const maskedLocal =
      local.length > 2
        ? `${local[0]}${'*'.repeat(Math.max(2, local.length - 2))}${local.slice(-1)}`
        : `${local[0] || '*'}*`;
    return `${maskedLocal}@${domain}`;
  }

  private maskPhone(phone: string): string {
    return phone.length > 4
      ? `${phone.slice(0, 3)} ${'*'.repeat(Math.max(4, phone.length - 7))} ${phone.slice(-4)}`
      : phone;
  }

  private computeEkycBinding(aadhaar: string, pan: string, linkedMobile: string): string {
    return createHash('sha256')
      .update(`${aadhaar}:${pan}:${linkedMobile}`)
      .digest('hex');
  }

  private async verifyEkycOtpOrThrow(
    userId: string,
    otp: string,
    cleanAadhaar: string,
    cleanPan: string,
    linkedMobile: string,
  ): Promise<string> {
    const identifier = `${EKYC_OTP_IDENTIFIER_PREFIX}${userId}`;
    const record = await this.prisma.verification.findFirst({
      where: {
        identifier,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestException(
        'eKYC verification OTP has not been requested or has expired. Please request a fresh OTP.',
      );
    }

    let parsed: { hash?: string; binding?: string } = {};
    try {
      parsed = JSON.parse(record.value);
    } catch {
      throw new BadRequestException('Invalid eKYC OTP state. Please request a new OTP.');
    }

    const expectedBinding = this.computeEkycBinding(cleanAadhaar, cleanPan, linkedMobile);
    if (!parsed.binding || parsed.binding !== expectedBinding) {
      throw new BadRequestException(
        'Aadhaar, PAN, or Bank-Linked Mobile changed after the OTP was sent. Please request a new OTP.',
      );
    }

    const isMatch = Boolean(parsed.hash) && (await bcrypt.compare(otp.trim(), parsed.hash!));
    if (!isMatch) {
      throw new BadRequestException('Invalid 6-digit eKYC verification OTP. Please check and try again.');
    }

    return identifier;
  }

  /**
   * Generates a cryptographically random numeric string of exact `length` digits
   * (non-zero leading digit) in safe chunks to stay well below Node's 2^48 randomInt limit.
   * Time: O(length) | Space: O(length)
   */
  private generateSecureDigits(length: number): string {
    if (length <= 0) return '';
    let result = randomInt(1, 10).toString();
    let remaining = length - 1;
    while (remaining > 0) {
      const chunkLen = Math.min(6, remaining);
      const maxVal = Math.pow(10, chunkLen);
      result += randomInt(0, maxVal).toString().padStart(chunkLen, '0');
      remaining -= chunkLen;
    }
    return result;
  }

  private generate15DigitEkycNumber(): string {
    return this.generateSecureDigits(15);
  }

  private generate11DigitAccountNumber(): string {
    return this.generateSecureDigits(11);
  }

  private generate11DigitCifsNumber(): string {
    return this.generateSecureDigits(11);
  }

  private computeEkycValidity(user: {
    kycStatus: string;
    ekycNumber: string | null;
    ekycYear: number | null;
    ekycExpiresAt: Date | null;
  }) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const hasEkycRecord = Boolean(user.ekycNumber && user.kycStatus === 'VERIFIED');
    const isConsecutiveYearExpired =
      user.ekycYear !== null && currentYear > user.ekycYear;
    const isDateExpired =
      !user.ekycExpiresAt || now.getTime() >= user.ekycExpiresAt.getTime();

    const needsReEkyc = hasEkycRecord && (isConsecutiveYearExpired || isDateExpired);
    const isVerified = hasEkycRecord && !needsReEkyc;

    return { isVerified, needsReEkyc, currentYear };
  }

  private async validateAndBindMobile(userId: string, currentPhone: string | null, rawMobile: string): Promise<string> {
    const cleanMobile = this.normalizePhone(rawMobile);
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      throw new BadRequestException('Please enter a valid 10-digit bank-linked mobile number');
    }

    if (currentPhone) {
      const existingClean = this.normalizePhone(currentPhone);
      if (existingClean !== cleanMobile) {
        throw new BadRequestException(
          `Mobile number must match your PayFlow registered bank-linked number (+91 ${existingClean}). Update it in Account Profile if needed.`,
        );
      }
      return existingClean;
    }

    // If user signed up via Google OAuth without phone, ensure uniqueness before linking
    const conflict = await this.prisma.user.findFirst({
      where: {
        id: { not: userId },
        isDeleted: false,
        OR: [{ phone: cleanMobile }, { phone: `+91${cleanMobile}` }],
      },
      select: { id: true },
    });

    if (conflict) {
      throw new ConflictException(
        'This mobile number is already registered with another PayFlow account',
      );
    }

    return cleanMobile;
  }

  async getEkycStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        kycStatus: true,
        ekycNumber: true,
        ekycYear: true,
        ekycVerifiedAt: true,
        ekycExpiresAt: true,
        aadhaarLast4: true,
        panNumber: true,
        ekycLinkedPhone: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const { isVerified, needsReEkyc, currentYear } = this.computeEkycValidity(user);

    return {
      isVerified,
      needsReEkyc,
      currentYear,
      kycStatus: isVerified ? 'VERIFIED' : needsReEkyc ? 'RE_EKYC_REQUIRED' : 'PENDING',
      ekycNumber: user.ekycNumber,
      ekycYear: user.ekycYear,
      ekycVerifiedAt: user.ekycVerifiedAt,
      ekycExpiresAt: user.ekycExpiresAt,
      aadhaarMasked: user.aadhaarLast4 ? `XXXX-XXXX-${user.aadhaarLast4}` : null,
      panMasked: this.maskPan(user.panNumber),
      ekycLinkedPhone: user.ekycLinkedPhone || user.phone,
      userPhone: user.phone,
      userEmail: user.email,
      userName: user.name,
    };
  }

  async sendEkycOtp(userId: string, dto: SendEkycOtpDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        isDeleted: true,
      },
    });
    if (!user || !user.isActive || user.isDeleted) {
      throw new NotFoundException('User not found');
    }

    if (dto.email && dto.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      throw new BadRequestException(
        `Linked email must match your PayFlow account email (${user.email})`,
      );
    }

    const linkedMobile = await this.validateAndBindMobile(userId, user.phone, dto.mobileNumber);
    const cleanPan = dto.panNumber.trim().toUpperCase();
    const cleanAadhaar = dto.aadhaarNumber.trim();

    const otp = this.generateSecureDigits(6);
    const hashedOtp = await bcrypt.hash(otp, 10);
    const binding = this.computeEkycBinding(cleanAadhaar, cleanPan, linkedMobile);
    const identifier = `${EKYC_OTP_IDENTIFIER_PREFIX}${userId}`;
    const expiresAt = new Date(Date.now() + EKYC_OTP_TTL_MS);

    await this.prisma.$transaction([
      this.prisma.verification.deleteMany({ where: { identifier } }),
      this.prisma.verification.create({
        data: {
          identifier,
          value: JSON.stringify({ hash: hashedOtp, binding }),
          expiresAt,
        },
      }),
    ]);

    const delivery = await this.otpDelivery.sendEkycOtp({
      name: user.name || 'PayFlow User',
      email: user.email,
      phone: linkedMobile,
      otp,
    });

    return {
      success: true,
      message: 'Mandatory eKYC verification OTP dispatched to your registered Email and Bank-Linked Mobile Number.',
      maskedEmail: this.maskEmail(user.email),
      maskedPhone: this.maskPhone(linkedMobile),
      emailSent: delivery.emailSent,
      smsSent: delivery.smsSent,
      expiresInSeconds: EKYC_OTP_TTL_MS / 1000,
      ...(process.env.NODE_ENV !== 'production' ? { code: otp } : {}),
    };
  }

  async verifyEkyc(userId: string, dto: VerifyEkycDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        isActive: true,
        isDeleted: true,
        kycStatus: true,
        ekycNumber: true,
      },
    });
    if (!user || !user.isActive || user.isDeleted) {
      throw new NotFoundException('User not found');
    }

    const linkedMobile = await this.validateAndBindMobile(userId, user.phone, dto.mobileNumber);
    const cleanPan = dto.panNumber.trim().toUpperCase();
    const cleanAadhaar = dto.aadhaarNumber.trim();

    const otpIdentifier = await this.verifyEkycOtpOrThrow(
      userId,
      dto.otp,
      cleanAadhaar,
      cleanPan,
      linkedMobile,
    );

    const ekycNumber = this.generate15DigitEkycNumber();
    const now = new Date();
    const nextYearExpiry = new Date(now);
    nextYearExpiry.setFullYear(now.getFullYear() + 1);

    const isRenewal = Boolean(user.ekycNumber);

    const [updatedUser] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: {
          kycStatus: 'VERIFIED',
          ekycNumber,
          ekycYear: now.getFullYear(),
          ekycVerifiedAt: now,
          ekycExpiresAt: nextYearExpiry,
          aadhaarHash: this.hashAadhaar(cleanAadhaar),
          aadhaarLast4: cleanAadhaar.slice(-4),
          panNumber: cleanPan,
          ekycLinkedPhone: linkedMobile,
          phone: user.phone || linkedMobile,
        },
        select: {
          ekycNumber: true,
          ekycYear: true,
          ekycVerifiedAt: true,
          ekycExpiresAt: true,
          aadhaarLast4: true,
          panNumber: true,
          ekycLinkedPhone: true,
        },
      }),
      this.prisma.bankAccount.updateMany({
        where: { userId },
        data: {
          ekycNumber,
          kycVerifiedAt: now,
          ekycExpiresAt: nextYearExpiry,
        },
      }),
      this.prisma.verification.deleteMany({
        where: { identifier: otpIdentifier },
      }),
    ]);

    return {
      success: true,
      isRenewal,
      isVerified: true,
      needsReEkyc: false,
      ekycNumber: updatedUser.ekycNumber,
      ekycYear: updatedUser.ekycYear,
      ekycVerifiedAt: updatedUser.ekycVerifiedAt,
      ekycExpiresAt: updatedUser.ekycExpiresAt,
      aadhaarMasked: `XXXX-XXXX-${updatedUser.aadhaarLast4}`,
      panMasked: this.maskPan(updatedUser.panNumber),
      ekycLinkedPhone: updatedUser.ekycLinkedPhone,
      message: isRenewal
        ? `Annual Re-eKYC completed! Fresh 15-digit eKYC Number generated: ${ekycNumber}`
        : `eKYC verified successfully! 15-digit eKYC Number generated: ${ekycNumber}`,
    };
  }

  async openNewAccount(userId: string, dto: OpenNewBankAccountDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        isActive: true,
        isDeleted: true,
      },
    });
    if (!user || !user.isActive || user.isDeleted) {
      throw new NotFoundException('User not found');
    }

    // Validate age >= 18 from DOB
    const dobDate = new Date(dto.dob);
    if (isNaN(dobDate.getTime())) {
      throw new BadRequestException('Please provide a valid Date of Birth');
    }
    const today = new Date();
    let age = today.getFullYear() - dobDate.getFullYear();
    const m = today.getMonth() - dobDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) age--;
    if (age < 18) {
      throw new BadRequestException('Applicant must be at least 18 years old to open a bank account');
    }

    // Verify linked email matches registered email
    if (dto.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      throw new BadRequestException(
        `Linked email must match your PayFlow account email (${user.email})`,
      );
    }

    const linkedMobile = await this.validateAndBindMobile(userId, user.phone, dto.mobileNumber);
    const cleanPan = dto.panNumber.trim().toUpperCase();
    const cleanAadhaar = dto.aadhaarNumber.trim();

    const otpIdentifier = await this.verifyEkycOtpOrThrow(
      userId,
      dto.otp,
      cleanAadhaar,
      cleanPan,
      linkedMobile,
    );

    const composedAddress =
      dto.fullAddress?.trim() ||
      `${dto.street.trim()}, ${dto.city.trim()}, ${dto.district.trim()}, ${dto.state.trim()} - ${dto.pincode.trim()}`;

    // Generate cryptographically random 11-digit Account No, 15-digit eKYC No, 11-digit CIFS No,
    // random 6-digit IFSC Code, and formatted Bank Address from user's demographics
    const accountNumber = this.generate11DigitAccountNumber();
    const ekycNumber = this.generate15DigitEkycNumber();
    const cifsNumber = this.generate11DigitCifsNumber();
    const { ifscCode, bankAddress } = generateDemographicIfsc(
      dto.bankName,
      {
        street: dto.street,
        city: dto.city,
        district: dto.district,
        state: dto.state,
        pincode: dto.pincode,
        fullAddress: composedAddress,
      },
      dto.ifscPrefix,
    );

    const now = new Date();
    const nextYearExpiry = new Date(now);
    nextYearExpiry.setFullYear(now.getFullYear() + 1);

    const existingCount = await this.prisma.bankAccount.count({ where: { userId } });
    const isPrimary = existingCount === 0;

    const bankAccount = await this.prisma.$transaction(async (tx) => {
      await tx.verification.deleteMany({
        where: { identifier: otpIdentifier },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          name: dto.fullName.trim(),
          phone: user.phone || linkedMobile,
          kycStatus: 'VERIFIED',
          ekycNumber,
          ekycYear: now.getFullYear(),
          ekycVerifiedAt: now,
          ekycExpiresAt: nextYearExpiry,
          aadhaarHash: this.hashAadhaar(cleanAadhaar),
          aadhaarLast4: cleanAadhaar.slice(-4),
          panNumber: cleanPan,
          ekycLinkedPhone: linkedMobile,
          dob: dto.dob,
          guardianName: dto.guardianName.trim(),
          street: dto.street.trim(),
          city: dto.city.trim(),
          district: dto.district.trim(),
          state: dto.state.trim(),
          pincode: dto.pincode.trim(),
          fullAddress: composedAddress,
          annualIncome: dto.annualIncome,
          occupation: dto.occupation,
          nomineeName: dto.nomineeName?.trim() || null,
        },
      });

      return tx.bankAccount.create({
        data: {
          userId,
          accountNumber,
          ifscCode,
          branchName: bankAddress,
          bankName: dto.bankName.trim(),
          holderName: dto.fullName.trim(),
          cifsNumber,
          ekycNumber,
          accountOrigin: 'OPENED',
          kycVerifiedAt: now,
          ekycExpiresAt: nextYearExpiry,
          isVerified: true,
          isPrimary,
        },
      });
    });

    return {
      success: true,
      message: `New ${dto.bankName} account opened & linked with eKYC verification!`,
      bankAccount,
      generated: {
        accountNumber,
        ekycNumber,
        cifsNumber,
        ifscCode,
        bankAddress,
        ekycExpiresAt: nextYearExpiry,
      },
    };
  }

  async findAll(userId: string) {
    const accounts = await this.prisma.bankAccount.findMany({
      where: { userId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
    return accounts.map((acc) => ({
      ...acc,
      branchName: this.sanitizeBankAddress(acc.branchName),
    }));
  }

  async findOne(userId: string, id: string) {
    const account = await this.prisma.bankAccount.findUnique({
      where: { id },
    });
    if (!account) throw new NotFoundException('Bank account not found');
    if (account.userId !== userId) throw new ForbiddenException('Not your bank account');
    return {
      ...account,
      branchName: this.sanitizeBankAddress(account.branchName),
    };
  }

  async create(userId: string, dto: CreateBankAccountDto) {
    // MANDATORY eKYC & Annual Re-eKYC Check: banks can never be linked without valid eKYC
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        kycStatus: true,
        ekycNumber: true,
        ekycYear: true,
        ekycVerifiedAt: true,
        ekycExpiresAt: true,
        street: true,
        city: true,
        district: true,
        state: true,
        pincode: true,
        fullAddress: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const { isVerified, needsReEkyc } = this.computeEkycValidity(user);
    if (!isVerified) {
      throw new ForbiddenException(
        needsReEkyc
          ? 'Annual Re-eKYC required! Your eKYC validity has expired for this consecutive year. Please complete Re-eKYC verification before linking a bank account.'
          : 'eKYC verification is mandatory! Complete 12-digit Aadhaar, PAN, and Bank-Linked Mobile eKYC before linking any bank account.',
      );
    }

    // Check if account number already linked for this user
    const existing = await this.prisma.bankAccount.findFirst({
      where: { userId, accountNumber: dto.accountNumber },
    });
    if (existing) {
      throw new ConflictException('Bank account already linked');
    }

    const count = await this.prisma.bankAccount.count({ where: { userId } });
    const isPrimary = count === 0 || dto.isPrimary === true;

    if (isPrimary && count > 0) {
      await this.prisma.bankAccount.updateMany({
        where: { userId },
        data: { isPrimary: false },
      });
    }

    const { bankAddress } = generateDemographicIfsc(dto.bankName, {
      street: user.street,
      city: user.city,
      district: user.district,
      state: user.state,
      pincode: user.pincode,
      fullAddress: user.fullAddress,
    });

    return this.prisma.bankAccount.create({
      data: {
        userId,
        accountNumber: dto.accountNumber.trim(),
        ifscCode: dto.ifscCode.trim().toUpperCase(),
        branchName: bankAddress,
        bankName: dto.bankName.trim(),
        holderName: dto.holderName || dto.accountHolderName || 'Account Holder',
        ekycNumber: user.ekycNumber,
        accountOrigin: 'LINKED',
        kycVerifiedAt: user.ekycVerifiedAt,
        ekycExpiresAt: user.ekycExpiresAt,
        isVerified: true,
        isPrimary,
      },
    });
  }

  async setPrimary(userId: string, id: string) {
    await this.findOne(userId, id);

    await this.prisma.$transaction([
      this.prisma.bankAccount.updateMany({
        where: { userId },
        data: { isPrimary: false },
      }),
      this.prisma.bankAccount.update({
        where: { id },
        data: { isPrimary: true },
      }),
    ]);

    return { message: 'Primary bank account updated' };
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);

    await this.prisma.bankAccount.delete({
      where: { id },
    });

    return { message: 'Bank account removed successfully' };
  }
}
