import { randomInt } from 'crypto';

// Official 4-letter RBI IFSC prefixes keyed by lowercase bank name: O(1) Hash-Map lookup
const BANK_IFSC_PREFIX_MAP = new Map<string, string>([
  ['state bank of india', 'SBIN'],
  ['sbi', 'SBIN'],
  ['hdfc bank', 'HDFC'],
  ['hdfc', 'HDFC'],
  ['icici bank', 'ICIC'],
  ['icici', 'ICIC'],
  ['axis bank', 'UTIB'],
  ['axis', 'UTIB'],
  ['kotak mahindra bank', 'KKBK'],
  ['kotak', 'KKBK'],
  ['punjab national bank', 'PUNB'],
  ['pnb', 'PUNB'],
  ['bank of baroda', 'BARB'],
  ['bob', 'BARB'],
  ['canara bank', 'CNRB'],
  ['union bank of india', 'UBIN'],
  ['bank of india', 'BKID'],
  ['indian bank', 'IDIB'],
  ['central bank of india', 'CBIN'],
  ['indian overseas bank', 'IOBA'],
  ['uco bank', 'UCBA'],
  ['bank of maharashtra', 'MAHB'],
  ['punjab & sind bank', 'PSIB'],
  ['indusind bank', 'INDB'],
  ['yes bank', 'YESB'],
  ['idfc first bank', 'IDFB'],
  ['federal bank', 'FDRL'],
  ['rbl bank', 'RATN'],
  ['bandhan bank', 'BDBL'],
  ['south indian bank', 'SIBL'],
  ['karnataka bank', 'KARB'],
  ['karur vysya bank', 'KVBL'],
  ['city union bank', 'CIUB'],
  ['csb bank', 'CSBK'],
  ['tamilnad mercantile bank', 'TMBL'],
  ['jammu & kashmir bank', 'JAKA'],
  ['dcb bank', 'DCBL'],
  ['au small finance bank', 'AUBL'],
  ['equitas small finance bank', 'ESFB'],
  ['ujjivan small finance bank', 'UJVN'],
  ['jana small finance bank', 'JSFB'],
  ['india post payments bank', 'IPOS'],
  ['airtel payments bank', 'AIRP'],
  ['paytm payments bank', 'PYTM'],
  ['jio payments bank', 'JIOP'],
  ['saraswat co-operative bank', 'SRCB'],
  ['hsbc india', 'HSBC'],
  ['dbs bank india', 'DBSS'],
]);

interface DemographicBranchMeta {
  code: string;
  label: string;
  postalPrefix: string;
}

// Demographic City / State / UT Hash-Map: O(1) lookup per address token
const DEMOGRAPHIC_REGION_MAP = new Map<string, DemographicBranchMeta>([
  // Major Metro & Tier-1/2 Cities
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
  ['vizag', { code: 'VIZ', label: 'Visakhapatnam', postalPrefix: '530' }],
  ['coimbatore', { code: 'CJB', label: 'Coimbatore', postalPrefix: '641' }],
  ['vadodara', { code: 'BDQ', label: 'Vadodara', postalPrefix: '390' }],
  ['ludhiana', { code: 'LDH', label: 'Ludhiana', postalPrefix: '141' }],
  ['amritsar', { code: 'ATQ', label: 'Amritsar', postalPrefix: '143' }],
  ['dehradun', { code: 'DDN', label: 'Dehradun', postalPrefix: '248' }],
  ['thiruvananthapuram', { code: 'TRV', label: 'Thiruvananthapuram', postalPrefix: '695' }],
  ['srinagar', { code: 'SXR', label: 'Srinagar', postalPrefix: '190' }],
  ['raipur', { code: 'RPR', label: 'Raipur', postalPrefix: '492' }],
  // States & UTs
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

// India Post 1st-digit PIN Zone -> Region fallback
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
  let hash = 2166136261; // FNV-1a 32-bit offset basis
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = hash >>> 0;
  const mod = Math.pow(10, length);
  return String(positive % mod).padStart(length, '0');
}

export function resolveBankIfscPrefix(bankName: string, explicitPrefix?: string): string {
  if (explicitPrefix && /^[A-Za-z]{4}$/.test(explicitPrefix.trim())) {
    return explicitPrefix.trim().toUpperCase();
  }
  const mapped = BANK_IFSC_PREFIX_MAP.get((bankName || '').trim().toLowerCase());
  if (mapped) return mapped;

  const alphaOnly = (bankName || '').replace(/[^A-Za-z]/g, '').toUpperCase();
  return alphaOnly.padEnd(4, 'X').slice(0, 4);
}

export interface StructuredDemographicInput {
  street?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  fullAddress?: string | null;
}

/**
 * Generates an RBI-standard 11-character IFSC Code (`BBBB0NNNNNN`) with a
 * cryptographically random 6-digit number, plus a formatted Bank Address
 * derived from the Bank Name and User's Address / Demographics.
 * Time: O(1) | Space: O(1)
 */
export function generateDemographicIfsc(
  bankName: string,
  addressInput?: string | StructuredDemographicInput | null,
  explicitPrefix?: string,
): { ifscCode: string; bankAddress: string } {
  const bankCode = resolveBankIfscPrefix(bankName, explicitPrefix);
  const randomSixDigits = randomInt(100000, 1000000).toString();
  const ifscCode = `${bankCode}0${randomSixDigits}`;

  const structured: StructuredDemographicInput =
    typeof addressInput === 'string'
      ? { fullAddress: addressInput }
      : addressInput || {};

  const cleanCity = (structured.city || '').trim();
  const cleanDistrict = (structured.district || '').trim();
  const cleanState = (structured.state || '').trim();
  const cleanPin = (structured.pincode || '').trim();
  const cleanFull = (structured.fullAddress || '').trim();

  let bankAddress: string;
  if (cleanCity || cleanDistrict || cleanState || cleanPin) {
    const locationParts = [
      cleanCity,
      cleanDistrict && cleanDistrict.toLowerCase() !== cleanCity.toLowerCase()
        ? `Dist. ${cleanDistrict}`
        : '',
      cleanState,
    ].filter(Boolean);
    const locLine = locationParts.join(', ');
    bankAddress = `${bankName.trim()}${locLine ? `, ${locLine}` : ''}${cleanPin ? `${locLine ? ' - ' : ', '}${cleanPin}` : ''}`;
  } else if (cleanFull) {
    bankAddress = `${bankName.trim()}, ${cleanFull}`;
  } else {
    bankAddress = `${bankName.trim()}, Digital Banking Centre, India`;
  }

  return {
    ifscCode,
    bankAddress,
  };
}
