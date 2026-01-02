import { authenticator } from "otplib";

const twoFAToken = (): string => {
  const secret = process.env.ZERODHA_OTP_SECRET as string;
  const token2 = authenticator.generate(secret);
  return token2;
};

export { twoFAToken };
