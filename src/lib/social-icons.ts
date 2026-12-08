export const SOCIAL_ICON_OPTIONS = [
  {
    name: "Instagram",
    icon: "instagram",
    className: "i-simple-icons-instagram",
  },
  { name: "Facebook", icon: "facebook", className: "i-simple-icons-facebook" },
  { name: "TikTok", icon: "tiktok", className: "i-simple-icons-tiktok" },
  { name: "YouTube", icon: "youtube", className: "i-simple-icons-youtube" },
  { name: "LinkedIn", icon: "linkedin", className: "i-simple-icons-linkedin" },
  { name: "X", icon: "x", className: "i-simple-icons-x" },
  { name: "WhatsApp", icon: "whatsapp", className: "i-simple-icons-whatsapp" },
  { name: "Threads", icon: "threads", className: "i-simple-icons-threads" },
  {
    name: "Pinterest",
    icon: "pinterest",
    className: "i-simple-icons-pinterest",
  },
  { name: "Discord", icon: "discord", className: "i-simple-icons-discord" },
  { name: "Telegram", icon: "telegram", className: "i-simple-icons-telegram" },
  { name: "Twitch", icon: "twitch", className: "i-simple-icons-twitch" },
  { name: "Snapchat", icon: "snapchat", className: "i-simple-icons-snapchat" },
  { name: "Reddit", icon: "reddit", className: "i-simple-icons-reddit" },
] as const;

export function getSocialIconClass(iconName: string) {
  return SOCIAL_ICON_OPTIONS.find((option) => option.icon === iconName)
    ?.className;
}
