import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BankAccountsService } from './bank-accounts.service';
import {
  CreateBankAccountDto,
  SendEkycOtpDto,
  VerifyEkycDto,
  OpenNewBankAccountDto,
} from './dto/bank-account.dto';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { ArcjetAuth } from '../arcjet/arcjet.decorators';

@ApiTags('bank-accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bank-accounts')
export class BankAccountsController {
  constructor(private readonly bankAccountsService: BankAccountsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all linked bank accounts for current user' })
  async findAll(@CurrentUser('id') userId: string) {
    return this.bankAccountsService.findAll(userId);
  }

  @Get('ekyc-status')
  @ApiOperation({ summary: 'Get current user eKYC & annual Re-eKYC verification status' })
  async getEkycStatus(@CurrentUser('id') userId: string) {
    return this.bankAccountsService.getEkycStatus(userId);
  }

  @Post('ekyc/send-otp')
  @ArcjetAuth()
  @ApiOperation({ summary: 'Send mandatory 6-digit eKYC verification OTP to registered Email & Bank-Linked Mobile Number' })
  async sendEkycOtp(
    @CurrentUser('id') userId: string,
    @Body() dto: SendEkycOtpDto,
  ) {
    return this.bankAccountsService.sendEkycOtp(userId, dto);
  }

  @Post('ekyc')
  @ArcjetAuth()
  @ApiOperation({ summary: 'Complete or renew annual Re-eKYC after mandatory OTP verification' })
  async verifyEkyc(
    @CurrentUser('id') userId: string,
    @Body() dto: VerifyEkycDto,
  ) {
    return this.bankAccountsService.verifyEkyc(userId, dto);
  }

  @Post('open-account')
  @ArcjetAuth()
  @ApiOperation({ summary: 'Open a new bank account with eKYC and randomly generate 11-digit Account No, 15-digit eKYC No, and CIFS No' })
  async openNewAccount(
    @CurrentUser('id') userId: string,
    @Body() dto: OpenNewBankAccountDto,
  ) {
    return this.bankAccountsService.openNewAccount(userId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific bank account' })
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.bankAccountsService.findOne(userId, id);
  }

  @Post()
  @ArcjetAuth()
  @ApiOperation({ summary: 'Link an existing bank account (requires active eKYC)' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateBankAccountDto,
  ) {
    return this.bankAccountsService.create(userId, dto);
  }

  @Patch(':id/primary')
  @ApiOperation({ summary: 'Set bank account as primary' })
  async setPrimary(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.bankAccountsService.setPrimary(userId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Unlink/remove a bank account' })
  async remove(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.bankAccountsService.remove(userId, id);
  }
}
