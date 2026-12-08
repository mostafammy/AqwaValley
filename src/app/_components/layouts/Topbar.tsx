"use client";

import { memo, useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Droplets, Menu } from "lucide-react";
import { useRouter } from "next/navigation";

import { type UserRole } from "~/lib/types";
import { authClient } from "~/server/better-auth/client";
import { api } from "~/trpc/react";
import { NotificationDropdown } from "./NotificationDropdown";
import { useSidebar } from "./SidebarProvider";
import { TopbarNotificationBell } from "./TopbarNotificationBell";
import { TopbarProfileMenu } from "./TopbarProfileMenu";

interface TopbarProps {
  userName?: string;
  userRole?: UserRole;
  userInitials?: string;
  portalLabel?: string;
  weatherChip?: string;
  weatherFarmId?: string;
  showNotifications?: boolean;
}

function TopbarBase({
  userName = "محمد أحمد",
  userRole = "GOV_ADMIN",
  userInitials = "م.أ",
  portalLabel = "نظام إدارة الموارد المائية",
  weatherChip,
  weatherFarmId,
  showNotifications = true,
}: TopbarProps) {
  const { toggleMobile } = useSidebar();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement | null>(null);
  const router = useRouter();

  const { data: notifCount = 0 } = api.alerts.count.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const { data: liveWeather } = api.weather.getCurrent.useQuery(
    { farmId: weatherFarmId },
    {
      enabled: Boolean(weatherFarmId) && !weatherChip,
      staleTime: 5 * 60 * 1000,
      retry: false,
    },
  );

  const resolvedWeatherChip =
    weatherChip ?? (weatherFarmId ? (liveWeather?.formatted ?? "—") : undefined);

  const handleSignOut = useCallback(async () => {
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/");
            router.refresh();
          },
          onError: (ctx) => {
            console.error("Sign out failed:", ctx.error);
            alert("حدث خطأ أثناء تسجيل الخروج. يرجى المحاولة مرة أخرى.");
          },
        },
      });
    } catch (err) {
      console.error("Unexpected error during sign out:", err);
      alert("حدث خطأ أثناء تسجيل الخروج. يرجى المحاولة مرة أخرى.");
    }
  }, [router]);

  const handleSettingsClick = useCallback(() => {
    router.push("/settings");
  }, [router]);

  const toggleNotif = useCallback(() => {
    setIsNotifOpen((v) => !v);
  }, []);

  const closeNotif = useCallback(() => {
    setIsNotifOpen(false);
  }, []);

  return (
    <header className="fixed top-0 right-0 left-0 z-2000 flex h-18 w-full items-center justify-between border-b border-black/5 bg-white/70 px-4 backdrop-blur-2xl transition-all duration-300 sm:px-6">
      <div className="flex items-center gap-4">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={toggleMobile}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-slate-100/50 text-slate-600 transition-colors hover:bg-slate-200/50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </motion.button>

        <div className="from-navy to-navy-3 ring-navy/10 flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br shadow-md ring-1 lg:hidden">
          <Droplets className="h-5 w-5 text-sky-300" strokeWidth={2} />
        </div>
        <div className="hidden flex-col pr-2 lg:flex">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-800">
            أكوا الوادي
          </h1>
          <p className="text-[11px] font-semibold text-slate-500">
            {portalLabel}
          </p>
        </div>
      </div>

      <div className="mr-auto flex items-center gap-2 sm:gap-4">
        {resolvedWeatherChip && (
          <div className="hidden items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-4 py-1.5 text-[13px] font-bold text-sky-700 shadow-sm sm:flex">
            {resolvedWeatherChip}
          </div>
        )}

        {showNotifications && (
          <div className="relative flex items-center">
            <TopbarNotificationBell
              bellRef={bellRef}
              isOpen={isNotifOpen}
              notifCount={notifCount}
              onToggle={toggleNotif}
            />

            <NotificationDropdown
              isOpen={isNotifOpen}
              onClose={closeNotif}
              anchorRef={bellRef}
            />
          </div>
        )}

        <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

        <TopbarProfileMenu
          userName={userName}
          userRole={userRole}
          userInitials={userInitials}
          onSettingsClick={handleSettingsClick}
          onSignOut={handleSignOut}
        />
      </div>
    </header>
  );
}

export const Topbar = memo(TopbarBase);
