'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  Building2,
  Landmark,
  CreditCard,
  Copy,
  Check,
  Sparkles,
  UserPlus,
  Link2,
  Lock,
  Mail,
  Smartphone,
  KeyRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BankLogo } from '@/components/features/bank-logo';
import {
  IndianBank,
  INDIAN_STATES,
  MAJOR_INDIAN_BANKS,
  OTHER_INDIAN_BANKS,
  generateRandomIfscCode,
  formatBankAddressPreview,
} from '@/lib/indian-banks';
import { walletApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

interface EkycStatusData {
  isVerified: boolean;
  needsReEkyc: boolean;
  currentYear: number;
  kycStatus: 'VERIFIED' | 'RE_EKYC_REQUIRED' | 'PENDING';
  ekycNumber?: string | null;
  ekycYear?: number | null;
  ekycVerifiedAt?: string | null;
  ekycExpiresAt?: string | null;
  aadhaarMasked?: string | null;
  panMasked?: string | null;
  ekycLinkedPhone?: string | null;
  userPhone?: string | null;
  userEmail?: string | null;
  userName?: string | null;
}

interface GeneratedAccountDetails {
  bankName: string;
  accountNumber: string;
  ekycNumber: string;
  cifsNumber: string;
  ifscCode: string;
  bankAddress?: string;
  ekycExpiresAt: string;
}

interface LinkBankModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ANNUAL_INCOME_OPTIONS = [
  'Below ₹2.5 Lakhs',
  '₹2.5 Lakhs - ₹5 Lakhs',
  '₹5 Lakhs - ₹10 Lakhs',
  '₹10 Lakhs - ₹25 Lakhs',
  'Above ₹25 Lakhs',
];

const OCCUPATION_OPTIONS = [
  'Salaried Employee',
  'Self-Employed / Business',
  'Student',
  'Freelancer / Consultant',
  'Government / PSU Employee',
  'Homemaker',
  'Retired',
  'Other',
];

export function LinkBankModal({ isOpen, onClose, onSuccess }: LinkBankModalProps) {
  const { user, setUser } = useAuthStore();

  // Navigation & Bank selection state
  const [step, setStep] = useState<'SELECT_BANK' | 'BANK_FLOW' | 'OPENED_RECEIPT'>('SELECT_BANK');
  const [accountMode, setAccountMode] = useState<'EXISTING' | 'NEW_ACCOUNT'>('EXISTING');
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBank, setSelectedBank] = useState<IndianBank | null>(null);

  // eKYC Status state
  const [ekycStatus, setEkycStatus] = useState<EkycStatusData | null>(null);
  const [loadingEkycStatus, setLoadingEkycStatus] = useState(false);
  const [showEkycForm, setShowEkycForm] = useState(false);

  // eKYC / Re-eKYC Document Form state
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [ekycMobile, setEkycMobile] = useState('');
  const [isSubmittingEkyc, setIsSubmittingEkyc] = useState(false);

  // Existing Bank Account Link Form state
  const [holderName, setHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [isLinkingBank, setIsLinkingBank] = useState(false);

  // New Bank Account Opening Form state
  const [newFullName, setNewFullName] = useState('');
  const [newDob, setNewDob] = useState('');
  const [newGuardianName, setNewGuardianName] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newState, setNewState] = useState('Karnataka');
  const [newPincode, setNewPincode] = useState('');
  const [newAnnualIncome, setNewAnnualIncome] = useState(ANNUAL_INCOME_OPTIONS[1]);
  const [newOccupation, setNewOccupation] = useState(OCCUPATION_OPTIONS[0]);
  const [newMobile, setNewMobile] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newNomineeName, setNewNomineeName] = useState('');
  const [newAadhaar, setNewAadhaar] = useState('');
  const [newPan, setNewPan] = useState('');
  const [isOpeningAccount, setIsOpeningAccount] = useState(false);

  // Receipt for newly opened bank account
  const [generatedReceipt, setGeneratedReceipt] = useState<GeneratedAccountDetails | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Mandatory eKYC OTP state (shared cleanly between Existing eKYC & Open New Account)
  const [ekycOtp, setEkycOtp] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSentInfo, setOtpSentInfo] = useState<{
    maskedEmail?: string;
    maskedPhone?: string;
    emailSent?: boolean;
    smsSent?: boolean;
    devCode?: string;
  } | null>(null);

  const resetEkycOtpState = () => {
    setEkycOtp('');
    setOtpSentInfo(null);
    setResendCooldown(0);
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const loadEkycStatus = async () => {
    try {
      setLoadingEkycStatus(true);
      const res = await walletApi.getEkycStatus();
      const data: EkycStatusData = res.data?.data || res.data;
      setEkycStatus(data);

      const cleanPhone = (data.userPhone || user?.phone || '')
        .replace(/^\+91/, '')
        .replace(/\D/g, '');
      setEkycMobile(cleanPhone);
      setNewMobile(cleanPhone);
      setNewEmail(data.userEmail || user?.email || '');
      setHolderName(data.userName || user?.name || '');
      setNewFullName(data.userName || user?.name || '');
      setShowEkycForm(!data.isVerified || data.needsReEkyc);
    } catch {
      setEkycStatus({
        isVerified: false,
        needsReEkyc: false,
        currentYear: new Date().getFullYear(),
        kycStatus: 'PENDING',
      });
      setShowEkycForm(true);
    } finally {
      setLoadingEkycStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setStep('SELECT_BANK');
      setSelectedBank(null);
      setBankSearch('');
      setAccountMode('EXISTING');
      setAccountNumber('');
      setGeneratedReceipt(null);
      resetEkycOtpState();
      loadEkycStatus();
    }
  }, [isOpen]);

  // O(N) memoized filter on remaining All-India banks
  const filteredOtherBanks = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return OTHER_INDIAN_BANKS;
    return OTHER_INDIAN_BANKS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.ifscPrefix.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q),
    );
  }, [bankSearch]);

  const bankAddressPreview = useMemo(() => {
    if (!selectedBank) return '';
    return formatBankAddressPreview(selectedBank, {
      street: newStreet,
      city: newCity,
      district: newDistrict,
      state: newState,
      pincode: newPincode,
    });
  }, [selectedBank, newStreet, newCity, newDistrict, newState, newPincode]);

  const handleSelectBank = (bank: IndianBank) => {
    setSelectedBank(bank);
    setIfscCode(generateRandomIfscCode(bank));
    resetEkycOtpState();
    setStep('BANK_FLOW');
  };

  const validateNewAccountFields = (): {
    cleanAadhaar: string;
    cleanPan: string;
    cleanMobile: string;
  } | null => {
    const cleanAadhaar = newAadhaar.replace(/\D/g, '');
    const cleanPan = newPan.trim().toUpperCase();
    const cleanMobile = newMobile.replace(/^\+91/, '').replace(/\D/g, '');

    if (!/^\d{12}$/.test(cleanAadhaar)) {
      toast.error('12-digit Aadhaar Number is required');
      return null;
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      toast.error('Valid PAN Card Number (e.g., ABCDE1234F) is required');
      return null;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      toast.error('Valid 10-digit bank-linked mobile number is required');
      return null;
    }
    if (!/^[1-8]\d{5}$/.test(newPincode.trim())) {
      toast.error('Please enter a valid 6-digit Indian PIN Code');
      return null;
    }
    if (
      !newFullName.trim() ||
      !newDob ||
      !newGuardianName.trim() ||
      !newStreet.trim() ||
      !newCity.trim() ||
      !newDistrict.trim() ||
      !newState.trim() ||
      !newEmail.trim()
    ) {
      toast.error('Please complete all required KYC & address fields');
      return null;
    }
    return { cleanAadhaar, cleanPan, cleanMobile };
  };

  const requestEkycOtp = async (mode: 'EXISTING' | 'NEW_ACCOUNT') => {
    let cleanAadhaar = '';
    let cleanPan = '';
    let cleanMobile = '';
    let email: string | undefined;

    if (mode === 'EXISTING') {
      cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
      cleanPan = panNumber.trim().toUpperCase();
      cleanMobile = ekycMobile.replace(/^\+91/, '').replace(/\D/g, '');

      if (!/^\d{12}$/.test(cleanAadhaar)) {
        toast.error('Please enter a valid 12-digit Aadhaar Number');
        return;
      }
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
        toast.error('Please enter a valid 10-character PAN Card (e.g. ABCDE1234F)');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
        toast.error('Please enter a valid 10-digit bank-linked mobile number');
        return;
      }
    } else {
      const valid = validateNewAccountFields();
      if (!valid) return;
      cleanAadhaar = valid.cleanAadhaar;
      cleanPan = valid.cleanPan;
      cleanMobile = valid.cleanMobile;
      email = newEmail.trim();
    }

    try {
      setIsSendingOtp(true);
      const res = await walletApi.sendEkycOtp({
        aadhaarNumber: cleanAadhaar,
        panNumber: cleanPan,
        mobileNumber: cleanMobile,
        email,
      });
      const data = res.data?.data || res.data;
      setOtpSentInfo({
        maskedEmail: data.maskedEmail,
        maskedPhone: data.maskedPhone,
        emailSent: data.emailSent,
        smsSent: data.smsSent,
        devCode: data.code,
      });
      setEkycOtp('');
      setResendCooldown(60);
      toast.success(
        `6-digit eKYC OTP sent to ${data.maskedEmail || 'Email'} & ${data.maskedPhone || 'Mobile'}`,
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send eKYC OTP');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyEkyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSentInfo) {
      await requestEkycOtp('EXISTING');
      return;
    }

    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    const cleanPan = panNumber.trim().toUpperCase();
    const cleanMobile = ekycMobile.replace(/^\+91/, '').replace(/\D/g, '');
    const cleanOtp = ekycOtp.replace(/\D/g, '');

    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error('Mandatory 6-digit eKYC OTP is required to complete verification');
      return;
    }

    try {
      setIsSubmittingEkyc(true);
      const res = await walletApi.verifyEkyc({
        aadhaarNumber: cleanAadhaar,
        panNumber: cleanPan,
        mobileNumber: cleanMobile,
        otp: cleanOtp,
      });
      const data = res.data?.data || res.data;

      if (user && !user.phone && data.ekycLinkedPhone) {
        setUser({ ...user, phone: data.ekycLinkedPhone, isVerified: true });
      } else if (user) {
        setUser({ ...user, isVerified: true });
      }

      toast.success(
        data.message || `eKYC verified! 15-Digit eKYC Number: ${data.ekycNumber}`,
      );
      setAadhaarNumber('');
      setPanNumber('');
      resetEkycOtpState();
      await loadEkycStatus();
      setShowEkycForm(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'eKYC verification failed');
    } finally {
      setIsSubmittingEkyc(false);
    }
  };

  const handleLinkExistingBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBank) return;

    if (!ekycStatus?.isVerified || ekycStatus.needsReEkyc) {
      toast.error('Mandatory eKYC is required before linking a bank account');
      setShowEkycForm(true);
      return;
    }

    if (!holderName.trim() || !accountNumber.trim() || ifscCode.trim().length !== 11) {
      toast.error('Please enter valid Account Holder Name, Account Number, and 11-char IFSC Code');
      return;
    }

    try {
      setIsLinkingBank(true);
      await walletApi.addBankAccount({
        bankName: selectedBank.name,
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        accountHolderName: holderName.trim(),
      });
      toast.success(`${selectedBank.name} linked successfully with eKYC!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to link bank account';
      toast.error(msg);
      if (String(msg).toLowerCase().includes('ekyc')) {
        setShowEkycForm(true);
      }
    } finally {
      setIsLinkingBank(false);
    }
  };

  const handleOpenNewAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBank) return;

    if (!otpSentInfo) {
      await requestEkycOtp('NEW_ACCOUNT');
      return;
    }

    const valid = validateNewAccountFields();
    if (!valid) return;
    const { cleanAadhaar, cleanPan, cleanMobile } = valid;

    const cleanOtp = ekycOtp.replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error('Mandatory 6-digit eKYC OTP is required before opening the account');
      return;
    }

    const composedAddress = `${newStreet.trim()}, ${newCity.trim()}, ${newDistrict.trim()}, ${newState.trim()} - ${newPincode.trim()}`;

    try {
      setIsOpeningAccount(true);
      const res = await walletApi.openNewBankAccount({
        bankName: selectedBank.name,
        ifscPrefix: selectedBank.ifscPrefix,
        aadhaarNumber: cleanAadhaar,
        panNumber: cleanPan,
        fullName: newFullName.trim(),
        dob: newDob,
        guardianName: newGuardianName.trim(),
        street: newStreet.trim(),
        city: newCity.trim(),
        district: newDistrict.trim(),
        state: newState.trim(),
        pincode: newPincode.trim(),
        fullAddress: composedAddress,
        annualIncome: newAnnualIncome,
        occupation: newOccupation,
        mobileNumber: cleanMobile,
        email: newEmail.trim(),
        nomineeName: newNomineeName.trim() || undefined,
        otp: cleanOtp,
      });

      const data = res.data?.data || res.data;
      const gen = data.generated;

      if (user) {
        setUser({
          ...user,
          name: newFullName.trim(),
          phone: cleanMobile,
          isVerified: true,
        });
      }

      setGeneratedReceipt({
        bankName: selectedBank.name,
        accountNumber: gen.accountNumber,
        ekycNumber: gen.ekycNumber,
        cifsNumber: gen.cifsNumber,
        ifscCode: gen.ifscCode,
        bankAddress: gen.bankAddress,
        ekycExpiresAt: gen.ekycExpiresAt,
      });

      resetEkycOtpState();
      toast.success(`New ${selectedBank.name} account opened & linked!`);
      setStep('OPENED_RECEIPT');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to open new bank account');
    } finally {
      setIsOpeningAccount(false);
    }
  };

  const renderEkycOtpSection = (mode: 'EXISTING' | 'NEW_ACCOUNT') => {
    if (!otpSentInfo) {
      return (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2.5 text-[11px] text-amber-200">
          <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Mandatory OTP Step:</strong> An OTP will be sent to your registered Email and
            Bank-Linked Mobile Number before completing eKYC.
          </span>
        </div>
      );
    }

    return (
      <div className="p-3.5 rounded-xl bg-[#12121a] border border-indigo-500/40 space-y-3 animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold text-white">Enter 6-Digit eKYC OTP</span>
          </div>
          <div className="flex items-center gap-2 text-[10px]">
            {otpSentInfo.maskedEmail && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-200 border border-indigo-500/25">
                <Mail className="w-3 h-3" />
                {otpSentInfo.maskedEmail}
              </span>
            )}
            {otpSentInfo.maskedPhone && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-200 border border-emerald-500/25">
                <Smartphone className="w-3 h-3" />
                {otpSentInfo.maskedPhone}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
          <div className="flex-1">
            <Input
              label="6-Digit Verification OTP *"
              placeholder="● ● ● ● ● ●"
              maxLength={6}
              value={ekycOtp}
              onChange={(e) => setEkycOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="text-center font-mono text-base tracking-[0.45em]"
              required
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={resendCooldown > 0 || isSendingOtp}
            loading={isSendingOtp}
            onClick={() => requestEkycOtp(mode)}
            className="sm:mb-0.5 shrink-0"
          >
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
          </Button>
        </div>

        {otpSentInfo.devCode && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/25 text-[11px] text-sky-200">
            <span>
              Dev Mode OTP: <strong className="font-mono tracking-wider">{otpSentInfo.devCode}</strong>
            </span>
            <button
              type="button"
              onClick={() => setEkycOtp(otpSentInfo.devCode || '')}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-100"
            >
              Auto-fill
            </button>
          </div>
        )}
      </div>
    );
  };

  const copyValue = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedField(label);
    toast.success(`${label} copied`);
    setTimeout(() => setCopiedField(null), 1800);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      className="max-w-2xl"
      title={
        step === 'SELECT_BANK'
          ? 'All-India Bank Directory & eKYC'
          : step === 'OPENED_RECEIPT'
            ? 'New Bank Account Opened'
            : `${selectedBank?.name || 'Link Bank'}`
      }
      description={
        step === 'SELECT_BANK'
          ? 'Select your Indian bank to link an existing account or open a new eKYC-verified account'
          : step === 'OPENED_RECEIPT'
            ? 'Your bank account, 15-digit eKYC & CIFS credentials have been generated'
            : 'Mandatory Aadhaar & PAN eKYC required to link or open your bank account'
      }
    >
      {/* STEP 1: Select Bank (6 Major Static + Remaining Scrollable) */}
      {step === 'SELECT_BANK' && (
        <div className="space-y-5">
          {/* Mandatory eKYC / Annual Re-eKYC Status Card */}
          <div
            className={`p-4 rounded-2xl border ${
              ekycStatus?.isVerified && !ekycStatus.needsReEkyc
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : ekycStatus?.needsReEkyc
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-indigo-500/10 border-indigo-500/30'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    ekycStatus?.isVerified && !ekycStatus.needsReEkyc
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : ekycStatus?.needsReEkyc
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-indigo-500/20 text-indigo-400'
                  }`}
                >
                  {loadingEkycStatus ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : ekycStatus?.isVerified && !ekycStatus.needsReEkyc ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <ShieldAlert className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-white flex items-center gap-2">
                    {ekycStatus?.isVerified && !ekycStatus.needsReEkyc
                      ? 'eKYC Verified (Active)'
                      : ekycStatus?.needsReEkyc
                        ? 'Annual Re-eKYC Required'
                        : 'eKYC Verification Mandatory'}
                    {ekycStatus?.ekycNumber && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-black/30 text-emerald-300 border border-emerald-500/20">
                        eKYC: {ekycStatus.ekycNumber}
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-300/80 mt-0.5">
                    {ekycStatus?.isVerified && !ekycStatus.needsReEkyc
                      ? `Valid for ${ekycStatus.ekycYear} (Expires ${
                          ekycStatus.ekycExpiresAt
                            ? new Date(ekycStatus.ekycExpiresAt).toLocaleDateString('en-IN')
                            : 'in 1 year'
                        }) · PAN ${ekycStatus.panMasked || ''}`
                      : '12-digit Aadhaar, PAN Card & Bank-Linked Mobile required before linking any bank.'}
                  </p>
                </div>
              </div>

              {ekycStatus?.isVerified && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBank(MAJOR_INDIAN_BANKS[0]);
                    setIfscCode(`${MAJOR_INDIAN_BANKS[0].ifscPrefix}0001001`);
                    setAccountMode('EXISTING');
                    setShowEkycForm(true);
                    setStep('BANK_FLOW');
                  }}
                  className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-[#12121a] border border-[#2d2d44] text-indigo-300 hover:border-indigo-500/50 transition-colors shrink-0 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Annual Re-eKYC
                </button>
              )}
            </div>
          </div>

          {/* Static Upper Grid: 6 Major Banks of India */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                6 Major Banks of India
              </span>
              <span className="text-[11px] text-slate-500">Tap to proceed</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {MAJOR_INDIAN_BANKS.map((bank) => (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => handleSelectBank(bank)}
                  className="p-3 rounded-xl bg-[#161622] hover:bg-[#1e1e30] border border-[#252538] hover:border-indigo-500/60 transition-all text-left flex items-center gap-3 group active:scale-[0.98]"
                >
                  <BankLogo bank={bank} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate group-hover:text-indigo-300 transition-colors">
                      {bank.shortName}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">{bank.name}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Remaining All-India Banks (Scrollable Directory) */}
          <div className="space-y-2.5 pt-2 border-t border-[#1e1e2e]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-indigo-400" />
                All Other Indian Banks ({filteredOtherBanks.length})
              </span>
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search bank or IFSC..."
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#161622] border border-[#2d2d44] rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="max-h-52 overflow-y-auto pr-1 space-y-1.5">
              {filteredOtherBanks.length > 0 ? (
                filteredOtherBanks.map((bank) => (
                  <button
                    key={bank.id}
                    type="button"
                    onClick={() => handleSelectBank(bank)}
                    className="w-full p-2.5 rounded-xl bg-[#141420] hover:bg-[#1c1c2c] border border-[#222233] hover:border-indigo-500/50 transition-all flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BankLogo bank={bank} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate group-hover:text-indigo-300">
                          {bank.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {bank.category} · IFSC: {bank.ifscPrefix}0xxxxxx
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-indigo-400 shrink-0 px-2 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20">
                      Select →
                    </span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-6">
                  No Indian banks match &ldquo;{bankSearch}&rdquo;.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Selected Bank Flow (Link Existing w/ Mandatory eKYC OR Open New Bank Account) */}
      {step === 'BANK_FLOW' && selectedBank && (
        <div className="space-y-5">
          {/* Selected Bank Header Banner */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#161622] border border-[#252538]">
            <div className="flex items-center gap-3">
              <BankLogo bank={selectedBank} size="md" />
              <div>
                <h4 className="text-sm font-bold text-white">{selectedBank.name}</h4>
                <p className="text-[11px] text-slate-400">
                  {selectedBank.category} · RBI Regulated Partner
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('SELECT_BANK')}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Change Bank
            </button>
          </div>

          {/* Mode Tabs: Existing Customer (Link) vs New Customer (Open Account) */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0a0a0f] border border-[#1e1e2e]">
            <button
              type="button"
              onClick={() => {
                setAccountMode('EXISTING');
                resetEkycOtpState();
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                accountMode === 'EXISTING'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Link Existing Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountMode('NEW_ACCOUNT');
                resetEkycOtpState();
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                accountMode === 'NEW_ACCOUNT'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Open New Bank Account
            </button>
          </div>

          {/* MODE A: EXISTING USER -> MANDATORY eKYC / RE-eKYC + LINK ACCOUNT */}
          {accountMode === 'EXISTING' && (
            <div className="space-y-4">
              {/* Active eKYC Banner / Re-eKYC Toggle */}
              {ekycStatus?.isVerified && !ekycStatus.needsReEkyc && !showEkycForm ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="text-xs">
                      <p className="font-bold text-emerald-300">
                        eKYC Verified · #{ekycStatus.ekycNumber}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        Aadhaar {ekycStatus.aadhaarMasked} · PAN {ekycStatus.panMasked} · Valid for{' '}
                        {ekycStatus.ekycYear}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEkycForm(true)}
                    className="text-[11px] font-semibold text-indigo-300 hover:text-white px-2.5 py-1 rounded-lg bg-[#12121a] border border-[#2d2d44] flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Re-eKYC
                  </button>
                </div>
              ) : null}

              {/* eKYC / Re-eKYC Verification Gate */}
              {showEkycForm || !ekycStatus?.isVerified || ekycStatus.needsReEkyc ? (
                <form
                  onSubmit={handleVerifyEkyc}
                  className="p-4 rounded-2xl bg-[#161622] border border-indigo-500/30 space-y-4"
                >
                  <div className="flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-white">
                        {ekycStatus?.ekycNumber
                          ? 'Annual Re-eKYC Verification (Consecutive Year Renewal)'
                          : 'Mandatory eKYC Verification Required'}
                      </h5>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Without active eKYC, bank accounts cannot be linked to your PayFlow wallet.
                        Completing verification generates your 15-digit eKYC Number.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="12-Digit Aadhaar Number"
                      placeholder="e.g. 234567890123"
                      maxLength={12}
                      value={aadhaarNumber}
                      onChange={(e) => {
                        setAadhaarNumber(e.target.value.replace(/\D/g, '').slice(0, 12));
                        if (otpSentInfo) resetEkycOtpState();
                      }}
                      required
                    />
                    <Input
                      label="PAN Card Number"
                      placeholder="e.g. ABCDE1234F"
                      maxLength={10}
                      value={panNumber}
                      onChange={(e) => {
                        setPanNumber(e.target.value.toUpperCase().slice(0, 10));
                        if (otpSentInfo) resetEkycOtpState();
                      }}
                      required
                    />
                  </div>

                  <Input
                    label="Bank-Linked Mobile Number"
                    placeholder="10-digit registered mobile number"
                    maxLength={10}
                    value={ekycMobile}
                    onChange={(e) => {
                      setEkycMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                      if (otpSentInfo) resetEkycOtpState();
                    }}
                    hint={
                      ekycStatus?.userPhone
                        ? `Must match your registered number (+91 ${ekycStatus.userPhone.replace(/^\+91/, '')})`
                        : 'This mobile number will be verified & linked to your PayFlow profile'
                    }
                    required
                  />

                  {renderEkycOtpSection('EXISTING')}

                  <div className="flex gap-2">
                    {ekycStatus?.isVerified && !ekycStatus.needsReEkyc && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          resetEkycOtpState();
                          setShowEkycForm(false);
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      fullWidth
                      loading={otpSentInfo ? isSubmittingEkyc : isSendingOtp}
                      disabled={Boolean(otpSentInfo) && !/^\d{6}$/.test(ekycOtp)}
                      leftIcon={
                        otpSentInfo ? <ShieldCheck className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />
                      }
                    >
                      {!otpSentInfo
                        ? 'Send Mandatory eKYC OTP'
                        : ekycStatus?.ekycNumber
                          ? 'Verify OTP & Complete Annual Re-eKYC'
                          : 'Verify OTP & Generate 15-Digit eKYC ID'}
                    </Button>
                  </div>
                </form>
              ) : (
                /* Link Existing Bank Account Form (Unlocked after eKYC) */
                <form onSubmit={handleLinkExistingBank} className="space-y-4">
                  <Input
                    label="Account Holder Name"
                    placeholder="Full name as per bank records"
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Bank Account Number"
                      type="password"
                      placeholder="Enter account number"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                      required
                    />
                    <Input
                      label="IFSC Code (11 Characters)"
                      placeholder={`e.g. ${selectedBank.ifscPrefix}0001234`}
                      maxLength={11}
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase().slice(0, 11))}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    fullWidth
                    variant="primary"
                    loading={isLinkingBank}
                    leftIcon={<Building2 className="w-4 h-4" />}
                  >
                    Verify &amp; Link {selectedBank.shortName} Account
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* MODE B: NEW USER -> OPEN NEW BANK ACCOUNT WITH FULL KYC + GENERATE IDs */}
          {accountMode === 'NEW_ACCOUNT' && (
            <form onSubmit={handleOpenNewAccount} className="space-y-4">
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-200 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Open an instant digital savings account in <strong>{selectedBank.name}</strong>.
                  Generates your 11-digit Account No, 15-digit eKYC No &amp; CIFS No automatically.
                </span>
              </div>

              {/* Mandatory eKYC Documents */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="12-Digit Aadhaar Number *"
                  placeholder="234567890123"
                  maxLength={12}
                  value={newAadhaar}
                  onChange={(e) => {
                    setNewAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12));
                    if (otpSentInfo) resetEkycOtpState();
                  }}
                  required
                />
                <Input
                  label="PAN Card Number *"
                  placeholder="ABCDE1234F"
                  maxLength={10}
                  value={newPan}
                  onChange={(e) => {
                    setNewPan(e.target.value.toUpperCase().slice(0, 10));
                    if (otpSentInfo) resetEkycOtpState();
                  }}
                  required
                />
              </div>

              {/* Personal & Parent/Guardian Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Full Name (As per Aadhaar/PAN) *"
                  placeholder="Rahul Sharma"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  required
                />
                <Input
                  label="Date of Birth (DOB) *"
                  type="date"
                  value={newDob}
                  onChange={(e) => setNewDob(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Parent's / Guardian's Name *"
                  placeholder="Father / Mother / Guardian Name"
                  value={newGuardianName}
                  onChange={(e) => setNewGuardianName(e.target.value)}
                  required
                />
                <Input
                  label="Nominee Name (Optional)"
                  placeholder="Nominee full name"
                  value={newNomineeName}
                  onChange={(e) => setNewNomineeName(e.target.value)}
                />
              </div>

              {/* Structured Residential Address + Live IFSC Preview */}
              <div className="p-3.5 rounded-xl bg-[#161622] border border-[#252538] space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block">
                  Residential Address
                </span>

                <Input
                  label="Street / House No. / Locality *"
                  placeholder="e.g. 42 MG Road, Indiranagar"
                  value={newStreet}
                  onChange={(e) => setNewStreet(e.target.value)}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="City / Town *"
                    placeholder="e.g. Bengaluru"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    required
                  />
                  <Input
                    label="District *"
                    placeholder="e.g. Bengaluru Urban"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">
                      State / Union Territory *
                    </label>
                    <select
                      value={newState}
                      onChange={(e) => setNewState(e.target.value)}
                      className="w-full bg-[#1a1a27] border border-[#2d2d44] rounded-xl text-xs text-slate-100 p-2.5 focus:outline-none focus:border-indigo-500"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Input
                    label="PIN Code (6 Digits) *"
                    placeholder="e.g. 560001"
                    maxLength={6}
                    value={newPincode}
                    onChange={(e) => setNewPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />
                </div>

                {bankAddressPreview && (
                  <div className="p-2.5 rounded-xl bg-[#12121a] border border-indigo-500/30 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Bank IFSC Prefix</span>
                      <span className="font-mono font-bold text-indigo-300">
                        {selectedBank.ifscPrefix}0XXXXXX (6 random digits)
                      </span>
                    </div>
                    <p className="text-slate-300">
                      <span className="text-slate-400">Bank Address: </span>
                      <strong className="text-slate-200">{bankAddressPreview}</strong>
                    </p>
                  </div>
                )}
              </div>

              {/* Occupation & Annual Income */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1.5">
                    Occupation *
                  </label>
                  <select
                    value={newOccupation}
                    onChange={(e) => setNewOccupation(e.target.value)}
                    className="w-full bg-[#1a1a27] border border-[#2d2d44] rounded-xl text-xs text-slate-100 p-2.5 focus:outline-none focus:border-indigo-500"
                  >
                    {OCCUPATION_OPTIONS.map((occ) => (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1.5">
                    Annual Income *
                  </label>
                  <select
                    value={newAnnualIncome}
                    onChange={(e) => setNewAnnualIncome(e.target.value)}
                    className="w-full bg-[#1a1a27] border border-[#2d2d44] rounded-xl text-xs text-slate-100 p-2.5 focus:outline-none focus:border-indigo-500"
                  >
                    {ANNUAL_INCOME_OPTIONS.map((inc) => (
                      <option key={inc} value={inc}>
                        {inc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Linked Mobile & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Mobile Number (Bank-Linked) *"
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  value={newMobile}
                  onChange={(e) => {
                    setNewMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                    if (otpSentInfo) resetEkycOtpState();
                  }}
                  required
                />
                <Input
                  label="Email Address (Linked) *"
                  type="email"
                  placeholder="name@example.com"
                  value={newEmail}
                  onChange={(e) => {
                    setNewEmail(e.target.value);
                    if (otpSentInfo) resetEkycOtpState();
                  }}
                  required
                />
              </div>

              {renderEkycOtpSection('NEW_ACCOUNT')}

              <Button
                type="submit"
                fullWidth
                variant="primary"
                loading={otpSentInfo ? isOpeningAccount : isSendingOtp}
                disabled={Boolean(otpSentInfo) && !/^\d{6}$/.test(ekycOtp)}
                leftIcon={otpSentInfo ? <Sparkles className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
              >
                {!otpSentInfo
                  ? 'Send Mandatory eKYC OTP'
                  : `Verify OTP & Open ${selectedBank.shortName} Account`}
              </Button>
            </form>
          )}
        </div>
      )}

      {/* STEP 3: Generated Account Welcome Receipt */}
      {step === 'OPENED_RECEIPT' && generatedReceipt && (
        <div className="space-y-5 animate-fade-in">
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white">
              {generatedReceipt.bankName} Account Activated!
            </h4>
            <p className="text-xs text-emerald-200/80">
              Your new bank account has been opened, eKYC-verified, and linked to your PayFlow wallet.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: '11-Digit Account Number', value: generatedReceipt.accountNumber },
              { label: '15-Digit eKYC Number', value: generatedReceipt.ekycNumber },
              { label: 'CIFS Number', value: generatedReceipt.cifsNumber },
              { label: 'IFSC Code', value: generatedReceipt.ifscCode },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3.5 rounded-xl bg-[#161622] border border-[#252538] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {item.label}
                  </p>
                  <p className="text-sm font-mono font-bold text-white mt-0.5 truncate">
                    {item.value}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(item.label, item.value)}
                  className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 shrink-0"
                  title={`Copy ${item.label}`}
                >
                  {copiedField === item.label ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            ))}
          </div>

          {generatedReceipt.bankAddress && (
            <div className="p-3.5 rounded-xl bg-[#161622] border border-[#252538] space-y-1 text-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Bank Address
              </span>
              <p className="font-medium text-indigo-200 leading-relaxed">
                {generatedReceipt.bankAddress}
              </p>
            </div>
          )}

          <p className="text-[11px] text-slate-400 text-center">
            eKYC Valid Until:{' '}
            <span className="text-slate-200 font-semibold">
              {new Date(generatedReceipt.ekycExpiresAt).toLocaleDateString('en-IN')}
            </span>{' '}
            (Annual Re-eKYC required for the next consecutive year)
          </p>

          <Button type="button" fullWidth variant="primary" onClick={onClose}>
            Done &amp; View Wallet
          </Button>
        </div>
      )}
    </Modal>
  );
}

export default LinkBankModal;
