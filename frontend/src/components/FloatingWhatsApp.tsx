import { FaWhatsapp } from "react-icons/fa6";
import { SUPPORT_WHATSAPP_NUMBER } from "../constants/contact";

export function FloatingWhatsApp() {
  return (
    <a
      href={`https://wa.me/${SUPPORT_WHATSAPP_NUMBER}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Loyalty Rewards on WhatsApp"
      title="Chat with us on WhatsApp"
      className="fixed bottom-6 right-6 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.38)] transition hover:-translate-y-1 hover:bg-[#1fbd5a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-200"
    >
      <FaWhatsapp size={30} aria-hidden="true" />
    </a>
  );
}
