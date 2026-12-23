"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Send,
  Phone,
  Search,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Wallet,
  Users,
  Check,
  X,
  AlertCircle,
  Sparkles,
  QrCode,
  AtSign,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PinInput } from "@/components/ui/pin-input";
import { Modal } from "@/components/ui/modal";
import {
  formatCurrency,
  formatPhone,
  getInitials,
  buildPayflowUpiId,
  parseUpiPayload,
} from "@/lib/utils";
import { decodeQrCodeFromFile } from "@/lib/qr-decoder";
import { useAuthStore } from "@/store/auth.store";
import { paymentsApi } from "@/lib/api";

interface Recipient {
  id: string;
  name: string;
  phone: string;
  email?: string;
  upiId?: string;
  isVerified?: boolean;
  hasWallet?: boolean;
}

export default function SendMoneyPage() {
  const { wallet, updateBalance, user: currentUser } = useAuthStore();

  // Dynamic recipients list from database
  const [dbRecipients, setDbRecipients] = useState<Recipient[]>([]);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Selected recipient & form state
  const [paymentMode, setPaymentMode] = useState<"upi" | "phone">("upi");
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [upiInput, setUpiInput] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("P2P Transfers");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);

  const ownUpi = useMemo(
    () => buildPayflowUpiId(currentUser, wallet?.id),
    [currentUser, wallet],
  );

  const paymentCategories = [
    "P2P Transfers",
    "Food & Dining",
    "Shopping",
    "Bills & Utilities",
    "Travel & Fuel",
    "Rent & Housing",
    "Entertainment",
    "Health & Medical",
  ] as const;

  // Confirmation & PIN modal
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Success state
  const [transactionResult, setTransactionResult] = useState<{
    id: string;
    referenceId?: string;
    amount: number;
    recipientName: string;
    recipientUpiId?: string;
    paymentMethod?: "UPI" | "MOBILE";
    date: string;
  } | null>(null);

  // Fetch registered users dynamically from database
  const fetchRecipients = useCallback(async (query?: string) => {
    try {
      setIsLoadingRecipients(true);
      const res = await paymentsApi.getRecipients(query);
      const data = res.data?.data || res.data;
      if (Array.isArray(data)) {
        setDbRecipients(data);
      } else {
        setDbRecipients([]);
      }
    } catch {
      // If endpoint is unreachable or empty, keep empty array
      setDbRecipients([]);
    } finally {
      setIsLoadingRecipients(false);
    }
  }, []);

  useEffect(() => {
    fetchRecipients();
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [fetchRecipients]);

  // Debounced server search (250ms): avoids O(K) network calls per keystroke while
  // client-side memoized filter gives instantaneous O(N) UI feedback.
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      fetchRecipients(val);
    }, 250);
  };

  const filteredRecipients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dbRecipients;
    return dbRecipients.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q)) ||
        (u.upiId && u.upiId.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)),
    );
  }, [dbRecipients, searchQuery]);

  // Handle selecting a dynamic recipient from the database list
  const handleSelectRecipient = (user: Recipient) => {
    setRecipient(user);
    if (user.upiId) setUpiInput(user.upiId);
    if (user.phone) setPhone(user.phone.replace(/^\+91/, ""));
    if (paymentMode === "upi" && !user.upiId && user.phone) {
      setPaymentMode("phone");
    } else if (paymentMode === "phone" && !user.phone && user.upiId) {
      setPaymentMode("upi");
    }
  };

  // Unified lookup for PayFlow UPI ID, QR `upi://pay?...` payload, or 10-digit Mobile Number
  const verifyRecipientIdentifier = async (
    rawValue: string,
    mode: "upi" | "phone",
  ) => {
    const parsed = parseUpiPayload(rawValue);
    let lookupTarget = parsed.upiId || rawValue.trim();

    if (parsed.isUpiUri) {
      if (!parsed.upiId) {
        toast.error("Invalid UPI QR link (missing PayFlow UPI ID)");
        return;
      }
      setUpiInput(parsed.upiId);
      if (parsed.amount && !amount) setAmount(parsed.amount);
      if (parsed.note && !description) setDescription(parsed.note);
      lookupTarget = parsed.upiId;
    }

    if (mode === "phone" && !parsed.isUpiUri) {
      const cleanPhone = lookupTarget.replace(/\D/g, "");
      if (cleanPhone.length !== 10) {
        toast.error("Please enter a valid 10-digit mobile number");
        return;
      }
      if (
        currentUser?.phone &&
        currentUser.phone.replace(/\D/g, "").endsWith(cleanPhone)
      ) {
        toast.error("You cannot send money to yourself");
        return;
      }
      lookupTarget = cleanPhone;
    } else {
      if (!lookupTarget || !lookupTarget.includes("@")) {
        toast.error("Enter a valid PayFlow UPI ID (e.g. 9876543210.xxxxxx@payflow)");
        return;
      }
      if (ownUpi.upiId && lookupTarget.toLowerCase() === ownUpi.upiId.toLowerCase()) {
        toast.error("You cannot send money to your own UPI ID");
        return;
      }
    }

    try {
      setIsLookingUp(true);
      const res = await paymentsApi.lookupUser(lookupTarget);
      const data = res.data?.data || res.data;
      if (data && data.name) {
        if (data.id === currentUser?.id) {
          setRecipient(null);
          toast.error("You cannot send money to yourself");
          return;
        }
        setRecipient({
          id: data.id,
          name: data.name,
          phone: data.phone || "",
          email: data.email,
          upiId: data.upiId,
          isVerified: data.isVerified ?? true,
          hasWallet: data.hasWallet ?? true,
        });
        if (data.upiId) setUpiInput(data.upiId);
        if (data.phone) setPhone(data.phone.replace(/^\+91/, ""));
        toast.success(`Verified ${data.name}${data.upiId ? ` (${data.upiId})` : ""}`);
      } else {
        setRecipient(null);
        toast.error("No wallet user found for this UPI ID or mobile number");
      }
    } catch (err: unknown) {
      setRecipient(null);
      const error = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errMsg =
        error.response?.data?.message ||
        "Recipient not found in database with this UPI ID or mobile number";
      toast.error(errMsg);
    } finally {
      setIsLookingUp(false);
    }
  };

  // Decode an uploaded QR code image (PNG/JPEG/WebP/SVG) across all browsers using jsQR fallback
  const handleQrImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      setIsLookingUp(true);
      const rawQr = await decodeQrCodeFromFile(file);
      if (!rawQr) {
        toast.error("No valid QR code found in the selected image");
        return;
      }
      setPaymentMode("upi");
      await verifyRecipientIdentifier(rawQr, "upi");
    } catch {
      toast.error("Unable to read QR code image. Try another image or enter the UPI ID directly.");
    } finally {
      setIsLookingUp(false);
    }
  };

  // Auto-populate if opened via ?to=<upiId|phone>&am=<amount>&tn=<note>
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const to = params.get("to");
    const am = params.get("am");
    const tn = params.get("tn");
    if (am && !isNaN(Number(am))) setAmount(am);
    if (tn) setDescription(tn);
    if (to) {
      const mode = to.includes("@") || to.toLowerCase().startsWith("upi://") ? "upi" : "phone";
      setPaymentMode(mode);
      if (mode === "upi") setUpiInput(to);
      else setPhone(to.replace(/\D/g, "").slice(0, 10));
      verifyRecipientIdentifier(to, mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInitiateSend = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(amount);
    if (!recipient) {
      toast.error("Please select or verify a recipient first");
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if ((wallet?.balance || 0) < amountNum) {
      toast.error("Insufficient wallet balance to complete this payment");
      return;
    }

    setPin("");
    setIsConfirmModalOpen(true);
  };

  const handleConfirmPayment = async () => {
    if (pin.length < 4) {
      toast.error("Please enter your 4 to 6-digit transaction PIN");
      return;
    }

    const amountNum = parseFloat(amount);

    try {
      setIsSubmitting(true);
      const activeIdentifier =
        paymentMode === "upi"
          ? recipient?.upiId || upiInput.trim()
          : recipient?.phone || phone.trim();

      const res = await paymentsApi.sendMoney({
        recipientIdentifier: activeIdentifier,
        recipientPhone: recipient?.phone || (paymentMode === "phone" ? phone.trim() : undefined),
        recipientUpiId: paymentMode === "upi" ? activeIdentifier : recipient?.upiId,
        amount: amountNum,
        note: description || undefined,
        description: description || undefined,
        category,
        pin,
      });

      const data = res.data?.data || res.data;
      const txId = data?.transactionId || data?.id || `TXN_${Date.now()}`;
      const refId = data?.referenceId;

      updateBalance((wallet?.balance || 0) - amountNum);

      setTransactionResult({
        id: txId,
        referenceId: refId,
        amount: amountNum,
        recipientName: data?.recipient?.name || recipient?.name || "Recipient",
        recipientUpiId: data?.recipient?.upiId || recipient?.upiId,
        paymentMethod: data?.paymentMethod || (paymentMode === "upi" ? "UPI" : "MOBILE"),
        date: new Date().toISOString(),
      });

      setIsConfirmModalOpen(false);
      toast.success("Payment sent successfully!");
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        "Payment failed. Please try again.";
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setTransactionResult(null);
    setUpiInput("");
    setPhone("");
    setAmount("");
    setDescription("");
    setCategory("P2P Transfers");
    setRecipient(null);
    setPin("");
    fetchRecipients();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Send className="w-7 h-7 text-indigo-400" />
          Send Money
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Instant zero-fee transfer via PayFlow UPI ID (QR linked) or Mobile Number
        </p>
      </div>

      {/* Success State Screen */}
      {transactionResult ? (
        <Card className="bg-[#12121a] border-emerald-500/30 p-8 text-center space-y-6 animate-slide-up">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">
              Payment Completed
            </span>
            <h2 className="text-4xl font-black text-white mt-2">
              {formatCurrency(transactionResult.amount)}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Transferred to{" "}
              <span className="text-white font-medium">
                {transactionResult.recipientName}
              </span>
            </p>
          </div>

          <div className="bg-[#1a1a27] p-4 rounded-xl border border-[#2d2d44] text-xs text-slate-300 space-y-2 text-left">
            <div className="flex justify-between">
              <span className="text-slate-500">Transaction ID:</span>
              <span className="font-mono text-slate-200">
                {transactionResult.id}
              </span>
            </div>
            {transactionResult.referenceId && (
              <div className="flex justify-between">
                <span className="text-slate-500">Reference:</span>
                <span className="font-mono text-slate-200">
                  {transactionResult.referenceId}
                </span>
              </div>
            )}
            {transactionResult.recipientUpiId && (
              <div className="flex justify-between">
                <span className="text-slate-500">Recipient UPI ID:</span>
                <span className="font-mono text-indigo-300">
                  {transactionResult.recipientUpiId}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Mode:</span>
              <span className="text-slate-200 font-medium">
                {transactionResult.paymentMethod === "UPI"
                  ? "PayFlow UPI ID"
                  : "Mobile Number"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Timestamp:</span>
              <span>{new Date(transactionResult.date).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status:</span>
              <span className="text-emerald-400 font-semibold">
                Instant Settled Payment
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button variant="primary" fullWidth onClick={handleReset}>
              Send Another Payment
            </Button>
            <Link href="/dashboard" className="w-full">
              <Button variant="secondary" fullWidth>
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        /* Form & Dynamic Users State */
        <div className="space-y-6">
          {/* Dynamic Users from Database */}
          <Card className="bg-[#12121a] border-[#1e1e2e] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-semibold text-white">
                  Registered Users in Contacts
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-medium">
                  Dynamic
                </span>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by name, phone, or UPI ID..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#1a1a27] border border-[#2d2d44] rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {isLoadingRecipients ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                Loading users from database...
              </div>
            ) : filteredRecipients.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs flex flex-col items-center gap-1">
                <AlertCircle className="w-5 h-5 text-slate-500" />
                <span>
                  No registered recipients match your search in the database.
                </span>
                <span className="text-slate-500">
                  You can also enter a 10-digit mobile number below to verify
                  directly.
                </span>
              </div>
            ) : (
              <div className="py-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {filteredRecipients.map((u) => {
                  const isSelected =
                    recipient?.id === u.id || recipient?.phone === u.phone;
                  return (
                    <div
                      key={u.id}
                      onClick={() => handleSelectRecipient(u)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                        isSelected
                          ? "bg-indigo-600/20 border-indigo-500/80 shadow-md shadow-indigo-500/20"
                          : "bg-[#1a1a27] border-[#2d2d44] hover:border-slate-500 hover:bg-[#202030]"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow">
                        {getInitials(u.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-white truncate">
                            {u.name}
                          </p>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono truncate">
                          {u.phone ? formatPhone(u.phone) : u.email}
                        </p>
                        {u.upiId && (
                          <p className="text-[10px] text-indigo-300/90 font-mono truncate">
                            {u.upiId}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Transfer Form Card */}
          <Card className="bg-[#12121a] border-[#1e1e2e] p-6 sm:p-8 space-y-6">
            <form onSubmit={handleInitiateSend} className="space-y-5">
              {/* Wallet Balance & Linked UPI ID status bar */}
              <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-indigo-300">
                    <Wallet className="w-4 h-4" />
                    <span>Available Balance</span>
                  </div>
                  {ownUpi.upiId && (
                    <p className="text-[11px] text-slate-400 font-mono">
                      Your UPI: <span className="text-indigo-200">{ownUpi.upiId}</span>
                    </p>
                  )}
                </div>
                <span className="font-bold text-white text-sm">
                  {formatCurrency(wallet?.balance ?? 0)}
                </span>
              </div>

              {/* Step A: Recipient via UPI ID / QR Code OR Mobile Number */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0a0a0f] border border-[#1e1e2e]">
                  <button
                    type="button"
                    onClick={() => setPaymentMode("upi")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      paymentMode === "upi"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Pay via UPI ID / QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode("phone")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      paymentMode === "phone"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Pay via Mobile Number
                  </button>
                </div>

                {paymentMode === "upi" ? (
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
                      <div className="flex-1">
                        <Input
                          label="Recipient PayFlow UPI ID or QR Link"
                          type="text"
                          placeholder="e.g. 9876543210.a1b2c3@payflow"
                          value={upiInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setUpiInput(val);
                            if (recipient) setRecipient(null);
                            if (/^upi:\/\//i.test(val.trim())) {
                              verifyRecipientIdentifier(val, "upi");
                            }
                          }}
                          leftIcon={<AtSign className="w-4 h-4" />}
                          required={!recipient}
                        />
                      </div>
                      <div className="flex gap-2">
                        <input
                          ref={qrFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleQrImageUpload}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => qrFileInputRef.current?.click()}
                          disabled={isLookingUp}
                          leftIcon={<Upload className="w-3.5 h-3.5" />}
                          className="h-11 px-3 text-xs font-semibold"
                          title="Scan QR Code Image"
                        >
                          QR Image
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => verifyRecipientIdentifier(upiInput, "upi")}
                          loading={isLookingUp}
                          className="h-11 px-4 text-xs font-semibold"
                        >
                          Verify
                        </Button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Enter the recipient&apos;s wallet-linked UPI ID shown below their QR Code, paste a{" "}
                      <span className="font-mono text-slate-400">upi://pay?...</span> link, or upload their QR PNG.
                    </p>
                  </div>
                ) : (
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Input
                        label="Recipient Mobile Number"
                        type="tel"
                        placeholder="e.g. 9876543211"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                          if (recipient) setRecipient(null);
                        }}
                        leftIcon={<Phone className="w-4 h-4" />}
                        maxLength={10}
                        required={!recipient}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => verifyRecipientIdentifier(phone, "phone")}
                      loading={isLookingUp}
                      className="h-11 px-4 text-xs font-semibold"
                    >
                      Verify
                    </Button>
                  </div>
                )}

                {/* Recipient Preview Badge */}
                {recipient && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 animate-fade-in">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center text-xs shrink-0">
                        {getInitials(recipient.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-white truncate">
                            {recipient.name}
                          </p>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                            WALLET VERIFIED
                          </span>
                        </div>
                        {recipient.upiId && (
                          <p className="text-[11px] font-mono text-indigo-300 truncate">
                            UPI: {recipient.upiId}
                          </p>
                        )}
                        <p className="text-xs text-slate-400 truncate">
                          {recipient.phone ? formatPhone(recipient.phone) : ""}{" "}
                          {recipient.email ? `${recipient.phone ? "• " : ""}${recipient.email}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRecipient(null);
                        setPhone("");
                        setUpiInput("");
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50"
                      title="Clear recipient"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Step B: Amount */}
              <div className="space-y-2">
                <Input
                  label={`Amount ( \u20B9 )`}
                  type="number"
                  min="1"
                  placeholder="Enter amount to transfer"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />

                {/* Quick Amount Buttons */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {[100, 500, 1000, 2000].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => setAmount(String(quick))}
                      className="py-2 text-xs font-semibold rounded-xl bg-[#1e1e2e] text-slate-300 hover:bg-indigo-500/20 hover:text-indigo-300 hover:border-indigo-500/30 border border-[#2d2d44] transition-all"
                    >
                      {`\u20B9`} {quick}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step C: Category Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {paymentCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                        category === cat
                          ? "bg-indigo-500/20 border-indigo-500 text-indigo-300 shadow-sm"
                          : "bg-[#1a1a27] border-[#2d2d44] text-slate-400 hover:text-white hover:border-slate-500"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step D: Description Note */}
              <Input
                label="Note / Purpose (Optional)"
                placeholder="e.g. Rent share, Dinner, Coffee"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              {/* Submit */}
              <Button
                type="submit"
                fullWidth
                variant="primary"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="py-3.5 text-base font-semibold mt-4 shadow-lg shadow-indigo-600/30"
              >
                Continue to Confirm
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Confirmation & PIN Modal */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirm Payment"
        description="Verify transaction details and enter your security PIN"
      >
        <div className="space-y-5 mt-2">
          {/* Summary Box */}
          <div className="p-4 rounded-xl bg-[#1a1a27] border border-[#2d2d44] space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-400">Paying To:</span>
              <span className="font-semibold text-white">
                {recipient?.name}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-400">Payment Channel:</span>
              <span className="text-indigo-300 font-semibold">
                {paymentMode === "upi" ? "PayFlow UPI ID" : "Mobile Number"}
              </span>
            </div>
            {(recipient?.upiId || paymentMode === "upi") && (
              <div className="flex justify-between items-center text-sm gap-2">
                <span className="text-slate-400 shrink-0">Recipient UPI ID:</span>
                <span className="text-slate-200 font-mono text-xs truncate">
                  {recipient?.upiId || upiInput}
                </span>
              </div>
            )}
            {recipient?.phone && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Recipient Phone:</span>
                <span className="text-slate-300 font-mono">
                  {formatPhone(recipient.phone)}
                </span>
              </div>
            )}
            {description && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Description:</span>
                <span className="text-slate-300 italic">{description}</span>
              </div>
            )}
            <div className="pt-2 border-t border-[#2d2d44] flex justify-between items-center">
              <span className="text-sm font-medium text-slate-300">
                Total Amount:
              </span>
              <span className="text-xl font-bold text-white">
                {formatCurrency(parseFloat(amount) || 0)}
              </span>
            </div>
          </div>

          {/* Security PIN */}
          <PinInput
            label="Enter Transaction PIN"
            value={pin}
            onChange={setPin}
            length={6}
          />

          <div className="flex items-center gap-1.5 text-xs text-slate-500 justify-center">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>End-to-end encrypted database transfer</span>
          </div>

          <Button
            type="button"
            fullWidth
            variant="primary"
            loading={isSubmitting}
            onClick={handleConfirmPayment}
            className="py-3"
          >
            Authorize &amp; Pay {formatCurrency(parseFloat(amount) || 0)}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
