export interface AccountFieldSpec {
  name: string;
  example: string;
  description?: string;
}

export interface AccountTypeSpec {
  accountType: string;
  fields: AccountFieldSpec[];
  beneficiaryRequired: boolean;
  beneficiaryFields?: Record<string, unknown>;
}

export const accountTypeSpecs: Record<string, AccountTypeSpec> = {
  USD_ACCOUNT: {
    accountType: 'USD_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '123456789' },
      { name: 'routingNumber', example: '021000021' },
      { name: 'bankAccountType', example: 'CHECKING', description: 'CHECKING or SAVINGS' },
    ],
    beneficiaryRequired: true,
  },
  EUR_ACCOUNT: {
    accountType: 'EUR_ACCOUNT',
    fields: [
      { name: 'iban', example: 'DE89370400440532013000' },
      { name: 'swiftCode', example: 'DEUTDEFF', description: 'Optional' },
    ],
    beneficiaryRequired: true,
  },
  GBP_ACCOUNT: {
    accountType: 'GBP_ACCOUNT',
    fields: [
      { name: 'sortCode', example: '123456' },
      { name: 'accountNumber', example: '12345678' },
    ],
    beneficiaryRequired: true,
  },
  BRL_ACCOUNT: {
    accountType: 'BRL_ACCOUNT',
    fields: [
      { name: 'pixKey', example: '55119876543210' },
      { name: 'pixKeyType', example: 'PHONE', description: 'CPF, CNPJ, EMAIL, PHONE, or RANDOM' },
      { name: 'taxId', example: '12345678901' },
    ],
    beneficiaryRequired: true,
  },
  MXN_ACCOUNT: {
    accountType: 'MXN_ACCOUNT',
    fields: [
      { name: 'clabeNumber', example: '123456789012345678' },
    ],
    beneficiaryRequired: true,
  },
  INR_ACCOUNT: {
    accountType: 'INR_ACCOUNT',
    fields: [
      { name: 'vpa', example: 'customer@okbank', description: 'For UPI' },
      { name: 'accountNumber', example: '000111222333', description: 'For NEFT/RTGS (9-18 digits)' },
      { name: 'ifsc', example: 'HDFC0001234', description: 'For NEFT/RTGS (11-character branch code)' },
      { name: 'rail', example: 'NEFT', description: 'NEFT or RTGS' },
      { name: 'bankName', example: 'HDFC Bank', description: 'Optional' },
    ],
    beneficiaryRequired: true,
  },
  DKK_ACCOUNT: {
    accountType: 'DKK_ACCOUNT',
    fields: [
      { name: 'iban', example: 'DK5000400440116243' },
      { name: 'swiftCode', example: 'NDEADKKK', description: 'Optional' },
    ],
    beneficiaryRequired: true,
  },
  NGN_ACCOUNT: {
    accountType: 'NGN_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '0123456789' },
      { name: 'bankName', example: 'First Bank of Nigeria' },
    ],
    beneficiaryRequired: true,
  },
  CAD_ACCOUNT: {
    accountType: 'CAD_ACCOUNT',
    fields: [
      { name: 'bankCode', example: '001' },
      { name: 'branchCode', example: '00012' },
      { name: 'accountNumber', example: '1234567' },
    ],
    beneficiaryRequired: true,
  },
  PHP_ACCOUNT: {
    accountType: 'PHP_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'BDO Unibank' },
      { name: 'accountNumber', example: '001234567890' },
    ],
    beneficiaryRequired: true,
  },
  SGD_ACCOUNT: {
    accountType: 'SGD_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'DBS Bank Ltd' },
      { name: 'swiftCode', example: 'DBSSSGSG' },
      { name: 'accountNumber', example: '0123456789' },
    ],
    beneficiaryRequired: true,
  },
  HKD_ACCOUNT: {
    accountType: 'HKD_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'HSBC Hong Kong' },
      { name: 'accountNumber', example: '123456789012' },
      { name: 'swiftCode', example: 'HSBCHKHHHKH' },
    ],
    beneficiaryRequired: true,
  },
  IDR_ACCOUNT: {
    accountType: 'IDR_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '1234567890' },
      { name: 'bankName', example: 'Bank Central Asia' },
      { name: 'swiftCode', example: 'CENAIDJA' },
      { name: 'phoneNumber', example: '+6281234567890' },
    ],
    beneficiaryRequired: true,
  },
  KES_ACCOUNT: {
    accountType: 'KES_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+254712345678' },
      { name: 'provider', example: 'M-PESA', description: 'Mobile money provider' },
    ],
    beneficiaryRequired: true,
  },
  MYR_ACCOUNT: {
    accountType: 'MYR_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'Maybank' },
      { name: 'accountNumber', example: '1234567890' },
      { name: 'swiftCode', example: 'MABORUMMYYY' },
    ],
    beneficiaryRequired: true,
  },
  RWF_ACCOUNT: {
    accountType: 'RWF_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+250781234567' },
      { name: 'provider', example: 'MTN', description: 'MTN or AIRTEL' },
    ],
    beneficiaryRequired: true,
  },
  THB_ACCOUNT: {
    accountType: 'THB_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'Bangkok Bank' },
      { name: 'accountNumber', example: '1234567890' },
      { name: 'swiftCode', example: 'BKKBTHBK' },
    ],
    beneficiaryRequired: true,
  },
  TZS_ACCOUNT: {
    accountType: 'TZS_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+255712345678' },
      { name: 'provider', example: 'VODACOM', description: 'AIRTEL or VODACOM' },
    ],
    beneficiaryRequired: true,
  },
  VND_ACCOUNT: {
    accountType: 'VND_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'Vietcombank' },
      { name: 'accountNumber', example: '1234567890' },
      { name: 'swiftCode', example: 'BFTVVNVX' },
    ],
    beneficiaryRequired: true,
  },
  ZAR_ACCOUNT: {
    accountType: 'ZAR_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '1234567890' },
      { name: 'bankName', example: 'Standard Bank' },
    ],
    beneficiaryRequired: true,
  },
  ZMW_ACCOUNT: {
    accountType: 'ZMW_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+260971234567' },
      { name: 'provider', example: 'MTN', description: 'TNM, AIRTEL, ZAMTEL, or MTN' },
    ],
    beneficiaryRequired: true,
  },
  MWK_ACCOUNT: {
    accountType: 'MWK_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+265991234567' },
      { name: 'provider', example: 'AIRTEL', description: 'Mobile money provider' },
    ],
    beneficiaryRequired: true,
  },
  UGX_ACCOUNT: {
    accountType: 'UGX_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+256771234567' },
      { name: 'provider', example: 'MTN', description: 'Mobile money provider' },
    ],
    beneficiaryRequired: true,
  },
  XOF_ACCOUNT: {
    accountType: 'XOF_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+221771234567' },
      { name: 'provider', example: 'ORANGE', description: 'Mobile money provider' },
      { name: 'region', example: 'SN', description: 'Country code (BJ, CI, SN, or TG)' },
    ],
    beneficiaryRequired: true,
  },
  SPARK_WALLET: {
    accountType: 'SPARK_WALLET',
    fields: [
      { name: 'address', example: 'spark1pgssyuuuhnrrdjswal5c3s3rafw9w3y5dd4cjy' },
    ],
    beneficiaryRequired: false,
  },
  LIGHTNING: {
    accountType: 'LIGHTNING',
    fields: [
      { name: 'lightningAddress', example: 'customer@lightningwallet.com', description: 'One of: invoice, bolt12, or lightningAddress' },
    ],
    beneficiaryRequired: false,
  },
  SOLANA_WALLET: {
    accountType: 'SOLANA_WALLET',
    fields: [
      { name: 'address', example: '4Nd1m6Qkq7RfKuE5vQ9qP9Tn6H94Ueqb4xXHzsAbd8Wg' },
    ],
    beneficiaryRequired: false,
  },
  TRON_WALLET: {
    accountType: 'TRON_WALLET',
    fields: [
      { name: 'address', example: 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL' },
    ],
    beneficiaryRequired: false,
  },
  POLYGON_WALLET: {
    accountType: 'POLYGON_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  BASE_WALLET: {
    accountType: 'BASE_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  ETHEREUM_WALLET: {
    accountType: 'ETHEREUM_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  PLASMA_WALLET: {
    accountType: 'PLASMA_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  ARBITRUM_WALLET: {
    accountType: 'ARBITRUM_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  OPTIMISM_WALLET: {
    accountType: 'OPTIMISM_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  AVALANCHE_WALLET: {
    accountType: 'AVALANCHE_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  TEMPO_WALLET: {
    accountType: 'TEMPO_WALLET',
    fields: [
      { name: 'address', example: '0xAbCDEF1234567890aBCdEf1234567890ABcDef12' },
    ],
    beneficiaryRequired: false,
  },
  AED_ACCOUNT: {
    accountType: 'AED_ACCOUNT',
    fields: [
      { name: 'iban', example: 'AE070331234567890123456', description: 'UAE IBAN (23 characters)' },
      { name: 'swiftCode', example: 'EBILAEAD', description: 'Optional' },
    ],
    beneficiaryRequired: true,
  },
  ILS_ACCOUNT: {
    accountType: 'ILS_ACCOUNT',
    fields: [
      { name: 'iban', example: 'IL620108000000099999999', description: 'Israeli IBAN (23 characters, starts with IL)' },
      { name: 'bankName', example: 'Bank Leumi' },
    ],
    beneficiaryRequired: true,
  },
  BWP_ACCOUNT: {
    accountType: 'BWP_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+26771234567' },
      { name: 'provider', example: 'Orange', description: 'Mobile money provider' },
    ],
    beneficiaryRequired: true,
  },
  XAF_ACCOUNT: {
    accountType: 'XAF_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+237671234567' },
      { name: 'provider', example: 'MTN', description: 'Mobile money provider' },
      { name: 'region', example: 'CM', description: 'Country code (CM or CG)' },
    ],
    beneficiaryRequired: true,
  },
  BDT_ACCOUNT: {
    accountType: 'BDT_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'BRAC Bank' },
      { name: 'accountNumber', example: '1234567890123', description: 'For bank transfer' },
      { name: 'branchCode', example: '12345', description: '5-digit branch code (optional)' },
      { name: 'phoneNumber', example: '+8801712345678', description: 'For mobile money' },
      { name: 'swiftCode', example: 'BABORUMMYYY', description: 'Optional' },
    ],
    beneficiaryRequired: true,
  },
  COP_ACCOUNT: {
    accountType: 'COP_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'Bancolombia' },
      { name: 'accountNumber', example: '1234567890', description: 'For bank transfer' },
      { name: 'bankAccountType', example: 'CHECKING', description: 'CHECKING or SAVINGS (for bank transfer)' },
      { name: 'phoneNumber', example: '+573001234567', description: 'For mobile money' },
    ],
    beneficiaryRequired: true,
  },
  EGP_ACCOUNT: {
    accountType: 'EGP_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'National Bank of Egypt' },
      { name: 'iban', example: 'EG380019000500000000263180002', description: 'For bank transfer (29 chars, starts with EG)' },
      { name: 'phoneNumber', example: '+201012345678', description: 'For mobile money' },
    ],
    beneficiaryRequired: true,
  },
  GHS_ACCOUNT: {
    accountType: 'GHS_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'GCB Bank' },
      { name: 'accountNumber', example: '1234567890', description: 'For bank transfer' },
      { name: 'phoneNumber', example: '+233241234567', description: 'For mobile money' },
    ],
    beneficiaryRequired: true,
  },
  GTQ_ACCOUNT: {
    accountType: 'GTQ_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '1234567890' },
      { name: 'bankAccountType', example: 'CHECKING', description: 'CHECKING or SAVINGS' },
      { name: 'bankName', example: 'Banco GYT Continental' },
    ],
    beneficiaryRequired: true,
  },
  HTG_ACCOUNT: {
    accountType: 'HTG_ACCOUNT',
    fields: [
      { name: 'phoneNumber', example: '+50934567890' },
    ],
    beneficiaryRequired: true,
  },
  JMD_ACCOUNT: {
    accountType: 'JMD_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '1234567890' },
      { name: 'branchCode', example: '12345', description: '5-digit branch code' },
      { name: 'bankAccountType', example: 'CHECKING', description: 'CHECKING or SAVINGS' },
      { name: 'bankName', example: 'Bank of Nova Scotia' },
    ],
    beneficiaryRequired: true,
  },
  PKR_ACCOUNT: {
    accountType: 'PKR_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'HBL' },
      { name: 'accountNumber', example: '1234567890123456', description: 'For bank transfer' },
      { name: 'iban', example: 'PK36SCBL0000001123456702', description: 'Optional (24 chars, starts with PK)' },
      { name: 'phoneNumber', example: '+923001234567', description: 'For mobile money' },
    ],
    beneficiaryRequired: true,
  },
  SLV_ACCOUNT: {
    accountType: 'SLV_ACCOUNT',
    fields: [
      { name: 'bankName', example: 'Banco Cuscatlan', description: 'BANK_TRANSFER only' },
      { name: 'accountNumber', example: '0123456789', description: 'BANK_TRANSFER only' },
      { name: 'bankAccountType', example: 'CHECKING', description: 'CHECKING or SAVINGS (BANK_TRANSFER only)' },
      { name: 'phoneNumber', example: '+50312345678', description: 'MOBILE_MONEY only (Tigo Money)' },
    ],
    beneficiaryRequired: true,
  },
  CNY_ACCOUNT: {
    accountType: 'CNY_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '1234567890', description: 'For BANK_TRANSFER rail' },
      { name: 'phoneNumber', example: '+8613812345678', description: 'For MOBILE_MONEY rail' },
      { name: 'bankName', example: 'Industrial and Commercial Bank of China' },
    ],
    beneficiaryRequired: true,
  },
  CHF_ACCOUNT: {
    accountType: 'CHF_ACCOUNT',
    fields: [
      { name: 'iban', example: 'CH9300762011623852957', description: 'Swiss IBAN (21 characters)' },
    ],
    beneficiaryRequired: true,
  },
  TRY_ACCOUNT: {
    accountType: 'TRY_ACCOUNT',
    fields: [
      { name: 'iban', example: 'TR330006100519786457841326', description: 'Turkish IBAN (26 characters)' },
      { name: 'bankName', example: 'Garanti BBVA', description: 'From GET /discoveries' },
    ],
    beneficiaryRequired: true,
  },
  RON_ACCOUNT: {
    accountType: 'RON_ACCOUNT',
    fields: [
      { name: 'iban', example: 'RO49AAAA1B31007593840000', description: 'Romanian IBAN (24 characters)' },
    ],
    beneficiaryRequired: true,
  },
  KRW_ACCOUNT: {
    accountType: 'KRW_ACCOUNT',
    fields: [
      { name: 'accountNumber', example: '1002123456789' },
      { name: 'bankName', example: 'Kookmin Bank', description: 'From GET /discoveries' },
    ],
    beneficiaryRequired: true,
    beneficiaryFields: { phoneNumber: '+821012345678' },
  },
  AUD_ACCOUNT: {
    accountType: 'AUD_ACCOUNT',
    fields: [
      { name: 'bsbNumber', example: '062000', description: 'BSB number (6 digits)' },
      { name: 'accountNumber', example: '12345678', description: '5-10 digits' },
    ],
    beneficiaryRequired: true,
    beneficiaryFields: {
      address: { line1: '1 Martin Place', city: 'Sydney', state: 'NSW', postalCode: '2000', country: 'AU' },
    },
  },
  ARS_ACCOUNT: {
    accountType: 'ARS_ACCOUNT',
    fields: [
      { name: 'cbu', example: '2850590940090418135201', description: 'CBU or CVU (22 digits)' },
      { name: 'bankAccountType', example: 'CHECKING', description: 'CHECKING or SAVINGS' },
    ],
    beneficiaryRequired: true,
    beneficiaryFields: {
      phoneNumber: '+5491123456789',
      documentType: 'CUIL',
      documentNumber: '20-30123456-3',
      address: { line1: 'Av. Corrientes 1234', city: 'Buenos Aires', postalCode: 'C1043', country: 'AR' },
    },
  },
  CZK_ACCOUNT: {
    accountType: 'CZK_ACCOUNT',
    fields: [
      { name: 'iban', example: 'CZ6508000000192000145399', description: 'Czech IBAN (24 characters)' },
    ],
    beneficiaryRequired: true,
  },
  PLN_ACCOUNT: {
    accountType: 'PLN_ACCOUNT',
    fields: [
      { name: 'iban', example: 'PL61109010140000071219812874', description: 'Polish IBAN (28 characters)' },
    ],
    beneficiaryRequired: true,
  },
  SEK_ACCOUNT: {
    accountType: 'SEK_ACCOUNT',
    fields: [
      { name: 'iban', example: 'SE4550000000058398257466', description: 'Swedish IBAN (24 characters)' },
    ],
    beneficiaryRequired: true,
  },
};
