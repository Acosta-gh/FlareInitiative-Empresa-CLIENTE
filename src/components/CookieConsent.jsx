"use client";
import { useSyncExternalStore } from "react";
import Script from "next/script";

const STORAGE_KEY = "flare-cookie-consent";

function getSnapshot() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

function subscribe(callback) {
  window.addEventListener("flare-consent", callback);
  return () => window.removeEventListener("flare-consent", callback);
}

function setConsentCookie(value) {
  document.cookie = `${STORAGE_KEY}=${value}; path=/; max-age=31536000; SameSite=Lax`;
}

export default function CookieConsent() {
  const stored = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const consent = stored === "accepted" || stored === "declined" ? stored : "pending";

  const decide = (value) => {
    window.localStorage.setItem(STORAGE_KEY, value);
    setConsentCookie(value);
    window.dispatchEvent(new Event("flare-consent"));
  };

  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <>
      {consent === "pending" && (
        <div className="fixed bottom-0 inset-x-0 z-[200] bg-brand-dark text-white border-t border-white/10">
          <div className="container mx-auto pl-6 pr-20 md:pr-24 py-5 md:py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <p className="text-sm text-white/70 font-brand leading-relaxed max-w-2xl">
              We use cookies to understand how visitors use our site and to improve your experience. By clicking
              &quot;Accept&quot;, you consent to the use of analytics cookies.
            </p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => decide("declined")}
                className="px-5 py-2.5 text-sm uppercase tracking-widest font-semibold text-white/70 border border-white/20 hover:text-white hover:border-white/50 transition-colors"
              >
                Decline
              </button>
              <button
                onClick={() => decide("accepted")}
                className="px-5 py-2.5 text-sm uppercase tracking-widest font-semibold bg-brand-orange text-white"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {gaId && consent === "accepted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="lazyOnload" />
          <Script id="google-analytics" strategy="lazyOnload">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `}
          </Script>
        </>
      )}
    </>
  );
}
