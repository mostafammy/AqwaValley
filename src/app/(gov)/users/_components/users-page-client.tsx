"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { tapFeedback } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { type RouterOutputs } from "~/trpc/react";
import { UserListDirectory } from "./directory/UserListDirectory";
import { BulkProvisionArea } from "./provisioning/BulkProvisionArea";
import { SingleProvisionForm } from "./provisioning/SingleProvisionForm";

export function UserManagementClient({
  initialUsers,
}: {
  initialUsers?: RouterOutputs["users"]["listAll"];
}) {
  const [activeMode, setActiveMode] = useState<"single" | "bulk">("single");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
          إدارة المستخدمين
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          إنشاء هويات جديدة للمستخدمين وإرسال دعوات تفعيل آمنة.
        </p>
        <div className="mt-6 flex gap-4 border-b border-gray-200">
          <motion.button
            whileTap={tapFeedback}
            onClick={() => setActiveMode("single")}
            className={cn(
              "px-2 pb-4 text-sm font-medium",
              activeMode === "single"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:border-gray-300 hover:text-gray-700",
            )}
          >
            دعوة فردية
          </motion.button>
          <motion.button
            whileTap={tapFeedback}
            onClick={() => setActiveMode("bulk")}
            className={cn(
              "px-2 pb-4 text-sm font-medium",
              activeMode === "bulk"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500 hover:border-gray-300 hover:text-gray-700",
            )}
          >
            إضافة جماعية (CSV)
          </motion.button>
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        {activeMode === "single" ? (
          <SingleProvisionForm />
        ) : (
          <BulkProvisionArea />
        )}
      </div>

      <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-gray-900">
          دليل المستخدمين
        </h2>
        <UserListDirectory initialData={initialUsers} />
      </div>
    </div>
  );
}
