import "~/styles/globals.css";
import { type Metadata } from "next";
import localFont from "next/font/local";
import { TRPCReactProvider } from "~/trpc/react";
import AssistLoopLoader from "~/app/_components/AssistLoopLoader";
import NavigationProgressBar from "~/app/_components/NavigationProgressBar";
import { cn } from "~/lib/utils";

const geist = localFont({
  src: "./fonts/geist-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});

const cairo = localFont({
  src: [
    {
      path: "./fonts/cairo-arabic.woff2",
      weight: "400 900",
      style: "normal",
    },
    {
      path: "./fonts/cairo-latin.woff2",
      weight: "400 900",
      style: "normal",
    },
  ],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "أكوا الوادي — نظام إدارة المياه",
  description: "Water Management System — New Valley Governorate, Egypt",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={cn(cairo.variable, geist.variable)}
      suppressHydrationWarning
    >
      <head>
        {/* Anti-flash: restore settings before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('aquavalley:settings:v2')||'{}');var h=document.documentElement;if(s.fontSize)h.setAttribute('data-font-size',s.fontSize);if(s.contrast)h.setAttribute('data-contrast',s.contrast);if(s.reduceMotion)h.setAttribute('data-reduce-motion','true');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased">
        <TRPCReactProvider>
          <AssistLoopLoader />
          <NavigationProgressBar />
          {children}
        </TRPCReactProvider>
      </body>
    </html>
  );
}
