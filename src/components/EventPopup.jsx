"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const POPUP_CACHE_KEY = "popup-cached-data";
const POPUP_CLOSEDAT_KEY = "popup-closed-at";

const POPUP_CACHE_DURATION = 6 * 60 * 60 * 1000; // 6 horas
const POPUP_CLOSE_DURATION = 48 * 60 * 60 * 1000; // 48 horas

export default function EventPopup() {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [popup, setPopup] = useState(null);


  useEffect(() => {
    const closedAt = Number(localStorage.getItem(POPUP_CLOSEDAT_KEY));
    const wasClosed = Boolean(closedAt) && Date.now() - closedAt < POPUP_CLOSE_DURATION;

    async function load() {
      try {
        // check if we have cached popup data in localStorage
        const cached = localStorage.getItem(POPUP_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          const age = Date.now() - parsed.timestamp;
          if (age < POPUP_CACHE_DURATION) {
            setPopup(parsed.data);
            if (!wasClosed && parsed.data.enabled) {
              setIsOpen(true);
            }
            setMounted(true);
            console.log("PopUP: usando cache de localStorage");
            return;
          }
        }

        const response = await fetch('/api/popup');
        const data = await response.json();
        setPopup(data);

        // guardar en cache de localStorage
        const cacheData = {
          data: data,
          timestamp: Date.now()
        };
        localStorage.setItem(POPUP_CACHE_KEY, JSON.stringify(cacheData));
        console.log("PopUP: datos guardados en cache");

        if (!wasClosed && data.enabled) {
          setIsOpen(true);
        }

        setMounted(true);
      } catch (error) {
        console.error("Error loading popup:", error);
        // si hay error pero tenemos cache vieja, la usamos de respaldo
        const cached = localStorage.getItem(POPUP_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          setPopup(parsed.data);
          if (!wasClosed && parsed.data.enabled) {
            setIsOpen(true);
          }
          setMounted(true);
          console.log("PopUP: usando cache de respaldo por error");
        } else {
          setMounted(false);
        }
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const handleClose = () => {
    localStorage.setItem(POPUP_CLOSEDAT_KEY, Date.now().toString());
    setIsOpen(false);
  };

  if (!mounted || !popup) return null;
  
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-brand-dark/80 backdrop-blur-sm"
            onClick={handleClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative w-full max-w-2xl max-h-[75vh] md:max-h-[90vh] overflow-y-auto bg-brand-white rounded-2xl shadow-2xl"
          >
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-brand-dark/10 hover:bg-brand-dark/20 transition-colors z-10"
              aria-label="Close popup"
            >
              <X className="w-5 h-5 text-brand-dark" />
            </button>

            <div className="relative">
              <div className="bg-gradient-to-r from-brand-red to-brand-orange px-6 py-6">
                <h2 className="font-brand-heading text-3xl md:text-5xl font-bold text-brand-white ">
                  {popup.title}
                </h2>
              </div>

              <div className="p-5 md:p-6 space-y-4">
                <p
                  className="text-brand-dark/80 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: popup.content }}
                />

                <div className="flex flex-col sm:flex-row gap-2 justify-center items-center pt-2">
                  <a
                    href={popup.button_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 bg-brand-orange text-brand-white font-semibold text-sm rounded-full  transition-all duration-200 text-center"
                  >
                    {popup.button_text}
                  </a>
                  <button
                    onClick={handleClose}
                    className="px-6 py-2.5 bg-brand-dark/10 text-brand-dark font-semibold text-sm rounded-full hover:bg-brand-dark/20 transition-all duration-200 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
