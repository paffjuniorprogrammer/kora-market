import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { X, UploadCloud, CheckCircle2, FileImage, Smartphone } from 'lucide-react';

export const UploadProofModal: React.FC = () => {
  const { 
    uploadPaymentProofModalOrder, 
    setUploadPaymentProofModalOrder,
    submitPaymentProof 
  } = useMarketplace();

  const [selectedFileName, setSelectedFileName] = useState<string>('momo-receipt-1042.jpg');
  const [momoRef, setMomoRef] = useState<string>('TXN-89429184');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!uploadPaymentProofModalOrder) return null;

  const order = uploadPaymentProofModalOrder;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      submitPaymentProof(order.id, selectedFileName);
      setIsSubmitting(false);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#EAF8F2] p-5 border-b border-[#056B4E]/15 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[#056B4E] text-white flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#13221C]">Upload Payment Proof</h3>
              <p className="text-xs text-[#056B4E]">Order #{order.orderNumber} · {order.shopName}</p>
            </div>
          </div>
          <button
            onClick={() => setUploadPaymentProofModalOrder(null)}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* MTN / Airtel Rwanda Info */}
          <div className="bg-[#FFF5EE] border border-[#F06522]/20 rounded-2xl p-3.5 text-xs text-gray-700 space-y-1.5">
            <div className="flex items-center justify-between font-semibold text-[#F06522]">
              <span>MTN Mobile Money / Airtel Money</span>
              <span className="text-[10px] bg-[#F06522] text-white px-2 py-0.5 rounded-full">MoMo Pay</span>
            </div>
            <p>Send <strong>{order.totalPrice.toLocaleString()} RWF</strong> to Merchant Code: <code className="bg-white px-2 py-0.5 rounded font-mono font-bold text-[#13221C]">054 221</code> (Fresh Mart)</p>
            <p className="text-gray-500 text-[11px]">Dial: <strong>*182*8*1*054221*{order.totalPrice}#</strong></p>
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

          {/* Screenshot upload zone */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Payment Screenshot / Receipt
            </label>
            <div 
              onClick={() => setSelectedFileName(`momo-receipt-${Math.floor(1000 + Math.random() * 9000)}.jpg`)}
              className="border-2 border-dashed border-[#056B4E]/30 hover:border-[#056B4E] bg-[#EAF8F2]/30 rounded-2xl p-4 text-center cursor-pointer transition-colors group"
            >
              <UploadCloud className="w-8 h-8 text-[#056B4E] mx-auto mb-2 group-hover:scale-110 transition-transform" />
              <p className="text-xs font-medium text-gray-800">
                Tap to upload your payment screenshot or receipt
              </p>
              <p className="text-[11px] text-gray-500 mt-1">
                PNG, JPG or PDF from MoMo SMS / Mobile Banking
              </p>
              {selectedFileName && (
                <div className="mt-2.5 inline-flex items-center space-x-1.5 bg-white border border-[#056B4E]/20 text-[#056B4E] px-3 py-1 rounded-full text-xs font-medium">
                  <FileImage className="w-3.5 h-3.5" />
                  <span>{selectedFileName}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                </div>
              )}
            </div>
          </div>

          {/* MoMo Reference number */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              MoMo Transaction ID (Optional)
            </label>
            <input
              type="text"
              value={momoRef}
              onChange={(e) => setMomoRef(e.target.value)}
              placeholder="e.g. TXN-89429184"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#056B4E] focus:bg-white transition-colors"
            />
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#F06522] hover:bg-[#D85312] text-white font-semibold py-3 px-4 rounded-xl text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Uploading & Sending...</span>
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
