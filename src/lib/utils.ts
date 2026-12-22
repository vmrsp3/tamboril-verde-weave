import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TAMBORIL_WHATSAPP_NUMBER = "5564984128963";

export const TAMBORIL_CONTACT = {
  phoneDisplay: "+55 (64) 98412-8963",
  whatsappBase: `https://wa.me/${TAMBORIL_WHATSAPP_NUMBER}`,
  instagramUrl: "https://www.instagram.com/tamborilart/",
  instagramHandle: "@tamborilart",
  facebookUrl: "https://www.facebook.com/profile.php?id=61572462072037",
  facebookName: "Tamboril artesanatos",
  pinterestUrl: "https://pin.it/7MwMtzUOG",
  address: "Avenida Jerusalem, 592, Iporá, GO, CEP 76200-000",
} as const;

export function buildWhatsAppUrl(message?: string): string {
  if (!message?.trim()) {
    return TAMBORIL_CONTACT.whatsappBase;
  }
  return `${TAMBORIL_CONTACT.whatsappBase}?text=${encodeURIComponent(message.trim())}`;
}
