import {
  IsString,
  IsNotEmpty,
  Length,
  IsOptional,
  IsBoolean,
  Matches,
  IsEmail,
  MinLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateBankAccountDto {
  @ApiProperty({ example: "12345678901", description: "Bank account number" })
  @IsString()
  @IsNotEmpty()
  accountNumber: string;

  @ApiProperty({ example: "HDFC0001234", description: "IFSC Code" })
  @IsString()
  @Length(11, 11)
  ifscCode: string;

  @ApiProperty({ example: "HDFC Bank", description: "Bank name" })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiPropertyOptional({
    example: "John Doe",
    description: "Account holder name",
  })
  @IsString()
  @IsOptional()
  holderName?: string;

  @ApiPropertyOptional({
    example: "John Doe",
    description: "Account holder name (alias)",
  })
  @IsString()
  @IsOptional()
  accountHolderName?: string;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

export class SendEkycOtpDto {
  @ApiProperty({ example: "234567890123", description: "12-digit Aadhaar number" })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{12}$/, { message: "Aadhaar number must be exactly 12 digits" })
  aadhaarNumber: string;

  @ApiProperty({ example: "ABCDE1234F", description: "10-character PAN Card number" })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/, {
    message: "PAN Card must follow valid format (e.g., ABCDE1234F)",
  })
  panNumber: string;

  @ApiProperty({ example: "9876543210", description: "Bank-linked 10-digit mobile number" })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(\+91[\s-]?)?[6-9]\d{9}$/, {
    message: "Mobile number must be a valid 10-digit Indian mobile number",
  })
  mobileNumber: string;

  @ApiPropertyOptional({ example: "rahul@example.com", description: "Optional email override for new account opening" })
  @IsEmail()
  @IsOptional()
  email?: string;
}

export class VerifyEkycDto {
  @ApiProperty({ example: "234567890123", description: "12-digit Aadhaar number" })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{12}$/, { message: "Aadhaar number must be exactly 12 digits" })
  aadhaarNumber: string;

  @ApiProperty({ example: "ABCDE1234F", description: "10-character PAN Card number" })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/, {
    message: "PAN Card must follow valid format (e.g., ABCDE1234F)",
  })
  panNumber: string;

  @ApiProperty({ example: "9876543210", description: "Bank-linked 10-digit mobile number" })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(\+91[\s-]?)?[6-9]\d{9}$/, {
    message: "Mobile number must be a valid 10-digit Indian mobile number",
  })
  mobileNumber: string;

  @ApiProperty({ example: "482910", description: "Mandatory 6-digit eKYC verification OTP" })
  @IsString()
  @IsNotEmpty({ message: "eKYC verification OTP is mandatory" })
  @Matches(/^\d{6}$/, { message: "eKYC OTP must be exactly 6 digits" })
  otp: string;
}

export class OpenNewBankAccountDto {
  @ApiProperty({ example: "State Bank of India" })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiPropertyOptional({ example: "SBIN", description: "4-letter bank IFSC prefix" })
  @IsString()
  @IsOptional()
  ifscPrefix?: string;

  @ApiProperty({ example: "234567890123", description: "12-digit Aadhaar number" })
  @IsString()
  @Matches(/^\d{12}$/, { message: "Aadhaar number must be exactly 12 digits" })
  aadhaarNumber: string;

  @ApiProperty({ example: "ABCDE1234F", description: "10-character PAN number" })
  @IsString()
  @Matches(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/, {
    message: "PAN Card must follow valid format (e.g., ABCDE1234F)",
  })
  panNumber: string;

  @ApiProperty({ example: "Rahul Sharma" })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: "1998-05-14" })
  @IsString()
  @IsNotEmpty()
  dob: string;

  @ApiProperty({ example: "Rajesh Sharma" })
  @IsString()
  @MinLength(2)
  guardianName: string;

  @ApiProperty({ example: "42 MG Road, Indiranagar" })
  @IsString()
  @MinLength(2, { message: "Street / House No is required" })
  street: string;

  @ApiProperty({ example: "Bengaluru" })
  @IsString()
  @MinLength(2, { message: "City is required" })
  city: string;

  @ApiProperty({ example: "Bengaluru Urban" })
  @IsString()
  @MinLength(2, { message: "District is required" })
  district: string;

  @ApiProperty({ example: "Karnataka" })
  @IsString()
  @MinLength(2, { message: "State is required" })
  state: string;

  @ApiProperty({ example: "560001" })
  @IsString()
  @Matches(/^[1-8]\d{5}$/, {
    message: "Pincode must be a valid 6-digit Indian PIN code",
  })
  pincode: string;

  @ApiPropertyOptional({ example: "42 MG Road, Bengaluru, Karnataka 560001" })
  @IsString()
  @IsOptional()
  fullAddress?: string;

  @ApiProperty({ example: "5-10 Lakhs" })
  @IsString()
  @IsNotEmpty()
  annualIncome: string;

  @ApiProperty({ example: "Salaried" })
  @IsString()
  @IsNotEmpty()
  occupation: string;

  @ApiProperty({ example: "9876543210" })
  @IsString()
  @Matches(/^(\+91[\s-]?)?[6-9]\d{9}$/, {
    message: "Mobile number must be a valid 10-digit Indian mobile number",
  })
  mobileNumber: string;

  @ApiProperty({ example: "rahul@example.com" })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: "Anita Sharma" })
  @IsString()
  @IsOptional()
  nomineeName?: string;

  @ApiProperty({ example: "482910", description: "Mandatory 6-digit eKYC verification OTP" })
  @IsString()
  @IsNotEmpty({ message: "eKYC verification OTP is mandatory" })
  @Matches(/^\d{6}$/, { message: "eKYC OTP must be exactly 6 digits" })
  otp: string;
}
