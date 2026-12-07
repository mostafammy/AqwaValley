"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "~/app/_components/UI/Button";
import { SpringModal } from "../users-motion-components";

export interface DeactivateTarget {
  type: "deactivate";
  userId: string;
  userName: string;
}

export function DeactivateConfirmModal({
  target,
  isPending,
  onClose,
  onConfirm,
}: {
  target: DeactivateTarget | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (userId: string) => void;
}) {
  return (
    <SpringModal isOpen={!!target} onClose={onClose} priority="danger">
      {target ? (
        <div className="bg-bg relative w-full rounded-xl p-6 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <h3 className="text-text text-lg font-bold">تأكيد التعطيل</h3>
            </div>
          </div>
          <p className="mb-6 text-(--color-text-muted)">
            هل أنت متأكد من تعطيل حساب{" "}
            <span className="text-text font-semibold">{target.userName}</span>؟
            لن يستطيع هذا المستخدم تسجيل الدخول حتى تقوم بتفعيله مرة أخرى.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose}>
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() => onConfirm(target.userId)}
              disabled={isPending}
            >
              {isPending ? "جاري التعطيل..." : "نعم، تعطيل"}
            </Button>
          </div>
        </div>
      ) : null}
    </SpringModal>
  );
}
