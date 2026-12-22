"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Phone } from "lucide-react";
import MathCaptcha from "@/components/shared/MathCaptcha";

export default function Footer() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [captcha, setCaptcha] = useState(null);
  const loadTime = useRef(0);

  useEffect(() => {
    loadTime.current = Date.now();
  }, []);

  const subscribe = async (e) => {
    e.preventDefault();
    if (status !== "idle") return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          timestamp: loadTime.current,
          website: "",
          captcha,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setEmail("");
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  const resolveHref = (href) => {
    if (href.startsWith("#")) {
      return isHome ? href : `/${href}`;
    }
    return href;
  };

  return (
    <footer className="bg-brand-dark text-white">
      <div className="container mx-auto px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-6xl mx-auto">
          <div className="space-y-4">
            <h3 className="text-2xl font-bold font-brand-heading text-brand-orange">
              The Flare Initiative
            </h3>
            <p className="text-white/70 font-brand leading-relaxed">
              Shining a light on first responder suicides through data-driven prevention and national visibility.
            </p>

            <form onSubmit={subscribe} className="pt-2 space-y-3">
              <label htmlFor="newsletter-email" className="block text-white/70 text-sm font-brand">
                Subscribe to our newsletter
              </label>
              <div className="flex gap-2">
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 min-w-0 bg-white/5 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-brand-orange transition-colors font-brand"
                />
                <button
                  type="submit"
                  disabled={status === "loading" || !captcha?.valid}
                  className="px-5 py-2.5 bg-brand-orange text-white text-xs uppercase tracking-widest font-semibold hover:bg-brand-orange/90 disabled:opacity-60 transition-colors font-brand"
                >
                  Subscribe
                </button>
              </div>
              <MathCaptcha variant="dark" onChange={setCaptcha} />
              {!captcha?.valid && (
                <p className="text-xs text-white/40 font-brand">
                  Solve the captcha to enable the subscribe button.
                </p>
              )}
              {status === "success" && (
                <p className="text-sm text-brand-orange font-brand">Thanks for subscribing!</p>
              )}
              {status === "error" && (
                <p className="text-sm text-brand-red font-brand">Something went wrong. Please try again.</p>
              )}
            </form>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-bold font-brand-heading">Quick Links</h4>
            <nav className="flex flex-col space-y-2">
              {[["#about", "About Us"], ["#mission", "Our Mission"], ["#help", "How You Can Help"], ["#contact", "Contact"]].map(([href, label]) => (
                <a key={href} href={resolveHref(href)} className="text-white/70 hover:text-brand-orange transition-colors font-brand">
                  {label}
                </a>
              ))}
            </nav>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-bold font-brand-heading">Crisis Support</h4>
            <div className="space-y-3">
              <a href="tel:988" className="flex items-center gap-2 text-white/70 hover:text-brand-orange transition-colors font-brand">
                <Phone className="w-4 h-4" />
                <span>988</span>
              </a>
              <p className="text-sm text-white/50 font-brand pt-2">
                If you or someone you know is in crisis, help is available 24/7.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-white/60 text-sm font-brand">
              © {new Date().getFullYear()} The Flare Initiative. All rights reserved.
            </p>
            <div className="flex items-center gap-4 flex-wrap justify-center">
              <p className="text-white/60 text-sm font-brand flex items-center gap-2">
                Made with <Heart className="w-4 h-4 text-brand-orange fill-brand-orange" /> for first responders
              </p>
              <Link
                href="/admin"
                className="px-5 py-2.5 bg-brand-orange/10 border border-brand-orange/40 text-brand-orange text-xs uppercase tracking-widest font-semibold rounded hover:bg-brand-orange hover:text-white transition-colors font-brand"
              >
                Admin Access
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="py-6 text-center space-y-2">
        <p className="text-xs text-white/40 font-brand">
          Photos courtesy of dansunphotos.com
        </p>
        <a
          href="https://auroralabs.com.ar"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-white/40 hover:text-white/70 transition-colors font-brand"
        >
          Website made by <span className="font-medium">Aurora Labs.</span>
        </a>
      </div>
    </footer>
  );
}