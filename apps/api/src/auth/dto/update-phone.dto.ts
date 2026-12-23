import { IsNotEmpty, IsString, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UpdatePhoneDto {
  @ApiProperty({
    example: "9876543210",
    description: "10-digit Indian mobile number (with or without +91 prefix)",
  })
  @IsString()
  @IsNotEmpty({ message: "Mobile number is required" })
  @Matches(/^(\+91[\s-]?)?[6-9]\d{9}$/, {
    message: "Please enter a valid 10-digit mobile number starting with 6-9",
  })
  phone: string;
}
