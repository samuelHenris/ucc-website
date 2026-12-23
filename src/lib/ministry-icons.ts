/** The line drawings in the ministry circles on Home, 48×48. The first ten are from the ucclife.fi staging design. */
export const MINISTRY_ICONS = {
  children: { name: "Smile", draw: `<circle cx="24" cy="24" r="16"/><circle cx="18" cy="20" r="1.3" fill="currentColor"/><circle cx="30" cy="20" r="1.3" fill="currentColor"/><path d="M16 28c2.5 4.5 13.5 4.5 16 0"/>` },
  youth: { name: "Lightning", draw: `<path d="M27 6 13 27h10l-2 15 14-21H25z"/>` },
  youngAdults: { name: "Compass", draw: `<circle cx="24" cy="24" r="16"/><path d="M31 17l-4 10-10 4 4-10z"/>` },
  women: { name: "Heart", draw: `<path d="M24 40S8 30 8 19a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 11-16 21-16 21z"/>` },
  men: { name: "Shield", draw: `<path d="M24 6l14 5v11c0 9-6 15-14 20C16 37 10 31 10 22V11z"/>` },
  music: { name: "Music note", draw: `<path d="M19 35V12l18-4v23"/><circle cx="14" cy="35" r="5"/><circle cx="32" cy="31" r="5"/>` },
  groups: { name: "People", draw: `<circle cx="24" cy="15" r="5"/><circle cx="12" cy="19" r="4"/><circle cx="36" cy="19" r="4"/><path d="M14 38c0-6 4-10 10-10s10 4 10 10"/><path d="M4 34c0-4 3-7 8-7M44 34c0-4-3-7-8-7"/>` },
  missions: { name: "Globe", draw: `<circle cx="24" cy="24" r="17"/><ellipse cx="24" cy="24" rx="7" ry="17"/><path d="M7 24h34M10 14h28M10 34h28"/>` },
  seniors: { name: "Sun", draw: `<circle cx="24" cy="24" r="7"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>` },
  prayer: { name: "Open book", draw: `<path d="M24 12c-4-3-10-4-16-3v27c6-1 12 0 16 3 4-3 10-4 16-3V9c-6-1-12 0-16 3zM24 12v27"/>` },
  cross: { name: "Cross", draw: `<path d="M24 7v34M13 18h22"/>` },
  cup: { name: "Cup", draw: `<path d="M10 18h24v12a9 9 0 0 1-9 9h-6a9 9 0 0 1-9-9zM34 21h3a5 5 0 0 1 0 10h-3M18 6v6M26 6v6"/>` },
  house: { name: "House", draw: `<path d="M7 23 24 8l17 15M12 19v21h24V19M20 40V28h8v12"/>` },
  star: { name: "Star", draw: `<path d="m24 7 5.200 10.800 11.800 1.600-8.600 8.200 2.100 11.700L24 33.600l-10.500 5.700 2.100-11.700L7 19.400l11.800-1.600z"/>` },
} as const;
export type MinistryIcon = keyof typeof MINISTRY_ICONS;
export const ICON_IDS = Object.keys(MINISTRY_ICONS) as [MinistryIcon, ...MinistryIcon[]];
