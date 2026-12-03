import { MapPin, Phone, Mail, Clock, ShieldCheck, Heart } from "lucide-react";
import Link from "next/link";
import { STORE_INFO } from "@/data/khalilabad-config";

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-charcoal text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3">
          {/* Column 1: Brand & Contact */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-white">
                  Pizza <span className="text-cheese">Khalo</span>
                </span>
              </div>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                {STORE_INFO.tagline}. Handcrafted freshly tossed dough, 100% mozzarella, and rich tandoori zest in Khalilabad!
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-zinc-300 pt-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-tomato mt-0.5" />
                <span>{STORE_INFO.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-cheese" />
                <a href={`tel:${STORE_INFO.phone}`} className="hover:text-white transition-colors">
                  {STORE_INFO.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-cheese" />
                <a href={`mailto:${STORE_INFO.email}`} className="hover:text-white transition-colors">
                  {STORE_INFO.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-cheese" />
                <span>
                  Everyday: {STORE_INFO.openingTime} – {STORE_INFO.closingTime}
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Navigation & Compliance */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Quick Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/menu" className="hover:text-cheese transition-colors">
                  Full Menu &amp; Combos
                </Link>
              </li>
              <li>
                <Link href="/book-table" className="hover:text-cheese transition-colors">
                  Table Reservation &amp; Dine-In
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-cheese transition-colors">
                  Track Live Order Status
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-cheese transition-colors">
                  Kitchen Display System (Staff KDS)
                </Link>
              </li>
            </ul>

            <div className="pt-3 border-t border-zinc-800 space-y-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2 text-zinc-300">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Standard 5% Food GST (2.5% CGST + 2.5% SGST) applied</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-300">
                <span className="font-semibold text-cheese">FSSAI Certified:</span>
                <span>{STORE_INFO.fssaiLicense}</span>
              </div>
            </div>
          </div>

          {/* Column 3: Location Map Embed */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Visit Our Outlet
            </h3>
            <p className="text-xs text-zinc-400">
              Find us in the heart of Khalilabad near Gola Bazar &amp; Bank Chauraha.
            </p>
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800 shadow-md">
              <iframe
                src={STORE_INFO.googleMapsEmbedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Pizza Khalo Location Map"
                className="h-full w-full grayscale contrast-125 opacity-90 hover:grayscale-0 hover:opacity-100 transition-all duration-300"
              />
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-800 pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>© 2026 Pizza Khalo. Sant Kabir Nagar, Uttar Pradesh.</p>
          <p className="flex items-center gap-1">
            Baked with <Heart className="h-3 w-3 fill-tomato text-tomato" /> for Khalilabad foodies
          </p>
        </div>
      </div>

      {/* Spacer for sticky mobile bottom navigation bar and floating cart bar */}
      <div className="h-28 md:hidden" />
    </footer>
  );
}
