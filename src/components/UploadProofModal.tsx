import React, { useState, useRef } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { X, UploadCloud, CheckCircle2, FileImage, Smartphone, Camera, RefreshCw, AlertCircle } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

export const UploadProofModal: React.FC = () => {
  const { 
    uploadPaymentProofModalOrder, 
    setUploadPaymentProofModalOrder,
    currentUser,
    loadOrders,
    shops,
  } = useMarketplace();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [momoRef, setMomoRef] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!uploadPaymentProofModalOrder) return null;

  const order = uploadPaymentProofModalOrder;
  const momoCode = shops.find((shop) => shop.id === order.shopId)?.momoCode;

  const handleDeviceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setSelectedFileName(file.name);
      setSubmitError(null);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setSubmitError('Please upload a payment screenshot or receipt photo.');
      return;
    }
    if (momoRef.trim().length < 3) {
      setSubmitError('Please enter your MoMo Transaction ID (at least 3 characters).');
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (!currentUser) {
        throw new Error('Please sign in to submit payment proof.');
      }
      const client = getSupabaseClient();
      const ext = selectedFile.name.split('.').pop() ?? 'jpg';
      const storagePath = `${currentUser.id}/${order.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await client.storage
        .from('order-payment-proofs')
        .upload(storagePath, selectedFile, { upsert: false, contentType: selectedFile.type });

      if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

      // Call the RPC to record the proof in the DB
      const { error: rpcError } = await client.rpc('submit_order_payment_proof', {
        p_order_id: order.id,
        p_transaction_reference: momoRef.trim(),
        p_storage_path: storagePath,
        p_amount_rwf: order.totalPrice,
      });

      if (rpcError) throw new Error(rpcError.message);

      // Refresh orders and close
      setSubmitSuccess(true);
      await loadOrders(currentUser);
      setTimeout(() => {
        setUploadPaymentProofModalOrder(null);
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission failed. Please try again.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => setUploadPaymentProofModalOrder(null)}
    >
      <div 
        className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#EAF8F2] p-4 sm:p-5 border-b border-[#056B4E]/15 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[#056B4E] text-white flex items-center justify-center shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#13221C]">Upload Payment Proof</h3>
              <p className="text-xs text-[#056B4E]">Order #{order.orderNumber} · {order.shopName}</p>
            </div>
          </div>
          <button
            onClick={() => setUploadPaymentProofModalOrder(null)}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {/* MTN / Airtel Rwanda Info */}
          <div className="bg-[#FFF5EE] border border-[#F06522]/20 rounded-2xl p-3.5 text-xs text-gray-700 space-y-1.5">
            <div className="flex items-center justify-between font-semibold text-[#F06522]">
              <span>MTN Mobile Money / Airtel Money</span>
              <span className="text-[10px] bg-[#F06522] text-white px-2 py-0.5 rounded-full font-bold">MoMo Pay</span>
            </div>
            <p>Send <strong>{order.totalPrice.toLocaleString()} RWF</strong> to the shop’s MoMo Pay code: <code className="bg-white px-2 py-0.5 rounded font-mono font-bold text-[#13221C]">{momoCode || 'Not provided'}</code> ({order.shopName})</p>
            {momoCode && <p className="text-gray-500 text-[11px]">Dial: <strong>*182*8*1*{momoCode}*{order.totalPrice}#</strong></p>}
          </div>

          {/* Amount Breakdown */}
          <div className="bg-gray-50 rounded-2xl p-3 text-xs space-y-1.5">
            <div className="flex justify-between text-gray-600">
              <span>Products Subtotal:</span>
              <span className="font-medium text-gray-900">{order.itemsSubtotal.toLocaleString()} RWF</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Motorcycle Delivery:</span>
              <span className="font-medium text-gray-900">{order.deliveryFee.toLocaleString()} RWF</span>
            </div>
            <div className="border-t border-gray-200 pt-1.5 flex justify-between font-bold text-[#13221C]">
              <span>Total to Pay:</span>
              <span className="text-[#056B4E]">{order.totalPrice.toLocaleString()} RWF</span>
            </div>
          </div>

          {/* Screenshot upload zone from device */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center justify-between">
              <span>Payment Screenshot / Receipt (Device Upload)</span>
              <span className="text-[10px] text-emerald-600 font-bold">JPG, PNG, Camera</span>
            </label>

            {/* Hidden native file input for device & camera picker */}
            <input 
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleDeviceFileUpload}
              className="hidden"
            />

            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#056B4E]/30 hover:border-[#056B4E] bg-[#EAF8F2]/30 rounded-2xl p-4 text-center cursor-pointer transition-all group hover:bg-[#EAF8F2]/60"
            >
              {previewImage ? (
                <div className="space-y-2">
                  <div className="max-h-48 rounded-xl overflow-hidden bg-black/5 flex items-center justify-center border border-emerald-200">
                    <img 
                      src={previewImage} 
                      alt="Uploaded Receipt" 
                      className="max-h-48 w-auto object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex items-center justify-center space-x-2 text-xs font-bold text-[#056B4E]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{selectedFileName}</span>
                    <button 
                      type="button" 
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="underline text-gray-500 hover:text-gray-800 text-[11px] ml-2"
                    >
                      Change photo
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full bg-[#EAF8F2] flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform text-[#056B4E]">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-gray-800">
                    Tap to Choose Photo from Device or Camera
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Upload screenshot from Mobile Money SMS, bank slip, or camera capture
                  </p>
                  {selectedFileName && (
                    <div className="mt-2.5 inline-flex items-center space-x-1.5 bg-white border border-[#056B4E]/20 text-[#056B4E] px-3 py-1 rounded-full text-xs font-medium">
                      <FileImage className="w-3.5 h-3.5" />
                      <span>{selectedFileName}</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center space-x-1 text-[#056B4E] font-semibold hover:underline"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Take Photo / Browse Device</span>
              </button>
              {previewImage && (
                <button
                  type="button"
                  onClick={() => { setPreviewImage(null); setSelectedFileName(''); setSelectedFile(null); }}
                  className="text-rose-500 hover:underline"
                >
                  Clear image
                </button>
              )}
            </div>
          </div>

          {/* MoMo Reference number */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              MoMo Transaction ID <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={momoRef}
              onChange={(e) => setMomoRef(e.target.value)}
              placeholder="e.g. TXN-89429184"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#056B4E] focus:bg-white transition-colors"
            />
          </div>

          {/* Error banner */}
          {submitError && (
            <div className="flex items-start space-x-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Success banner */}
          {submitSuccess && (
            <div className="flex items-center space-x-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Proof submitted! The shop will verify and confirm your payment.</span>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isSubmitting || submitSuccess}
            className="w-full bg-[#F06522] hover:bg-[#D85312] text-white font-semibold py-3 px-4 rounded-xl text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="flex items-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Uploading &amp; Sending...</span>
              </span>
            ) : submitSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Proof Sent!</span>
              </>
            ) : (
              <>
                <span>Send proof to shop</span>
                <CheckCircle2 className="w-4 h-4" />
              </>
            )}
          </button>
          
          <p className="text-[11px] text-center text-gray-400">
            The shop checks your proof, then marks the order as paid.
          </p>
        </form>
      </div>
    </div>
  );
};
