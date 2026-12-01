import React, { useEffect, useState } from 'react';
import { Clock, ChevronDown, ChevronUp, History } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface StatusLogEntry {
  id: string;
  previous_status: string | null;
  new_status: string;
  actor_role: string;
  note: string | null;
  created_at: string;
}

const formatStatusLabel = (status: string) =>
  status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const OrderStatusTimeline: React.FC<{ orderId: string }> = ({ orderId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [logs, setLogs] = useState<StatusLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !supabase) return;
    let active = true;
    setIsLoading(true);

    supabase
      .from('order_status_logs')
      .select('id, previous_status, new_status, actor_role, note, created_at')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) {
          setLogs(data as StatusLogEntry[]);
        }
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, orderId]);

  if (!supabase) return null;

  return (
    <div className="border border-gray-100 rounded-2xl bg-gray-50/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-gray-700 hover:bg-gray-100/70 transition-colors cursor-pointer"
      >
        <span className="flex items-center space-x-1.5">
          <History className="w-3.5 h-3.5 text-[#00A896]" />
          <span>Order Activity Log</span>
        </span>
        {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      {isOpen && (
        <div className="px-3.5 pb-3 pt-1 border-t border-gray-100 space-y-2">
          {isLoading ? (
            <p className="text-[11px] text-gray-500 py-2">Loading status history...</p>
          ) : logs.length === 0 ? (
            <p className="text-[11px] text-gray-500 py-2">No status transitions logged yet.</p>
          ) : (
            <div className="space-y-2 pt-1">
              {logs.map((entry) => (
                <div key={entry.id} className="flex items-start space-x-2.5 text-[11px]">
                  <Clock className="w-3.5 h-3.5 text-[#056B4E] mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-gray-800">
                        {formatStatusLabel(entry.new_status)}
                      </span>
                      <span className="text-[10px] text-gray-400 shrink-0">
                        {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-gray-500">
                      By <span className="font-semibold capitalize">{entry.actor_role}</span>
                      {entry.note ? ` · ${entry.note}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
