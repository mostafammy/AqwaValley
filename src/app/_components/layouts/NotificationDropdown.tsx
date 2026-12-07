"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCircle, ChevronLeft } from "lucide-react";

import { useClickOutside } from "~/lib/hooks";
import { springs } from "~/lib/motion";
import { api } from "~/trpc/react";
import { NotificationAlertItem } from "./notification-alert-item";
import {
  computeDropdownPosition,
  positionToStyle,
  type DropdownPosition,
} from "./notification-dropdown-positioning";

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
}

function NotificationDropdownBase({
  isOpen,
  onClose,
  anchorRef,
}: NotificationDropdownProps) {
  const utils = api.useContext();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<DropdownPosition | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const { data, isLoading } = api.alerts.list.useQuery({
    acknowledged: false,
    page: 1,
    pageSize: 5,
  });

  const ackMutation = api.alerts.acknowledge.useMutation({
    onSuccess: () => {
      void utils.alerts.list.invalidate();
      void utils.alerts.count.invalidate();
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    const compute = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      setPosition(computeDropdownPosition(rect, window.innerWidth));
    };
    compute();
    window.addEventListener("resize", compute);
    window.addEventListener("scroll", compute, true);
    return () => {
      window.removeEventListener("resize", compute);
      window.removeEventListener("scroll", compute, true);
    };
  }, [isOpen, anchorRef]);

  const handleOutsideClose = useCallback(() => {
    onCloseRef.current();
  }, []);

  useClickOutside(dropdownRef, isOpen, handleOutsideClose, [anchorRef]);

  if (!isOpen && !position) return null;

  const style = positionToStyle(position);

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="notif-backdrop"
            className="fixed inset-0 z-40 md:hidden"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="notif-panel"
            ref={dropdownRef}
            style={style}
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={springs.floaty}
            className="fixed z-50 max-h-[calc(100vh-5rem)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl md:w-80"
          >
            <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 p-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-gray-600" />
                <h3 className="font-semibold text-gray-800">الإشعارات</h3>
              </div>
              {data && data.total > 0 && (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600">
                  {data.total} غير مقروء
                </span>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex animate-pulse gap-3">
                      <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 rounded bg-gray-200" />
                        <div className="h-3 w-1/2 rounded bg-gray-100" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : data?.items.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <CheckCircle className="mx-auto h-10 w-10 text-gray-300" />
                  <p className="mt-2 text-sm">لا توجد إشعارات جديدة</p>
                </div>
              ) : (
                data?.items.map((alert) => (
                  <NotificationAlertItem
                    key={alert.id}
                    alert={alert}
                    onAcknowledge={(alertId) =>
                      ackMutation.mutate({ alertId })
                    }
                  />
                ))
              )}
            </div>

            {data && data.total > 0 && (
              <div className="border-t border-gray-100 bg-gray-50 p-3">
                <a
                  href="/alerts"
                  onClick={onClose}
                  className="flex items-center justify-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  <span>عرض كل التنبيهات</span>
                  <ChevronLeft className="h-4 w-4" />
                </a>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export const NotificationDropdown = memo(NotificationDropdownBase);
