// ============================================================
// Pizza Khalo — Strongly-Typed Client-Safe Environment Configuration
// Sensitive credentials (ADMIN_PASSCODE, SUPABASE_SERVICE_ROLE_KEY)
// are strictly kept server-only and NEVER exported here.
// ============================================================

export interface AppEnv {
  restaurantName: string;
  restaurantCity: string;
  restaurantPin: string;
  whatsappNumber: string;
  merchantUpiId: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  googleMapsEmbedUrl: string;
  isSupabaseConfigured: boolean;
}

export const env: AppEnv = {
  restaurantName:
    process.env.NEXT_PUBLIC_RESTAURANT_NAME || "Pizza Khalo",

  restaurantCity:
    process.env.NEXT_PUBLIC_RESTAURANT_CITY ||
    "Khalilabad, Sant Kabir Nagar, UP",

  restaurantPin:
    process.env.NEXT_PUBLIC_RESTAURANT_PIN || "272175",

  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "",

  merchantUpiId:
    process.env.NEXT_PUBLIC_MERCHANT_UPI_ID || "",

  supabaseUrl:
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",

  supabaseAnonKey:
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",

  googleMapsEmbedUrl:
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL ||
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d28440.!2d83.07!3d26.77!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3991!2sKhalilabad!5e0!3m2!1sen!2sin",

  get isSupabaseConfigured(): boolean {
    return Boolean(
      this.supabaseUrl &&
        this.supabaseAnonKey &&
        this.supabaseUrl !== "https://your-project.supabase.co" &&
        this.supabaseAnonKey !== "your-anon-key"
    );
  },
};

/**
 * Generates a standard wa.me URL for ordering or table reservation confirmations.
 */
export function formatWhatsAppUrl(message: string): string {
  const cleanNumber = env.whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Generates a standard Indian National Payments Corporation (NPCI) UPI Intent URI.
 */
export function formatUpiUri(amount: number, note = "Pizza Khalo Order"): string {
  const payeeName = encodeURIComponent(env.restaurantName);
  const transactionNote = encodeURIComponent(note);
  return `upi://pay?pa=${env.merchantUpiId}&pn=${payeeName}&am=${amount}&cu=INR&tn=${transactionNote}`;
}
