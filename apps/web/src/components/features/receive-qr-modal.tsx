'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  QrCode,
  Copy,
  Check,
  Download,
  ShieldCheck,
  Wallet,
  Phone,
  IndianRupee,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth.store';
import { getInitials, buildPayflowUpiId } from '@/lib/utils';

interface ReceiveQrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReceiveQrModal({ isOpen, onClose }: ReceiveQrModalProps) {
  const { user, wallet } = useAuthStore();
  const [requestAmount, setRequestAmount] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setRequestAmount('');
      setCopiedUpi(false);
      setCopiedWallet(false);
    }
  }, [isOpen]);

  // Construct unique PayFlow UPI-style ID mixing Mobile Number + Wallet ID in O(1)
  const { upiId, cleanPhone } = useMemo(
    () => buildPayflowUpiId(user, wallet?.id),
    [user, wallet],
  );

  // Build standard scannable UPI/PayFlow payment payload in O(1)
  const qrPayload = useMemo(() => {
    if (!user || !upiId) return '';
    const params = new URLSearchParams({
      pa: upiId,
      pn: user.name || 'PayFlow User',
      cu: wallet?.currency || 'INR',
    });

    const parsedAmount = parseFloat(requestAmount);
    if (!isNaN(parsedAmount) && parsedAmount > 0) {
      params.set('am', parsedAmount.toFixed(2));
    }
    if (wallet?.id) {
      params.set('tn', `Wallet ${wallet.id}`);
    }

    return `upi://pay?${params.toString()}`;
  }, [user, wallet, upiId, requestAmount]);

  const handleCopyUpi = () => {
    if (!upiId) return;
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    toast.success('PayFlow UPI ID copied!');
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleCopyWalletId = () => {
    if (!wallet?.id) return;
    navigator.clipboard.writeText(wallet.id);
    setCopiedWallet(true);
    toast.success('Wallet ID copied!');
    setTimeout(() => setCopiedWallet(false), 2000);
  };

  const handleDownloadQr = () => {
    const svgEl = qrContainerRef.current?.querySelector('svg');
    if (!svgEl) {
      toast.error('QR Code is not ready yet');
      return;
    }

    try {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgEl);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const padding = 32;
        const canvas = document.createElement('canvas');
        canvas.width = img.width + padding * 2;
        canvas.height = img.height + padding * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, padding, padding);

          const pngUrl = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = `PayFlow_QR_${cleanPhone || 'wallet'}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          toast.success('QR Code downloaded as PNG');
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        toast.error('Failed to render QR Code image');
      };
      img.src = url;
    } catch {
      toast.error('Failed to download QR Code');
    }
  };

  if (!user) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Receive Payment QR">
      <div className="space-y-5">
        {/* User Identity Header */}
        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-transparent border border-indigo-500/20">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-white font-black text-lg flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
            {getInitials(user.name || 'User')}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-white truncate">{user.name}</h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                Verified Merchant / P2P
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Scan with any UPI or PayFlow app to pay instantly
            </p>
          </div>
        </div>

        {/* QR Code Showcase */}
        <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-[#12121a] border border-[#1e1e2e] space-y-4">
          <div
            ref={qrContainerRef}
            className="p-4 bg-white rounded-2xl shadow-xl shadow-indigo-500/10 border-4 border-indigo-500/20"
          >
            <QRCodeSVG
              value={qrPayload || upiId}
              size={192}
              bgColor="#ffffff"
              fgColor="#0f172a"
              level="H"
              includeMargin={false}
            />
          </div>

          {/* Mixed Mobile + Wallet ID formatted like UPI ID */}
          <div className="w-full text-center space-y-1.5">
            <span className="text-[10px] uppercase tracking-widest font-semibold text-indigo-400">
              PayFlow UPI ID
            </span>
            <div className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#1a1a27] border border-[#2d2d44]">
              <QrCode className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="font-mono text-xs sm:text-sm font-bold text-white truncate">
                {upiId}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors shrink-0"
                title="Copy PayFlow UPI ID"
              >
                {copiedUpi ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Wallet ID & Linked Mobile Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#12121a] border border-[#1e1e2e] space-y-1">
            <span className="text-slate-400 font-medium uppercase text-[10px] tracking-wider flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-indigo-400" />
              Wallet ID
            </span>
            <div className="flex items-center justify-between gap-1 pt-0.5">
              <span className="font-mono text-slate-200 truncate">
                {wallet?.id ? `${wallet.id.slice(0, 14)}...` : 'Unavailable'}
              </span>
              {wallet?.id && (
                <button
                  type="button"
                  onClick={handleCopyWalletId}
                  className="text-indigo-400 hover:text-indigo-300 p-1 shrink-0"
                  title="Copy full Wallet ID"
                >
                  {copiedWallet ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#12121a] border border-[#1e1e2e] space-y-1">
            <span className="text-slate-400 font-medium uppercase text-[10px] tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-indigo-400" />
              Linked Mobile
            </span>
            <p className="font-mono text-slate-200 pt-0.5">
              {cleanPhone ? `+91 ${cleanPhone}` : 'Not linked (Add in Profile)'}
            </p>
          </div>
        </div>

        {/* Optional Request Amount */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-300">
            Request Specific Amount (Optional)
          </label>
          <div className="relative">
            <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="number"
              min="1"
              placeholder="Enter amount to embed in QR code"
              value={requestAmount}
              onChange={(e) => setRequestAmount(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#12121a] border border-[#2d2d44] rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCopyUpi}
            leftIcon={copiedUpi ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          >
            {copiedUpi ? 'Copied!' : 'Copy UPI ID'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleDownloadQr}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Download QR
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default ReceiveQrModal;
