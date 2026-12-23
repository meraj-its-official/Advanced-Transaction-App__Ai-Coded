export interface IndianBank {
  id: string;
  name: string;
  shortName: string;
  ifscPrefix: string;
  category: 'Public Sector' | 'Private Sector' | 'Small Finance' | 'Payments Bank' | 'Co-operative' | 'Foreign Bank';
  primaryColor: string;
  secondaryColor: string;
  isMajor: boolean;
}

// Top 6 Major Banks of India — rendered statically in the upper grid
export const MAJOR_INDIAN_BANKS: IndianBank[] = [
  {
    id: 'sbi',
    name: 'State Bank of India',
    shortName: 'SBI',
    ifscPrefix: 'SBIN',
    category: 'Public Sector',
    primaryColor: '#1d4ed8',
    secondaryColor: '#38bdf8',
    isMajor: true,
  },
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    shortName: 'HDFC',
    ifscPrefix: 'HDFC',
    category: 'Private Sector',
    primaryColor: '#004c8f',
    secondaryColor: '#ed232a',
    isMajor: true,
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    shortName: 'ICICI',
    ifscPrefix: 'ICIC',
    category: 'Private Sector',
    primaryColor: '#b91c1c',
    secondaryColor: '#f97316',
    isMajor: true,
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    shortName: 'AXIS',
    ifscPrefix: 'UTIB',
    category: 'Private Sector',
    primaryColor: '#97144d',
    secondaryColor: '#ec4899',
    isMajor: true,
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    shortName: 'KOTAK',
    ifscPrefix: 'KKBK',
    category: 'Private Sector',
    primaryColor: '#dc2626',
    secondaryColor: '#1e3a8a',
    isMajor: true,
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank',
    shortName: 'PNB',
    ifscPrefix: 'PUNB',
    category: 'Public Sector',
    primaryColor: '#9f1239',
    secondaryColor: '#f59e0b',
    isMajor: true,
  },
];

// Remaining All-India Banks — rendered in the scrollable directory below
export const OTHER_INDIAN_BANKS: IndianBank[] = [
  { id: 'bob', name: 'Bank of Baroda', shortName: 'BOB', ifscPrefix: 'BARB', category: 'Public Sector', primaryColor: '#ea580c', secondaryColor: '#fed7aa', isMajor: false },
  { id: 'canara', name: 'Canara Bank', shortName: 'CANARA', ifscPrefix: 'CNRB', category: 'Public Sector', primaryColor: '#0284c7', secondaryColor: '#facc15', isMajor: false },
  { id: 'union', name: 'Union Bank of India', shortName: 'UBI', ifscPrefix: 'UBIN', category: 'Public Sector', primaryColor: '#b91c1c', secondaryColor: '#2563eb', isMajor: false },
  { id: 'boi', name: 'Bank of India', shortName: 'BOI', ifscPrefix: 'BKID', category: 'Public Sector', primaryColor: '#1e3a8a', secondaryColor: '#f97316', isMajor: false },
  { id: 'indian', name: 'Indian Bank', shortName: 'IND', ifscPrefix: 'IDIB', category: 'Public Sector', primaryColor: '#0369a1', secondaryColor: '#eab308', isMajor: false },
  { id: 'cbi', name: 'Central Bank of India', shortName: 'CBI', ifscPrefix: 'CBIN', category: 'Public Sector', primaryColor: '#1d4ed8', secondaryColor: '#ef4444', isMajor: false },
  { id: 'iob', name: 'Indian Overseas Bank', shortName: 'IOB', ifscPrefix: 'IOBA', category: 'Public Sector', primaryColor: '#1e40af', secondaryColor: '#38bdf8', isMajor: false },
  { id: 'uco', name: 'UCO Bank', shortName: 'UCO', ifscPrefix: 'UCBA', category: 'Public Sector', primaryColor: '#0284c7', secondaryColor: '#fbbf24', isMajor: false },
  { id: 'bom', name: 'Bank of Maharashtra', shortName: 'BOM', ifscPrefix: 'MAHB', category: 'Public Sector', primaryColor: '#0369a1', secondaryColor: '#93c5fd', isMajor: false },
  { id: 'psb', name: 'Punjab & Sind Bank', shortName: 'PSB', ifscPrefix: 'PSIB', category: 'Public Sector', primaryColor: '#15803d', secondaryColor: '#facc15', isMajor: false },
  { id: 'indusind', name: 'IndusInd Bank', shortName: 'INDUS', ifscPrefix: 'INDB', category: 'Private Sector', primaryColor: '#991b1b', secondaryColor: '#fbbf24', isMajor: false },
  { id: 'yes', name: 'Yes Bank', shortName: 'YES', ifscPrefix: 'YESB', category: 'Private Sector', primaryColor: '#1d4ed8', secondaryColor: '#dc2626', isMajor: false },
  { id: 'idfc', name: 'IDFC FIRST Bank', shortName: 'IDFC', ifscPrefix: 'IDFB', category: 'Private Sector', primaryColor: '#9f1239', secondaryColor: '#fda4af', isMajor: false },
  { id: 'federal', name: 'Federal Bank', shortName: 'FED', ifscPrefix: 'FDRL', category: 'Private Sector', primaryColor: '#0369a1', secondaryColor: '#f59e0b', isMajor: false },
  { id: 'rbl', name: 'RBL Bank', shortName: 'RBL', ifscPrefix: 'RATN', category: 'Private Sector', primaryColor: '#1e3a8a', secondaryColor: '#ef4444', isMajor: false },
  { id: 'bandhan', name: 'Bandhan Bank', shortName: 'BANDHAN', ifscPrefix: 'BDBL', category: 'Private Sector', primaryColor: '#be123c', secondaryColor: '#f59e0b', isMajor: false },
  { id: 'sib', name: 'South Indian Bank', shortName: 'SIB', ifscPrefix: 'SIBL', category: 'Private Sector', primaryColor: '#b91c1c', secondaryColor: '#e2e8f0', isMajor: false },
  { id: 'karnataka', name: 'Karnataka Bank', shortName: 'KBL', ifscPrefix: 'KARB', category: 'Private Sector', primaryColor: '#7c2d12', secondaryColor: '#fb923c', isMajor: false },
  { id: 'kvb', name: 'Karur Vysya Bank', shortName: 'KVB', ifscPrefix: 'KVBL', category: 'Private Sector', primaryColor: '#15803d', secondaryColor: '#fbbf24', isMajor: false },
  { id: 'cub', name: 'City Union Bank', shortName: 'CUB', ifscPrefix: 'CIUB', category: 'Private Sector', primaryColor: '#0f766e', secondaryColor: '#5eead4', isMajor: false },
  { id: 'csb', name: 'CSB Bank', shortName: 'CSB', ifscPrefix: 'CSBK', category: 'Private Sector', primaryColor: '#0369a1', secondaryColor: '#f97316', isMajor: false },
  { id: 'tmb', name: 'Tamilnad Mercantile Bank', shortName: 'TMB', ifscPrefix: 'TMBL', category: 'Private Sector', primaryColor: '#7e22ce', secondaryColor: '#d8b4fe', isMajor: false },
  { id: 'jk', name: 'Jammu & Kashmir Bank', shortName: 'J&K', ifscPrefix: 'JAKA', category: 'Private Sector', primaryColor: '#166534', secondaryColor: '#ef4444', isMajor: false },
  { id: 'dcb', name: 'DCB Bank', shortName: 'DCB', ifscPrefix: 'DCBL', category: 'Private Sector', primaryColor: '#1d4ed8', secondaryColor: '#10b981', isMajor: false },
  { id: 'au', name: 'AU Small Finance Bank', shortName: 'AU', ifscPrefix: 'AUBL', category: 'Small Finance', primaryColor: '#6d28d9', secondaryColor: '#f97316', isMajor: false },
  { id: 'equitas', name: 'Equitas Small Finance Bank', shortName: 'EQUITAS', ifscPrefix: 'ESFB', category: 'Small Finance', primaryColor: '#1e40af', secondaryColor: '#34d399', isMajor: false },
  { id: 'ujjivan', name: 'Ujjivan Small Finance Bank', shortName: 'UJJIVAN', ifscPrefix: 'UJVN', category: 'Small Finance', primaryColor: '#0f766e', secondaryColor: '#a7f3d0', isMajor: false },
  { id: 'jana', name: 'Jana Small Finance Bank', shortName: 'JANA', ifscPrefix: 'JSFB', category: 'Small Finance', primaryColor: '#ea580c', secondaryColor: '#fde047', isMajor: false },
  { id: 'ippb', name: 'India Post Payments Bank', shortName: 'IPPB', ifscPrefix: 'IPOS', category: 'Payments Bank', primaryColor: '#b91c1c', secondaryColor: '#facc15', isMajor: false },
  { id: 'airtel', name: 'Airtel Payments Bank', shortName: 'AIRTEL', ifscPrefix: 'AIRP', category: 'Payments Bank', primaryColor: '#dc2626', secondaryColor: '#fecaca', isMajor: false },
  { id: 'paytm', name: 'Paytm Payments Bank', shortName: 'PAYTM', ifscPrefix: 'PYTM', category: 'Payments Bank', primaryColor: '#0284c7', secondaryColor: '#1e3a8a', isMajor: false },
  { id: 'jio', name: 'Jio Payments Bank', shortName: 'JIO', ifscPrefix: 'JIOP', category: 'Payments Bank', primaryColor: '#1d4ed8', secondaryColor: '#93c5fd', isMajor: false },
  { id: 'saraswat', name: 'Saraswat Co-operative Bank', shortName: 'SARASWAT', ifscPrefix: 'SRCB', category: 'Co-operative', primaryColor: '#c2410c', secondaryColor: '#fed7aa', isMajor: false },
  { id: 'hsbc', name: 'HSBC India', shortName: 'HSBC', ifscPrefix: 'HSBC', category: 'Foreign Bank', primaryColor: '#dc2626', secondaryColor: '#f8fafc', isMajor: false },
  { id: 'dbs', name: 'DBS Bank India', shortName: 'DBS', ifscPrefix: 'DBSS', category: 'Foreign Bank', primaryColor: '#b91c1c', secondaryColor: '#1e293b', isMajor: false },
];

export const ALL_INDIAN_BANKS: IndianBank[] = [
  ...MAJOR_INDIAN_BANKS,
  ...OTHER_INDIAN_BANKS,
];

// O(1) Hash-Map lookup by lowercase bank name
export const BANK_BY_NAME_MAP = new Map<string, IndianBank>(
  ALL_INDIAN_BANKS.map((b) => [b.name.toLowerCase(), b]),
);

export function findBankByName(bankName?: string): IndianBank | undefined {
  if (!bankName) return undefined;
  return BANK_BY_NAME_MAP.get(bankName.trim().toLowerCase());
}

const DEMOGRAPHIC_REGION_MAP = new Map<string, { code: string; label: string; postalPrefix: string }>([
  ['bengaluru', { code: 'BLR', label: 'Bengaluru', postalPrefix: '560' }],
  ['bangalore', { code: 'BLR', label: 'Bengaluru', postalPrefix: '560' }],
  ['mumbai', { code: 'MUM', label: 'Mumbai', postalPrefix: '400' }],
  ['bombay', { code: 'MUM', label: 'Mumbai', postalPrefix: '400' }],
  ['delhi', { code: 'DEL', label: 'New Delhi', postalPrefix: '110' }],
  ['new delhi', { code: 'DEL', label: 'New Delhi', postalPrefix: '110' }],
  ['hyderabad', { code: 'HYD', label: 'Hyderabad', postalPrefix: '500' }],
  ['chennai', { code: 'CHN', label: 'Chennai', postalPrefix: '600' }],
  ['madras', { code: 'CHN', label: 'Chennai', postalPrefix: '600' }],
  ['kolkata', { code: 'KOL', label: 'Kolkata', postalPrefix: '700' }],
  ['calcutta', { code: 'KOL', label: 'Kolkata', postalPrefix: '700' }],
  ['pune', { code: 'PUN', label: 'Pune', postalPrefix: '411' }],
  ['ahmedabad', { code: 'AMD', label: 'Ahmedabad', postalPrefix: '380' }],
  ['jaipur', { code: 'JAI', label: 'Jaipur', postalPrefix: '302' }],
  ['lucknow', { code: 'LKO', label: 'Lucknow', postalPrefix: '226' }],
  ['patna', { code: 'PAT', label: 'Patna', postalPrefix: '800' }],
  ['ranchi', { code: 'RNC', label: 'Ranchi', postalPrefix: '834' }],
  ['bhopal', { code: 'BPL', label: 'Bhopal', postalPrefix: '462' }],
  ['indore', { code: 'IDR', label: 'Indore', postalPrefix: '452' }],
  ['chandigarh', { code: 'CHD', label: 'Chandigarh', postalPrefix: '160' }],
  ['surat', { code: 'SRT', label: 'Surat', postalPrefix: '395' }],
  ['kochi', { code: 'COK', label: 'Kochi', postalPrefix: '682' }],
  ['cochin', { code: 'COK', label: 'Kochi', postalPrefix: '682' }],
  ['nagpur', { code: 'NAG', label: 'Nagpur', postalPrefix: '440' }],
  ['bhubaneswar', { code: 'BBS', label: 'Bhubaneswar', postalPrefix: '751' }],
  ['guwahati', { code: 'GAU', label: 'Guwahati', postalPrefix: '781' }],
  ['noida', { code: 'NOI', label: 'Noida', postalPrefix: '201' }],
  ['gurugram', { code: 'GGN', label: 'Gurugram', postalPrefix: '122' }],
  ['gurgaon', { code: 'GGN', label: 'Gurugram', postalPrefix: '122' }],
  ['kanpur', { code: 'KNP', label: 'Kanpur', postalPrefix: '208' }],
  ['varanasi', { code: 'VNS', label: 'Varanasi', postalPrefix: '221' }],
  ['agra', { code: 'AGR', label: 'Agra', postalPrefix: '282' }],
  ['visakhapatnam', { code: 'VIZ', label: 'Visakhapatnam', postalPrefix: '530' }],
  ['coimbatore', { code: 'CJB', label: 'Coimbatore', postalPrefix: '641' }],
  ['vadodara', { code: 'BDQ', label: 'Vadodara', postalPrefix: '390' }],
  ['ludhiana', { code: 'LDH', label: 'Ludhiana', postalPrefix: '141' }],
  ['amritsar', { code: 'ATQ', label: 'Amritsar', postalPrefix: '143' }],
  ['dehradun', { code: 'DDN', label: 'Dehradun', postalPrefix: '248' }],
  ['thiruvananthapuram', { code: 'TRV', label: 'Thiruvananthapuram', postalPrefix: '695' }],
  ['srinagar', { code: 'SXR', label: 'Srinagar', postalPrefix: '190' }],
  ['raipur', { code: 'RPR', label: 'Raipur', postalPrefix: '492' }],
  ['karnataka', { code: 'KA', label: 'Karnataka', postalPrefix: '560' }],
  ['maharashtra', { code: 'MH', label: 'Maharashtra', postalPrefix: '400' }],
  ['uttar pradesh', { code: 'UP', label: 'Uttar Pradesh', postalPrefix: '226' }],
  ['up', { code: 'UP', label: 'Uttar Pradesh', postalPrefix: '226' }],
  ['bihar', { code: 'BR', label: 'Bihar', postalPrefix: '800' }],
  ['west bengal', { code: 'WB', label: 'West Bengal', postalPrefix: '700' }],
  ['tamil nadu', { code: 'TN', label: 'Tamil Nadu', postalPrefix: '600' }],
  ['telangana', { code: 'TS', label: 'Telangana', postalPrefix: '500' }],
  ['andhra pradesh', { code: 'AP', label: 'Andhra Pradesh', postalPrefix: '520' }],
  ['gujarat', { code: 'GJ', label: 'Gujarat', postalPrefix: '380' }],
  ['rajasthan', { code: 'RJ', label: 'Rajasthan', postalPrefix: '302' }],
  ['kerala', { code: 'KL', label: 'Kerala', postalPrefix: '682' }],
  ['punjab', { code: 'PB', label: 'Punjab', postalPrefix: '141' }],
  ['haryana', { code: 'HR', label: 'Haryana', postalPrefix: '122' }],
  ['madhya pradesh', { code: 'MP', label: 'Madhya Pradesh', postalPrefix: '462' }],
  ['odisha', { code: 'OD', label: 'Odisha', postalPrefix: '751' }],
  ['jharkhand', { code: 'JH', label: 'Jharkhand', postalPrefix: '834' }],
  ['assam', { code: 'AS', label: 'Assam', postalPrefix: '781' }],
  ['uttarakhand', { code: 'UK', label: 'Uttarakhand', postalPrefix: '248' }],
  ['chhattisgarh', { code: 'CG', label: 'Chhattisgarh', postalPrefix: '492' }],
  ['goa', { code: 'GA', label: 'Goa', postalPrefix: '403' }],
]);

const PIN_ZONE_MAP = new Map<string, { code: string; label: string }>([
  ['1', { code: 'NR', label: 'North Zone' }],
  ['2', { code: 'UP', label: 'UP-UK Zone' }],
  ['3', { code: 'WR', label: 'West Zone' }],
  ['4', { code: 'MH', label: 'Maharashtra-MP Zone' }],
  ['5', { code: 'SR', label: 'South-Deccan Zone' }],
  ['6', { code: 'TN', label: 'TN-Kerala Zone' }],
  ['7', { code: 'ER', label: 'East Zone' }],
  ['8', { code: 'BR', label: 'Bihar-Jharkhand Zone' }],
]);

function deterministicDigits(input: string, length: number): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = hash >>> 0;
  return String(positive % Math.pow(10, length)).padStart(length, '0');
}

export interface StructuredDemographicInput {
  street?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  fullAddress?: string | null;
}

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Chandigarh',
  'Puducherry',
] as const;

export function generateRandomIfscCode(bank: Pick<IndianBank, 'ifscPrefix'>): string {
  const randomSix = Math.floor(100000 + Math.random() * 900000);
  return `${bank.ifscPrefix.toUpperCase()}0${randomSix}`;
}

export function formatBankAddressPreview(
  bank: Pick<IndianBank, 'name'>,
  addressInput?: string | StructuredDemographicInput | null,
): string {
  const structured: StructuredDemographicInput =
    typeof addressInput === 'string'
      ? { fullAddress: addressInput }
      : addressInput || {};

  const cleanCity = (structured.city || '').trim();
  const cleanDistrict = (structured.district || '').trim();
  const cleanState = (structured.state || '').trim();
  const cleanPin = (structured.pincode || '').trim();
  const cleanFull = (structured.fullAddress || '').trim();

  if (cleanCity || cleanDistrict || cleanState || cleanPin) {
    const locationParts = [
      cleanCity,
      cleanDistrict && cleanDistrict.toLowerCase() !== cleanCity.toLowerCase()
        ? `Dist. ${cleanDistrict}`
        : '',
      cleanState,
    ].filter(Boolean);
    const locLine = locationParts.join(', ');
    return `${bank.name}${locLine ? `, ${locLine}` : ''}${cleanPin ? `${locLine ? ' - ' : ', '}${cleanPin}` : ''}`;
  }
  if (cleanFull) {
    return `${bank.name}, ${cleanFull}`;
  }
  return `${bank.name}, Digital Banking Centre, India`;
}
