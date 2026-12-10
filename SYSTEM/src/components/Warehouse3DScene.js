// ──────────────────────────────────────────────────────────
// WAREHOUSE 3D SCENE - REALISTIC SHOWROOM FLOOR & RETAIL RACKS
// 100% Straight, Level, Eye-Level Front View (No Under-View or Tilt)
// Features:
// 1. True Pinhole Ortho-Perspective: Shelves are 100% horizontal
//    and straight, posts are 100% vertical and straight.
// 2. Bold, Vibrant Retail Product Packages & Clear Price Tags on Every Slot.
// 3. Smooth Horizontal Left & Right Aisle Scrolling (Buttons, Slider, Drag, Wheel).
// 4. Ground floor with showroom tiles & contact shadows under the racks.
// 5. 6 Shelf Rows × 8 Slots with products in every slot!
// ──────────────────────────────────────────────────────────

export const WH_ICONS = {
  warehouse: (size = 15, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v7"/><path d="M3 10h18"/></svg>`,
  cctv: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M14 7l7-3.5v9L14 9V7z"/><rect x="2" y="5" width="12" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/></svg>`,
  laptop: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/><path d="M9 16v4"/><path d="M15 16v4"/></svg>`,
  machine: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  networking: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="2" y="2" width="6" height="6" rx="1"/><rect x="16" y="2" width="6" height="6" rx="1"/><rect x="9" y="16" width="6" height="6" rx="1"/><path d="M5 8v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M12 13v3"/></svg>`,
  rack: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="3" width="18" height="4" rx="1"/><rect x="3" y="10" width="18" height="4" rx="1"/><rect x="3" y="17" width="18" height="4" rx="1"/><circle cx="7" cy="5" r="1" fill="currentColor"/><circle cx="7" cy="12" r="1" fill="currentColor"/><circle cx="7" cy="19" r="1" fill="currentColor"/></svg>`,
  allRacks: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="2" y="3" width="8" height="18" rx="1"/><rect x="14" y="3" width="8" height="18" rx="1"/><path d="M2 8h8"/><path d="M2 13h8"/><path d="M2 18h8"/><path d="M14 8h8"/><path d="M14 13h8"/><path d="M14 18h8"/></svg>`,
  eye: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  box3d: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  grid: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  tag: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
  barcode: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M3 5v14"/><path d="M8 5v14"/><path d="M12 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/></svg>`,
  refresh: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
  pause: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
  search: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  check: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="20 6 9 17 4 12"/></svg>`,
  alert: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  shieldAlert: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  emptySlot: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>`,
  folder: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  cart: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
  layers: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  arrowsH: (size = 13, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="7 8 3 12 7 16"/><polyline points="17 8 21 12 17 16"/><line x1="3" y1="12" x2="21" y2="12"/></svg>`,
  chevronLeft: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="15 18 9 12 15 6"/></svg>`,
  chevronRight: (size = 14, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="9 18 15 12 9 6"/></svg>`,
  xClose: (size = 11, color = 'currentColor') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
};

export const TECH_TRIBE_CATEGORIES = [
  {
    id: 'cat-cctv',
    name: 'CCTV Security Systems',
    shortName: 'CCTV Systems',
    iconKey: 'cctv',
    icon: WH_ICONS.cctv(14, '#dc2626'),
    prefix: 'CCTV',
    themeColor: '#dc2626',
    subcategories: [
      'Outdoor Bullet Cameras',
      'Indoor Dome & PTZ Cameras',
      '4K NVR & DVR Recorders',
      'Surveillance Hard Drives',
      'CCTV Power Supplies & Adapters',
      'Cables, Connectors & Baluns'
    ],
    catalog: [
      // Row 1: Outdoor Bullet Cameras
      { name: 'HIK 2MP Bullet IP Cam', price: 7490, subcat: 'Outdoor Bullet Cameras', stock: 12 },
      { name: 'Dahua 4MP Starlight Bullet', price: 9790, subcat: 'Outdoor Bullet Cameras', stock: 8 },
      { name: 'HIK 5MP ColorVu Bullet', price: 14500, subcat: 'Outdoor Bullet Cameras', stock: 6 },
      { name: '2-Way Audio Outdoor Cam', price: 8990, subcat: 'Outdoor Bullet Cameras', stock: 10 },
      { name: '4G Solar PTZ Standalone', price: 24500, subcat: 'Outdoor Bullet Cameras', stock: 4 },
      { name: '4K Ultra Long-Range Bullet', price: 18900, subcat: 'Outdoor Bullet Cameras', stock: 2 },

      // Row 2: Indoor Dome & PTZ Cameras
      { name: 'Dahua 4MP Eyeball Dome IP', price: 8850, subcat: 'Indoor Dome & PTZ Cameras', stock: 14 },
      { name: 'HIK 2MP Audio Dome IP', price: 6950, subcat: 'Indoor Dome & PTZ Cameras', stock: 11 },
      { name: '5MP Fisheye 360 Panoramic', price: 18500, subcat: 'Indoor Dome & PTZ Cameras', stock: 5 },
      { name: 'WiFi PTZ Auto-Tracking Dome', price: 16190, subcat: 'Indoor Dome & PTZ Cameras', stock: 7 },
      { name: 'Dual-Lens 4K Indoor Dome', price: 21500, subcat: 'Indoor Dome & PTZ Cameras', stock: 3 },
      { name: 'Compact Vandal-Proof Dome', price: 11200, subcat: 'Indoor Dome & PTZ Cameras', stock: 9 },

      // Row 3: 4K NVR & DVR Recorders
      { name: '4CH PoE 4K Compact NVR', price: 19500, subcat: '4K NVR & DVR Recorders', stock: 8 },
      { name: '8CH 4K PoE NVR Hub', price: 28500, subcat: '4K NVR & DVR Recorders', stock: 5 },
      { name: '16CH 4K Dual-HDD NVR', price: 42000, subcat: '4K NVR & DVR Recorders', stock: 4 },
      { name: '32CH Enterprise NVR Server', price: 78000, subcat: '4K NVR & DVR Recorders', stock: 2 },
      { name: '4CH HD-TVI Compact DVR', price: 14500, subcat: '4K NVR & DVR Recorders', stock: 7 },
      { name: '8CH Hybrid XVR Pro Recorder', price: 19800, subcat: '4K NVR & DVR Recorders', stock: 6 },

      // Row 4: Surveillance Hard Drives
      { name: '1 TB WD Purple Surveillance', price: 21900, subcat: 'Surveillance Hard Drives', stock: 15 },
      { name: '2 TB WD Purple Surveillance', price: 30900, subcat: 'Surveillance Hard Drives', stock: 12 },
      { name: '4 TB WD Purple Pro HDD', price: 44500, subcat: 'Surveillance Hard Drives', stock: 8 },
      { name: '6 TB SkyHawk Surveillance', price: 62000, subcat: 'Surveillance Hard Drives', stock: 5 },
      { name: '8 TB Enterprise SkyHawk AI', price: 84000, subcat: 'Surveillance Hard Drives', stock: 3 },
      { name: '10 TB WD Purple Ultra', price: 115000, subcat: 'Surveillance Hard Drives', stock: 1 },

      // Row 5: CCTV Power Supplies & Adapters
      { name: '12V 2A Individual Adapter', price: 1200, subcat: 'CCTV Power Supplies & Adapters', stock: 45 },
      { name: '12V 5A High-Power Adapter', price: 1850, subcat: 'CCTV Power Supplies & Adapters', stock: 30 },
      { name: '12V 10A 9-Port Central Box', price: 6500, subcat: 'CCTV Power Supplies & Adapters', stock: 11 },
      { name: '12V 20A 18-Port Central Box', price: 9800, subcat: 'CCTV Power Supplies & Adapters', stock: 8 },
      { name: '48V Gigabit PoE Injector 30W', price: 3800, subcat: 'CCTV Power Supplies & Adapters', stock: 20 },
      { name: 'CCTV DC Backup Battery UPS', price: 14500, subcat: 'CCTV Power Supplies & Adapters', stock: 6 },

      // Row 6: Cables, Connectors & Baluns
      { name: 'RG59 Coax + Power 100M Roll', price: 12500, subcat: 'Cables, Connectors & Baluns', stock: 16 },
      { name: 'RG59 Coaxial Drum 305M', price: 32000, subcat: 'Cables, Connectors & Baluns', stock: 8 },
      { name: 'Passive 4K Video Balun Pair', price: 950, subcat: 'Cables, Connectors & Baluns', stock: 60 },
      { name: 'BNC Male Crimp (Pack of 50)', price: 2200, subcat: 'Cables, Connectors & Baluns', stock: 25 },
      { name: '12V DC Pigtail Plugs (50pcs)', price: 1500, subcat: 'Cables, Connectors & Baluns', stock: 80 },
      { name: 'Waterproof Junction Box Deep', price: 450, subcat: 'Cables, Connectors & Baluns', stock: 120 }
    ]
  },
  {
    id: 'cat-laptops',
    name: 'Laptops & Computers',
    shortName: 'Laptops & PCs',
    iconKey: 'laptop',
    icon: WH_ICONS.laptop(14, '#2563eb'),
    prefix: 'LAP',
    themeColor: '#2563eb',
    subcategories: [
      'High-Performance Gaming Laptops',
      'Business & Office Notebooks',
      'Desktop Workstations & PCs',
      'Displays & Frameless Monitors',
      'High-Speed NVMe & SATA SSDs',
      'Keyboards, Mice & Docks'
    ],
    catalog: [
      // Row 1: Gaming Laptops
      { name: 'Asus ROG Strix G16 i7/RTX', price: 485000, subcat: 'High-Performance Gaming Laptops', stock: 4 },
      { name: 'MSI Katana 15 i7 RTX4060', price: 395000, subcat: 'High-Performance Gaming Laptops', stock: 3 },
      { name: 'Lenovo Legion 5 Pro RTX', price: 445000, subcat: 'High-Performance Gaming Laptops', stock: 5 },
      { name: 'Acer Predator Helios 16', price: 420000, subcat: 'High-Performance Gaming Laptops', stock: 2 },
      { name: 'Dell G15 Gaming Edition', price: 360000, subcat: 'High-Performance Gaming Laptops', stock: 6 },
      { name: 'HP OMEN 16 Ultra Gaming', price: 465000, subcat: 'High-Performance Gaming Laptops', stock: 3 },

      // Row 2: Business Notebooks
      { name: 'HP EliteBook 840 G9 Core i7', price: 265000, subcat: 'Business & Office Notebooks', stock: 6 },
      { name: 'Dell Latitude 5420 Core i5', price: 245000, subcat: 'Business & Office Notebooks', stock: 8 },
      { name: 'Lenovo ThinkPad E14 Gen 4', price: 235000, subcat: 'Business & Office Notebooks', stock: 5 },
      { name: 'MacBook Air M2 256GB Retina', price: 345000, subcat: 'Business & Office Notebooks', stock: 3 },
      { name: 'Asus ZenBook 14 OLED Slim', price: 289000, subcat: 'Business & Office Notebooks', stock: 4 },
      { name: 'HP ProBook 450 G9 Business', price: 215000, subcat: 'Business & Office Notebooks', stock: 7 },

      // Row 3: Desktop Workstations
      { name: 'TechTribe Pro Core i5 Tower', price: 169900, subcat: 'Desktop Workstations & PCs', stock: 7 },
      { name: 'Core i7 Professional Tower', price: 215000, subcat: 'Desktop Workstations & PCs', stock: 4 },
      { name: 'Core i9 3D Rendering Beast', price: 385000, subcat: 'Desktop Workstations & PCs', stock: 2 },
      { name: 'Slim Desktop Office PC i3', price: 125000, subcat: 'Desktop Workstations & PCs', stock: 9 },
      { name: 'HP EliteDesk Mini PC Core i5', price: 145000, subcat: 'Desktop Workstations & PCs', stock: 6 },
      { name: 'Dell OptiPlex 7090 Tower', price: 195000, subcat: 'Desktop Workstations & PCs', stock: 5 },

      // Row 4: Displays & Monitors
      { name: '24" IPS FHD Frameless Screen', price: 36500, subcat: 'Displays & Frameless Monitors', stock: 9 },
      { name: '27" 165Hz QHD Gaming Screen', price: 58000, subcat: 'Displays & Frameless Monitors', stock: 5 },
      { name: '34" Ultra-Wide Curved Screen', price: 125000, subcat: 'Displays & Frameless Monitors', stock: 2 },
      { name: '22" Office Full HD Monitor', price: 28500, subcat: 'Displays & Frameless Monitors', stock: 12 },
      { name: '27" 4K Professional Designer', price: 89000, subcat: 'Displays & Frameless Monitors', stock: 4 },
      { name: 'Dual Monitor Desk Mount Arm', price: 14500, subcat: 'Displays & Frameless Monitors', stock: 10 },

      // Row 5: SSDs & Memory
      { name: 'SATA SSD 250GB 2.5" High Speed', price: 22900, subcat: 'High-Speed NVMe & SATA SSDs', stock: 15 },
      { name: 'SATA SSD 512GB 2.5" High Speed', price: 34900, subcat: 'High-Speed NVMe & SATA SSDs', stock: 18 },
      { name: 'NVMe Gen4 SSD 1TB 7000MB/s', price: 42000, subcat: 'High-Speed NVMe & SATA SSDs', stock: 8 },
      { name: 'NVMe Gen4 SSD 2TB Pro Gaming', price: 78000, subcat: 'High-Speed NVMe & SATA SSDs', stock: 4 },
      { name: 'DDR4 16GB 3200MHz Desktop RAM', price: 14500, subcat: 'High-Speed NVMe & SATA SSDs', stock: 20 },
      { name: 'DDR5 32GB 6000MHz RGB Desktop', price: 45000, subcat: 'High-Speed NVMe & SATA SSDs', stock: 6 },

      // Row 6: Peripherals & Docks
      { name: 'Precision Wireless Mouse Silent', price: 8500, subcat: 'Keyboards, Mice & Docks', stock: 18 },
      { name: 'Wireless KB & Mouse Combo', price: 5500, subcat: 'Keyboards, Mice & Docks', stock: 25 },
      { name: 'Mechanical RGB Blue-Switch KB', price: 16500, subcat: 'Keyboards, Mice & Docks', stock: 9 },
      { name: 'USB-C Dual 4K Universal Dock', price: 28500, subcat: 'Keyboards, Mice & Docks', stock: 14 },
      { name: 'Ergonomic Vertical Mouse', price: 11200, subcat: 'Keyboards, Mice & Docks', stock: 8 },
      { name: 'Multiport USB-C Hub 8-in-1', price: 9800, subcat: 'Keyboards, Mice & Docks', stock: 22 }
    ]
  },
  {
    id: 'cat-machines',
    name: 'Office Machines & Hardware',
    shortName: 'Office Machines',
    iconKey: 'machine',
    icon: WH_ICONS.machine(14, '#059669'),
    prefix: 'MAC',
    themeColor: '#059669',
    subcategories: [
      'Thermal POS Receipt & Barcode Printers',
      'Handheld & Wireless Barcode Scanners',
      'Biometric Fingerprint & Face Attendance',
      'Currency Counting & Fake Note Detectors',
      'Heavy-Duty Electronic Cash Drawers',
      'Till Rolls & Hardware Accessories'
    ],
    catalog: [
      // Row 1: POS Printers
      { name: '80mm Thermal Receipt Printer USB/LAN', price: 26500, subcat: 'Thermal POS Receipt & Barcode Printers', stock: 11 },
      { name: '58mm Compact USB Receipt Printer', price: 14900, subcat: 'Thermal POS Receipt & Barcode Printers', stock: 15 },
      { name: 'Bluetooth Mobile Receipt Printer', price: 19500, subcat: 'Thermal POS Receipt & Barcode Printers', stock: 8 },
      { name: 'Industrial Barcode Label Printer', price: 34500, subcat: 'Thermal POS Receipt & Barcode Printers', stock: 6 },
      { name: 'Handheld POS Android Terminal Printer', price: 38000, subcat: 'Thermal POS Receipt & Barcode Printers', stock: 5 },
      { name: 'High-Speed Auto-Cutter POS Printer', price: 31500, subcat: 'Thermal POS Receipt & Barcode Printers', stock: 7 },

      // Row 2: Barcode Scanners
      { name: '1D Laser Barcode Scanner Gun', price: 7900, subcat: 'Handheld & Wireless Barcode Scanners', stock: 20 },
      { name: '2D QR Code Wireless Scanner', price: 13500, subcat: 'Handheld & Wireless Barcode Scanners', stock: 14 },
      { name: 'Omni-Directional 2D Desktop Scanner', price: 24500, subcat: 'Handheld & Wireless Barcode Scanners', stock: 6 },
      { name: 'Bluetooth Ring Barcode Scanner', price: 18500, subcat: 'Handheld & Wireless Barcode Scanners', stock: 4 },
      { name: 'Long Range Wireless Barcode Reader', price: 16800, subcat: 'Handheld & Wireless Barcode Scanners', stock: 9 },
      { name: 'High-Density DPM Industrial Scanner', price: 29500, subcat: 'Handheld & Wireless Barcode Scanners', stock: 3 },

      // Row 3: Biometric Attendance
      { name: 'ZKTeco Fingerprint Attendance Clock', price: 28500, subcat: 'Biometric Fingerprint & Face Attendance', stock: 6 },
      { name: 'AI Face Recognition Terminal', price: 48000, subcat: 'Biometric Fingerprint & Face Attendance', stock: 4 },
      { name: 'Smart WiFi Time Attendance Clock', price: 22500, subcat: 'Biometric Fingerprint & Face Attendance', stock: 8 },
      { name: 'AI Face & Palm Attendance Terminal', price: 54000, subcat: 'Biometric Fingerprint & Face Attendance', stock: 3 },
      { name: 'RFID USB Time Card Reader', price: 6500, subcat: 'Biometric Fingerprint & Face Attendance', stock: 15 },
      { name: 'Standalone Access Control Keypad', price: 14200, subcat: 'Biometric Fingerprint & Face Attendance', stock: 10 },

      // Row 4: Currency Counters
      { name: 'Currency Counter + UV/MG Detect', price: 46000, subcat: 'Currency Counting & Fake Note Detectors', stock: 5 },
      { name: 'Fake Note Detector Multi-UV/MG', price: 18500, subcat: 'Currency Counting & Fake Note Detectors', stock: 9 },
      { name: 'Manual Bill Counter Desktop', price: 32000, subcat: 'Currency Counting & Fake Note Detectors', stock: 7 },
      { name: 'Multi-Currency Value Sorter Counter', price: 72000, subcat: 'Currency Counting & Fake Note Detectors', stock: 3 },
      { name: 'Portable Note Checker Pen/UV', price: 2500, subcat: 'Currency Counting & Fake Note Detectors', stock: 30 },
      { name: 'Heavy Duty Banknote Sorter Machine', price: 95000, subcat: 'Currency Counting & Fake Note Detectors', stock: 2 },

      // Row 5: Cash Drawers
      { name: 'Electronic Cash Drawer 5-Bill/8-Coin', price: 16500, subcat: 'Heavy-Duty Electronic Cash Drawers', stock: 12 },
      { name: 'Compact POS Metal Cash Drawer 4B', price: 13500, subcat: 'Heavy-Duty Electronic Cash Drawers', stock: 10 },
      { name: 'Heavy Duty Steel Cash Drawer 24V', price: 19500, subcat: 'Heavy-Duty Electronic Cash Drawers', stock: 8 },
      { name: 'Flip-Top POS Space-Saver Drawer', price: 24000, subcat: 'Heavy-Duty Electronic Cash Drawers', stock: 4 },
      { name: 'Under-Counter Drawer Mounting Bracket', price: 4800, subcat: 'Heavy-Duty Electronic Cash Drawers', stock: 14 },
      { name: 'Spare Cash Tray Insert with Cover', price: 6200, subcat: 'Heavy-Duty Electronic Cash Drawers', stock: 11 },

      // Row 6: Paper & Accessories
      { name: '80mm Thermal Till Rolls (Pack 10)', price: 3200, subcat: 'Till Rolls & Hardware Accessories', stock: 40 },
      { name: '57mm Thermal Till Rolls (Pack 10)', price: 2400, subcat: 'Till Rolls & Hardware Accessories', stock: 45 },
      { name: 'Direct Thermal Barcode Labels (Roll)', price: 2100, subcat: 'Till Rolls & Hardware Accessories', stock: 35 },
      { name: 'Wax-Resin Thermal Transfer Ribbon', price: 1800, subcat: 'Till Rolls & Hardware Accessories', stock: 25 },
      { name: 'Customer Pole Display VFD 2x20', price: 17500, subcat: 'Till Rolls & Hardware Accessories', stock: 6 },
      { name: 'POS All-in-One Machine Cleaning Kit', price: 3500, subcat: 'Till Rolls & Hardware Accessories', stock: 18 }
    ]
  },
  {
    id: 'cat-accessories',
    name: 'Networking & Accessories',
    shortName: 'Networking',
    iconKey: 'networking',
    icon: WH_ICONS.networking(14, '#7c3aed'),
    prefix: 'ACC',
    themeColor: '#7c3aed',
    subcategories: [
      'Gigabit PoE Switches & Network Hubs',
      'Dual Band & WiFi 6 Routers',
      'Outdoor Long-Range Access Points',
      'Pure Copper Cat6 Cable Drums',
      'Power Supplies, PoE Injectors & UPS',
      'Server Racks & Wall Enclosures'
    ],
    catalog: [
      // Row 1: PoE Switches
      { name: '8 Port Gigabit PoE Switch 120W', price: 18500, subcat: 'Gigabit PoE Switches & Network Hubs', stock: 12 },
      { name: '16 Port Gigabit Managed Switch', price: 26500, subcat: 'Gigabit PoE Switches & Network Hubs', stock: 10 },
      { name: '24 Port Managed PoE Hub 250W', price: 62000, subcat: 'Gigabit PoE Switches & Network Hubs', stock: 4 },
      { name: '48 Port Enterprise Managed Switch', price: 115000, subcat: 'Gigabit PoE Switches & Network Hubs', stock: 2 },
      { name: '5 Port Desktop Gigabit Switch', price: 5800, subcat: 'Gigabit PoE Switches & Network Hubs', stock: 22 },
      { name: 'SFP+ 10G Fiber Uplink Module', price: 9500, subcat: 'Gigabit PoE Switches & Network Hubs', stock: 15 },

      // Row 2: Routers
      { name: 'Dual Band AC1200 Smart Router', price: 11500, subcat: 'Dual Band & WiFi 6 Routers', stock: 15 },
      { name: 'WiFi 6 AX3000 Gigabit Router', price: 26900, subcat: 'Dual Band & WiFi 6 Routers', stock: 8 },
      { name: 'High-Power Triple Antenna Router', price: 14500, subcat: 'Dual Band & WiFi 6 Routers', stock: 11 },
      { name: 'Tri-Band WiFi 6E Gaming Router', price: 58000, subcat: 'Dual Band & WiFi 6 Routers', stock: 3 },
      { name: '4G/LTE SIM Wireless Router', price: 19800, subcat: 'Dual Band & WiFi 6 Routers', stock: 7 },
      { name: 'Whole Home Mesh WiFi 2-Pack', price: 36000, subcat: 'Dual Band & WiFi 6 Routers', stock: 5 },

      // Row 3: Access Points
      { name: 'Ceiling Access Point 300M Gigabit', price: 17990, subcat: 'Outdoor Long-Range Access Points', stock: 9 },
      { name: 'Outdoor Long Range AP 1200M', price: 30500, subcat: 'Outdoor Long-Range Access Points', stock: 6 },
      { name: '5KM Outdoor Wireless Bridge Pair', price: 42000, subcat: 'Outdoor Long-Range Access Points', stock: 4 },
      { name: 'Ceiling WiFi 6 Enterprise AP AX1800', price: 34000, subcat: 'Outdoor Long-Range Access Points', stock: 6 },
      { name: 'Weatherproof Omnidirectional AP', price: 24500, subcat: 'Outdoor Long-Range Access Points', stock: 7 },
      { name: 'PoE Passthrough Outdoor Station', price: 21000, subcat: 'Outdoor Long-Range Access Points', stock: 5 },

      // Row 4: Cat6 Cables
      { name: 'Cat6 Pure Copper 305M Drum', price: 34500, subcat: 'Pure Copper Cat6 Cable Drums', stock: 8 },
      { name: 'Cat6 Shielded STP Cable 305M', price: 42500, subcat: 'Pure Copper Cat6 Cable Drums', stock: 6 },
      { name: '24 Port Cat6 Patch Panel 1U', price: 8500, subcat: 'Pure Copper Cat6 Cable Drums', stock: 12 },
      { name: '48 Port Cat6 Patch Panel 2U', price: 15500, subcat: 'Pure Copper Cat6 Cable Drums', stock: 5 },
      { name: 'Cat6 Molded Patch Cord 2M (Pack 10)', price: 4500, subcat: 'Pure Copper Cat6 Cable Drums', stock: 20 },
      { name: 'Cat6 Molded Patch Cord 5M (Pack 5)', price: 3800, subcat: 'Pure Copper Cat6 Cable Drums', stock: 18 },

      // Row 5: Power & UPS
      { name: '0.65 KVA Line Interactive UPS', price: 12800, subcat: 'Power Supplies, PoE Injectors & UPS', stock: 10 },
      { name: '1.5 KVA Smart Online UPS', price: 48000, subcat: 'Power Supplies, PoE Injectors & UPS', stock: 3 },
      { name: '12V 5A High-Grade DC Adapter', price: 1850, subcat: 'Power Supplies, PoE Injectors & UPS', stock: 30 },
      { name: 'Gigabit PoE Injector 48V 30W', price: 4200, subcat: 'Power Supplies, PoE Injectors & UPS', stock: 22 },
      { name: 'PoE+ Midspan Injector 60W Ultra', price: 9500, subcat: 'Power Supplies, PoE Injectors & UPS', stock: 8 },
      { name: '8-Way Rackmount Power PDU 1U', price: 7500, subcat: 'Power Supplies, PoE Injectors & UPS', stock: 14 },

      // Row 6: Server Racks
      { name: '5U 600MM Wall Mount Network Rack', price: 17500, subcat: 'Server Racks & Wall Enclosures', stock: 9 },
      { name: '9U Wall Mount Glass Enclosure', price: 28500, subcat: 'Server Racks & Wall Enclosures', stock: 5 },
      { name: '12U Server Cabinet Glass Door', price: 39500, subcat: 'Server Racks & Wall Enclosures', stock: 3 },
      { name: '15U Floor Standing Server Rack', price: 54000, subcat: 'Server Racks & Wall Enclosures', stock: 2 },
      { name: '22U Data Center Server Rack', price: 82000, subcat: 'Server Racks & Wall Enclosures', stock: 2 },
      { name: '42U Heavy Duty Server Enclosure', price: 145000, subcat: 'Server Racks & Wall Enclosures', stock: 1 }
    ]
  }
];

export function buildWarehouse3DHtml(store, options = {}) {
  const allProducts = (store.products || []);

  const totalItemsCount = allProducts.reduce((s, p) => s + (Number(p.stock) || 0), 0);
  const totalStockValuation = allProducts.reduce((s, p) => s + ((Number(p.sellingPrice) || 0) * (Number(p.stock) || 0)), 0);
  const totalCostValuation = allProducts.reduce((s, p) => s + ((Number(p.costPrice) || Number(p.sellingPrice) * 0.75) * (Number(p.stock) || 0)), 0);

  const allLowStock = allProducts
    .filter(p => p.stock > 0 && p.stock <= (p.minStockAlert || 3))
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8);

  const allCritical = allProducts
    .filter(p => p.stock === 0)
    .slice(0, 4);

  const alertItems = allLowStock.map(p => {
    const isCrit = p.stock <= 1;
    const dot = isCrit ? '#ef4444' : '#f59e0b';
    const sn = p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name;
    return `
      <div class="wh-alert-item" data-cat="${p.category || ''}" data-name="${p.name}" style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;border-radius:6px;background:rgba(255,255,255,0.7);border:1px solid #f1f5f9;margin-bottom:3px;cursor:pointer;transition:all 0.15s ease;" title="Click to view ${p.name} in inventory">
        <div style="display:flex;align-items:center;gap:7px;">
          <div style="width:7px;height:7px;border-radius:50%;background:${dot};flex-shrink:0;"></div>
          <div>
            <div style="font-size:0.7rem;font-weight:700;color:#1e293b;">${sn}</div>
            <div style="font-size:0.6rem;color:#64748b;">${p.category || 'Uncategorized'}</div>
          </div>
        </div>
        <span style="font-size:0.68rem;font-weight:800;color:${dot};font-family:monospace;padding:1px 6px;border-radius:4px;background:${dot}15;">${p.stock} left</span>
      </div>`;
  }).join('');

  const outItems = allCritical.map(p => {
    const sn = p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name;
    return `
      <div class="wh-alert-item" data-cat="${p.category || ''}" data-name="${p.name}" style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;border-radius:6px;background:rgba(255,255,255,0.7);border:1px solid #fecdd3;margin-bottom:3px;cursor:pointer;" title="Click to view ${p.name} in inventory">
        <div style="display:flex;align-items:center;gap:7px;">
          <div style="width:7px;height:7px;border-radius:2px;background:#ef4444;flex-shrink:0;"></div>
          <span style="font-size:0.7rem;color:#991b1b;font-weight:700;">${sn}</span>
        </div>
        <span style="font-size:0.68rem;font-weight:800;color:#dc2626;font-family:monospace;">0 left</span>
      </div>`;
  }).join('');

  // Default to false so only ONE unified 3D environment runs on the dashboard
  const show3DWorkspace = options.render3DWorkspace === true;

  return `
    <div data-wh-root id="dash-warehouse-root" style="background:#ffffff;border-radius:14px;border:1px solid #e2e8f0;box-shadow:0 10px 30px -6px rgba(15,23,42,0.06);margin-bottom:1.5rem;overflow:hidden;">
      
      <!-- TOP HERO: EXECUTIVE LIVE COCKPIT BANNER (INDEPENDENT OF 3D ENVIRONMENT TOGGLE) -->
      <div id="wh-cockpit-sidebar" style="background:linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 252, 0.95) 100%);backdrop-filter:blur(24px) saturate(190%);border-bottom:${show3DWorkspace ? '1px solid rgba(226, 232, 240, 0.95)' : 'none'};padding:0.9rem 1.25rem;position:relative;overflow:hidden;">
        
        <!-- Liquid Ambient Refraction Glows -->
        <div style="position:absolute;top:-40px;right:15%;width:240px;height:120px;background:radial-gradient(circle, rgba(29, 104, 240, 0.08) 0%, transparent 70%);pointer-events:none;"></div>
        <div style="position:absolute;bottom:-40px;left:20%;width:220px;height:100px;background:radial-gradient(circle, rgba(16, 185, 129, 0.07) 0%, transparent 70%);pointer-events:none;"></div>

        <!-- Cockpit Header Row -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.75rem;position:relative;z-index:2;">
          <div style="display:flex;align-items:center;gap:8px;">
            <div style="width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg, #090f1d, #1e40af);display:flex;align-items:center;justify-content:center;color:#38bdf8;box-shadow:0 2px 6px rgba(15,23,42,0.15);flex-shrink:0;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#10b981;"></span>
              <span style="font-size:0.76rem;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:0.06em;">Executive Live Cockpit</span>
              <span style="font-size:0.64rem;font-weight:700;color:#1d68f0;background:rgba(29,104,240,0.08);padding:2px 7px;border-radius:10px;border:1px solid rgba(29,104,240,0.2);">REAL-TIME</span>
            </div>
          </div>
          <div style="font-size:0.68rem;color:#64748b;font-weight:500;">
            Real-time physical asset valuation &amp; live hardware status
          </div>
        </div>

        <!-- Cockpit Horizontal Grid (4 American Express Luxury Centurion Cards: Silver, Black, Red, Gold) -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));gap:0.75rem;align-items:stretch;position:relative;z-index:2;">
          
          <!-- Card 1: Total Items in Stock (Clean & Minimalist Platinum Silver Bank Guilloche Card) -->
          <div id="wh-cockpit-kpi-items" class="cockpit-card-platinum" style="position:relative;overflow:hidden;padding:0.85rem 1rem;border-radius:12px;border:1px solid rgba(226, 232, 240, 0.85);box-shadow:0 4px 14px rgba(15, 23, 42, 0.05);cursor:pointer;transition:transform 0.15s ease, box-shadow 0.15s ease;display:flex;flex-direction:column;justify-content:space-between;min-height:145px;" title="Click to open Master Inventory">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;position:relative;z-index:2;">
              <div style="display:flex;align-items:center;gap:6px;">
                <svg width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.2);">
                  <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                  <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                </svg>
                <span class="cockpit-card-brand NCU-dynamic-cockpit-platinum">${(store?.settings?.companyName || 'NINTAVUR CHESS UNION').toUpperCase()} PLATINUM</span>
              </div>
              <span class="cockpit-card-status">LIVE STOCK</span>
            </div>
            <div>
              <div class="cockpit-card-title">
                Total Items in Stock
              </div>
              <div class="tabular-num cockpit-card-val">
                ${totalItemsCount.toLocaleString()} <span class="cockpit-card-unit">Units</span>
              </div>
            </div>
            <div class="cockpit-card-footer">
              <span class="cockpit-card-footer-badge">
                <span style="width:6px;height:6px;border-radius:50%;background:#10b981;display:inline-block;"></span>
                <span>Active 4-Rack Inventory</span>
              </span>
              <span class="cockpit-card-footer-meta">VERIFIED ● HW</span>
            </div>
          </div>

          <!-- Card 2: Total Purchase Valuation (Clean & Minimalist Treasury Blue Bank Guilloche Card) -->
          <div id="wh-cockpit-kpi-value" class="cockpit-card-treasury" style="position:relative;overflow:hidden;padding:0.85rem 1rem;border-radius:12px;border:1px solid rgba(191, 219, 254, 0.85);box-shadow:0 4px 14px rgba(29, 104, 240, 0.08);cursor:pointer;transition:transform 0.15s ease, box-shadow 0.15s ease;display:flex;flex-direction:column;justify-content:space-between;min-height:145px;" title="Click to view Purchase Ledger">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;position:relative;z-index:2;">
              <div style="display:flex;align-items:center;gap:6px;">
                <svg width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.2);">
                  <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                  <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                </svg>
                <span class="cockpit-card-brand NCU-dynamic-cockpit-treasury" style="color:#1d4ed8;">${(store?.settings?.companyName || 'NINTAVUR CHESS UNION').toUpperCase()} TREASURY</span>
              </div>
              <div style="display:flex;align-items:center;position:relative;width:24px;height:14px;">
                <div style="width:14px;height:14px;border-radius:50%;background:#ef4444;opacity:0.9;position:absolute;left:0;box-shadow:0 1px 2px rgba(0,0,0,0.2);"></div>
                <div style="width:14px;height:14px;border-radius:50%;background:#f59e0b;opacity:0.9;position:absolute;right:0;mix-blend-mode:multiply;box-shadow:0 1px 2px rgba(0,0,0,0.2);"></div>
              </div>
            </div>
            <div>
              <div class="cockpit-card-title">
                Total Purchase Valuation
              </div>
              <div class="tabular-num cockpit-card-val">
                Rs. ${totalStockValuation.toLocaleString()}
              </div>
            </div>
            <div class="cockpit-card-footer">
              <span class="cockpit-card-footer-badge">● Asset Value in LKR</span>
              <span class="cockpit-card-footer-meta">Cost: Rs. ${Math.round(totalCostValuation).toLocaleString()}</span>
            </div>
          </div>

          <!-- Card 3: Stock Health Radar (Clean & Minimalist Radar Pulse Bank Guilloche Card) -->
          <div id="wh-cockpit-kpi-health" class="cockpit-card-radar" style="position:relative;overflow:hidden;padding:0.85rem 1rem;border-radius:12px;border:1px solid rgba(254, 202, 202, 0.85);box-shadow:0 4px 14px rgba(239, 68, 68, 0.06);transition:transform 0.15s ease, box-shadow 0.15s ease;display:flex;flex-direction:column;justify-content:space-between;min-height:145px;" title="Real-Time Hardware Health Radar">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;position:relative;z-index:2;">
              <div style="display:flex;align-items:center;gap:6px;">
                <svg width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.2);">
                  <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                  <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                </svg>
                <span class="cockpit-card-brand" style="color:#b91c1c;">STOCK HEALTH RADAR</span>
              </div>
              <span class="cockpit-card-status" style="color:#059669;background:#ecfdf5;border-color:#a7f3d0;">${allProducts.length - allLowStock.length} Healthy</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;position:relative;z-index:2;">
              <div id="wh-cockpit-low-alert" class="cockpit-metric-subbox" style="padding:6px 10px;border-radius:8px;cursor:pointer;transition:background 0.15s ease;" title="Click to view Low Stock Items">
                <div class="cockpit-subbox-label" style="font-size:0.62rem;color:#b45309;font-weight:700;display:flex;align-items:center;gap:4px;">
                  ${WH_ICONS.alert(11, '#b45309')} Low Stock
                </div>
                <div class="tabular-num cockpit-subbox-val" style="font-size:1.15rem;font-weight:900;line-height:1.15;font-family:'Cinzel', serif;">${allLowStock.length} <span class="cockpit-card-subunit" style="font-size:0.65rem;font-weight:600;color:#64748b;">Items</span></div>
              </div>
              <div class="cockpit-metric-subbox" style="padding:6px 10px;border-radius:8px;">
                <div class="cockpit-subbox-label" style="font-size:0.62rem;color:#dc2626;font-weight:700;display:flex;align-items:center;gap:4px;">
                  ${WH_ICONS.shieldAlert(11, '#dc2626')} Out of Stock
                </div>
                <div class="tabular-num cockpit-subbox-val" style="font-size:1.15rem;font-weight:900;line-height:1.15;font-family:'Cinzel', serif;">${allCritical.length} <span class="cockpit-card-subunit" style="font-size:0.65rem;font-weight:600;color:#64748b;">Slots</span></div>
              </div>
            </div>
            <div class="cockpit-card-footer">
              <span class="cockpit-card-footer-badge" style="color:#b91c1c;">● Live Sensor Diagnostics</span>
              <span class="cockpit-card-footer-meta">${allCritical.length > 0 ? 'ALERT ACTIVE' : 'ALL CLEAR'}</span>
            </div>
          </div>

          <!-- Card 4: Quick Action Command Center (Clean & Minimalist Aurum Gold Bank Guilloche Card) -->
          <div id="wh-cockpit-kpi-actions" class="cockpit-card-actions" style="position:relative;overflow:hidden;padding:0.85rem 1rem;border-radius:12px;border:1px solid rgba(253, 230, 138, 0.85);box-shadow:0 4px 14px rgba(245, 158, 11, 0.06);display:flex;flex-direction:column;justify-content:space-between;min-height:145px;" title="Express Terminal Command Center">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;position:relative;z-index:2;">
              <div style="display:flex;align-items:center;gap:6px;">
                <svg width="24" height="18" viewBox="0 0 34 26" fill="none" style="border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.2);">
                  <rect width="34" height="26" rx="3" fill="#eab308" stroke="#a16207" stroke-width="0.8"/>
                  <path d="M0 9 H11 M0 17 H11 M23 9 H34 M23 17 H34 M11 4 V22 M23 4 V22 M11 13 H23" stroke="#854d0e" stroke-width="0.9"/>
                </svg>
                <span class="cockpit-card-brand" style="color:#b45309;">COMMAND CENTER</span>
              </div>
              <span class="cockpit-card-status" style="color:#2563eb;background:#eff6ff;border-color:#bfdbfe;">FAST POS</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;position:relative;z-index:2;">
              <button id="wh-cockpit-pos-btn" style="height:34px;width:100%;border:1px solid rgba(37, 99, 235, 0.3);border-radius:8px;background:linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);color:#ffffff;font-size:0.75rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 2px 6px rgba(29,78,216,0.25);transition:all 0.15s ease;">
                ${WH_ICONS.cart(14, '#ffffff')}
                <span>Open POS &amp; Generate Bill</span>
              </button>
              <button id="wh-cockpit-restock-btn" style="height:30px;width:100%;border:1px solid #cbd5e1;border-radius:8px;background:rgba(255,255,255,0.92);backdrop-filter:blur(6px);color:#0f172a;font-size:0.72rem;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;transition:all 0.15s ease;">
                <span>+ Stock-In &amp; Add Purchase</span>
              </button>
            </div>
            <div class="cockpit-card-footer">
              <span class="cockpit-card-footer-badge" style="color:#b45309;">● Express Terminal</span>
              <span class="cockpit-card-footer-meta">ONE-CLICK POS</span>
            </div>
          </div>
        </div>

      </div>

      ${show3DWorkspace ? `
      <!-- MAIN 3D WORKSPACE: 3D CANVAS VIEWPORT (LEFT) + CONTROLS & MANAGEMENT SIDEBAR (RIGHT) -->
      <div style="display:flex;position:relative;background:#f8faff;align-items:stretch;">

        <!-- LEFT SIDE: 3D VIEWPORT WITH AISLE SCROLLER & MANIFEST BAR -->
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;position:relative;background:#ffffff;">

          <!-- 3D Canvas Area with Floating Left and Right Scroll Arrows -->
          <div id="wh-3d-viewport" style="flex:1;min-height:540px;position:relative;overflow:hidden;cursor:grab;user-select:none;background:radial-gradient(ellipse at 50% 25%, #ffffff 0%, #e2e8f0 100%);">
            <canvas id="wh-3d-canvas" style="display:block;width:100%;height:100%;position:absolute;top:0;left:0;"></canvas>

            <!-- PROMINENT FLOATING LEFT SCROLL ARROW BUTTON -->
            <button id="wh-floating-scroll-left" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);width:46px;height:78px;border-radius:12px;background:rgba(255,255,255,0.92);backdrop-filter:blur(10px);border:1.5px solid rgba(226,232,240,0.8);color:#0f172a;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 28px rgba(0,0,0,0.12);z-index:25;transition:all 0.15s ease;" title="Scroll Left to Previous Rack">
              ${WH_ICONS.chevronLeft(22, '#0f172a')}
              <span style="font-size:0.55rem;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:#64748b;margin-top:2px;">LEFT</span>
            </button>

            <!-- PROMINENT FLOATING RIGHT SCROLL ARROW BUTTON -->
            <button id="wh-floating-scroll-right" style="position:absolute;right:14px;top:50%;transform:translateY(-50%);width:46px;height:78px;border-radius:12px;background:rgba(255,255,255,0.92);backdrop-filter:blur(10px);border:1.5px solid rgba(226,232,240,0.8);color:#0f172a;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 28px rgba(0,0,0,0.12);z-index:25;transition:all 0.15s ease;" title="Scroll Right to Next Rack">
              ${WH_ICONS.chevronRight(22, '#0f172a')}
              <span style="font-size:0.55rem;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:#64748b;margin-top:2px;">RIGHT</span>
            </button>

            <!-- Product / Subcategory Slot Details Hover Card -->
            <div id="wh-hover-hud" style="position:absolute;display:none;pointer-events:none;background:rgba(15, 23, 42, 0.96);color:#ffffff;backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.22);border-radius:12px;padding:10px 14px;font-size:0.72rem;box-shadow:0 14px 32px rgba(0,0,0,0.35);z-index:30;min-width:240px;max-width:300px;transition:opacity 0.12s ease;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:4px;">
                <span id="wh-hud-location" style="font-weight:800;color:#60a5fa;letter-spacing:0.04em;">ROW 1 · SLOT 1</span>
                <span id="wh-hud-badge" style="font-size:0.62rem;font-weight:700;padding:2px 6px;border-radius:4px;background:#15803d;color:#dcfce7;">IN STOCK</span>
              </div>
              <div id="wh-hud-subcat" style="font-size:0.75rem;font-weight:700;color:#facc15;margin-bottom:2px;display:flex;align-items:center;gap:5px;">
                <span style="display:inline-flex;align-items:center;">${WH_ICONS.folder(12, '#facc15')}</span>
                <span id="wh-hud-subcat-text">Subcategory</span>
              </div>
              <div id="wh-hud-prod-name" style="font-size:0.86rem;font-weight:800;color:#f8fafc;margin-bottom:3px;line-height:1.25;">Product Name</div>
              <div id="wh-hud-cat" style="font-size:0.68rem;color:#cbd5e1;margin-bottom:4px;">Category & SKU</div>
              <div id="wh-hud-price" style="font-size:0.85rem;font-weight:800;color:#facc15;margin-bottom:3px;">Rs. 0.00</div>
              <div id="wh-hud-stock-line" style="font-family:monospace;font-weight:700;color:#38bdf8;font-size:0.75rem;margin-bottom:5px;">
                10 Units on Shelf
              </div>
              <div id="wh-hud-click-hint" style="font-size:0.64rem;color:#93c5fd;font-weight:700;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;display:flex;align-items:center;gap:3px;">
                <span>Click item to inspect in Inventory</span> <span>→</span>
              </div>
            </div>

            <!-- Bottom Floating Status Bar & Navigation Helper -->
            <div id="wh-bottom-status-pill" style="position:absolute;bottom:12px;left:70px;background:rgba(255,255,255,0.95);backdrop-filter:blur(8px);border:1px solid rgba(226,232,240,0.9);border-radius:20px;padding:5px 14px;font-size:0.68rem;color:#475569;display:flex;align-items:center;gap:6px;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.06);z-index:15;">
              <span id="wh-status-rack-badge" style="font-weight:800;color:#dc2626;display:inline-flex;align-items:center;gap:4px;">
                ${WH_ICONS.cctv(12, '#dc2626')} CCTV RACK
              </span>
              <span style="color:#cbd5e1;">•</span>
              <span>Straight Front View</span>
              <span style="color:#cbd5e1;">•</span>
              <span>Drag Left/Right to Scroll Aisle</span>
            </div>

          </div>

          <!-- INTERACTIVE HORIZONTAL AISLE SCROLLBAR & SCRUBBER (WHITE & LIQUID THEME) -->
          <div id="wh-aisle-scroll-container" style="background:#ffffff;border-top:1px solid #e2e8f0;padding:8px 16px;display:flex;align-items:center;gap:12px;user-select:none;">
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span style="font-size:0.72rem;font-weight:800;color:#1d68f0;text-transform:uppercase;letter-spacing:0.04em;display:flex;align-items:center;gap:5px;">
                <span style="display:inline-flex;align-items:center;">${WH_ICONS.arrowsH(13, '#1d68f0')}</span> Aisle Scroll:
              </span>
            </div>

            <button id="wh-scrub-btn-left" style="background:#f8fafc;border:1px solid #cbd5e1;color:#0f172a;width:28px;height:26px;border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.15s ease;" title="Scroll Left">${WH_ICONS.chevronLeft(13, '#0f172a')}</button>
            
            <!-- Clickable & Draggable Scroll Track with Station Markers -->
            <div id="wh-aisle-scroll-track" style="position:relative;flex:1;height:26px;background:#f1f5f9;border-radius:13px;border:1px solid #cbd5e1;cursor:pointer;display:flex;align-items:center;padding:0 8px;overflow:hidden;">
              <div style="position:absolute;left:0;width:100%;display:flex;justify-content:space-between;padding:0 24px;pointer-events:none;font-size:0.65rem;font-weight:700;color:#64748b;z-index:1;">
                <span style="display:inline-flex;align-items:center;gap:4px;">${WH_ICONS.cctv(11, '#64748b')} CCTV</span>
                <span style="display:inline-flex;align-items:center;gap:4px;">${WH_ICONS.laptop(11, '#64748b')} Laptops</span>
                <span style="display:inline-flex;align-items:center;gap:4px;">${WH_ICONS.machine(11, '#64748b')} Machines</span>
                <span style="display:inline-flex;align-items:center;gap:4px;">${WH_ICONS.networking(11, '#64748b')} Networking</span>
              </div>

              <div id="wh-aisle-scroll-thumb" style="position:absolute;top:2px;bottom:2px;width:95px;border-radius:10px;background:linear-gradient(135deg, #1d68f0, #1e40af);box-shadow:0 2px 8px rgba(29,104,240,0.35);cursor:grab;display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:0.62rem;font-weight:800;z-index:2;left:0px;transition:background 0.2s ease;">
                <span style="letter-spacing:0.06em;">DRAG AISLE</span>
              </div>
            </div>

            <button id="wh-scrub-btn-right" style="background:#f8fafc;border:1px solid #cbd5e1;color:#0f172a;width:28px;height:26px;border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all 0.15s ease;" title="Scroll Right">${WH_ICONS.chevronRight(13, '#0f172a')}</button>

            <span id="wh-aisle-scroll-label" style="font-size:0.68rem;font-family:monospace;font-weight:800;color:#334155;flex-shrink:0;min-width:115px;text-align:right;">CCTV · Rack 1 / 4</span>
          </div>

          <!-- Dedicated Shelf Row & Subcategories Manifest Bar (White & Crisp) -->
          <div id="wh-shelf-manifest-bar" style="background:#ffffff;border-top:1px solid #e2e8f0;padding:6px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:0.72rem;min-height:38px;overflow-x:auto;">
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span style="font-weight:800;color:#0f172a;display:flex;align-items:center;gap:5px;">
                <span style="display:inline-flex;align-items:center;">${WH_ICONS.cart(13, '#1d68f0')}</span>
                <span id="wh-manifest-rack-title">Row 1 Slots & Subcategories:</span>
              </span>
            </div>
            <div id="wh-manifest-items" style="display:flex;align-items:center;gap:6px;flex-wrap:nowrap;flex:1;overflow-x:auto;">
              <span style="color:#64748b;font-style:italic;font-size:0.68rem;">Hover or click any slot or product package on the shelves above to inspect</span>
            </div>
          </div>

        </div>

        <!-- RIGHT SIDE: CONTROLS, CATEGORY STATS, SEARCH & FILTERS ("THESE THINGS") -->
        <div id="wh-controls-sidebar" style="width:420px;flex-shrink:0;background:linear-gradient(180deg, #ffffff 0%, #f8faff 100%);border-left:1px solid #e2e8f0;display:flex;flex-direction:column;gap:0.75rem;padding:1rem 1.15rem;box-shadow:-4px 0 20px rgba(15,23,42,0.03);position:relative;overflow-y:auto;max-height:680px;">

          <!-- 1. Header: Warehouse Title & Subtitle -->
          <div style="display:flex;align-items:center;gap:0.75rem;padding-bottom:0.65rem;border-bottom:1px solid #f1f5f9;">
            <div style="width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);display:flex;align-items:center;justify-content:center;color:#1d68f0;border:1px solid #bfdbfe;box-shadow:0 3px 8px rgba(29,104,240,0.12);flex-shrink:0;">
              ${WH_ICONS.warehouse(18, '#1d68f0')}
            </div>
            <div>
              <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
                <span style="font-size:0.9rem;font-weight:800;color:#0f172a;letter-spacing:-0.01em;">3D Category Warehouse &amp; Retail Racks</span>
                <span style="font-size:0.6rem;font-weight:800;background:#eff6ff;color:#1d68f0;border:1px solid #bfdbfe;padding:2px 6px;border-radius:10px;text-transform:uppercase;">Eye-Level View</span>
              </div>
              <div style="font-size:0.67rem;color:#64748b;margin-top:2px;">
                100% Straight Front Shelf View · Barcode Price Tags · Left &amp; Right Aisle Scroll
              </div>
            </div>
          </div>

          <!-- 2. Rack Selection & Camera Controls Group -->
          <div style="display:flex;flex-direction:column;gap:0.55rem;">
            <!-- Small Rectangle Box 1: Rack Selection Buttons -->
            <div style="display:flex;align-items:center;background:#f1f5f9;padding:3px;border-radius:8px;gap:2px;border:1px solid #e2e8f0;flex-wrap:wrap;">
              <span style="font-size:0.68rem;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.04em;padding:0 5px;display:flex;align-items:center;gap:4px;">
                ${WH_ICONS.rack(12, '#1d68f0')} Rack:
              </span>
              <button class="wh-rack-btn active" data-rack="cat-cctv" style="border:none;background:#dc2626;color:#ffffff;padding:4px 8px;border-radius:6px;font-size:0.7rem;font-weight:700;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:4px;box-shadow:0 1px 3px rgba(220,38,38,0.25);">
                ${WH_ICONS.cctv(11, '#ffffff')} CCTV
              </button>
              <button class="wh-rack-btn" data-rack="cat-laptops" style="border:none;background:transparent;color:#334155;padding:4px 8px;border-radius:6px;font-size:0.7rem;font-weight:600;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:4px;">
                ${WH_ICONS.laptop(11, '#64748b')} Laptops
              </button>
              <button class="wh-rack-btn" data-rack="cat-machines" style="border:none;background:transparent;color:#334155;padding:4px 8px;border-radius:6px;font-size:0.7rem;font-weight:600;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:4px;">
                ${WH_ICONS.machine(11, '#64748b')} Machines
              </button>
              <button class="wh-rack-btn" data-rack="cat-accessories" style="border:none;background:transparent;color:#334155;padding:4px 8px;border-radius:6px;font-size:0.7rem;font-weight:600;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:4px;">
                ${WH_ICONS.networking(11, '#64748b')} Accessories
              </button>
              <button class="wh-rack-btn" data-rack="all" style="border:none;background:#eff6ff;color:#1d68f0;padding:4px 8px;border-radius:6px;font-size:0.7rem;font-weight:700;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:4px;">
                ${WH_ICONS.allRacks(11, '#1d68f0')} All 4
              </button>
              <div style="display:flex;gap:1px;border-left:1px solid #cbd5e1;padding-left:3px;margin-left:auto;">
                <button id="wh-btn-prev-rack" style="border:none;background:transparent;color:#334155;padding:3px 6px;border-radius:4px;font-size:0.68rem;font-weight:700;cursor:pointer;display:flex;align-items:center;" title="Previous Rack">${WH_ICONS.chevronLeft(11, '#334155')}</button>
                <button id="wh-btn-next-rack" style="border:none;background:transparent;color:#334155;padding:3px 6px;border-radius:4px;font-size:0.68rem;font-weight:700;cursor:pointer;display:flex;align-items:center;" title="Next Rack">${WH_ICONS.chevronRight(11, '#334155')}</button>
              </div>
            </div>

            <!-- Compact Square Control Box (Camera Controls & Toggles) -->
            <div id="wh-controls-square-box" style="display:grid;grid-template-columns:repeat(4, 1fr);background:#ffffff;padding:4px 6px;border-radius:10px;gap:3px;border:1.5px solid #cbd5e1;box-shadow:0 2px 8px rgba(0,0,0,0.04);align-items:center;">
              <!-- Row 1: Camera Presets & Auto Orbit -->
              <button class="wh-cam-btn" data-cam="front" style="border:none;background:#ffffff;color:#0f172a;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:700;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,0.08);transition:all 0.15s ease;display:inline-flex;align-items:center;justify-content:center;gap:4px;" title="Direct Shelf Eye-Level Straight Front View">
                ${WH_ICONS.eye(11, '#0f172a')} <span>Front</span>
              </button>
              <button class="wh-cam-btn" data-cam="iso" style="border:none;background:transparent;color:#64748b;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:600;cursor:pointer;transition:all 0.15s ease;display:inline-flex;align-items:center;justify-content:center;gap:4px;" title="Aisle Perspective 3D">
                ${WH_ICONS.box3d(11, '#64748b')} <span>Aisle 3D</span>
              </button>
              <button class="wh-cam-btn" data-cam="top" style="border:none;background:transparent;color:#64748b;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:600;cursor:pointer;transition:all 0.15s ease;display:inline-flex;align-items:center;justify-content:center;gap:4px;" title="Top-Down Plan">
                ${WH_ICONS.grid(11, '#64748b')} <span>Floor Plan</span>
              </button>
              <button id="wh-btn-autorotate" style="border:none;background:transparent;color:#1d68f0;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;" title="Toggle Cinematic Auto-Orbit">
                <span id="wh-autorotate-icon" style="display:inline-flex;align-items:center;">${WH_ICONS.refresh(11, '#1d68f0')}</span> <span>Orbit</span>
              </button>

              <!-- Row 2: Display Tags, Stock Counts, Zoom & Reset -->
              <button id="wh-btn-tags" style="border:none;background:#fee2e2;color:#b91c1c;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;" title="Toggle Shelf Price Tags">
                ${WH_ICONS.tag(11, '#b91c1c')} <span>Price Tags</span>
              </button>
              <button id="wh-btn-stock-badges" style="border:none;background:#eff6ff;color:#1d68f0;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;" title="Toggle Exact Stock Quantity Badges">
                ${WH_ICONS.barcode(11, '#1d68f0')} <span>Counts</span>
              </button>
              <div style="display:inline-flex;align-items:center;justify-content:center;gap:2px;background:#f1f5f9;padding:1px 3px;border-radius:6px;border:1px solid #e2e8f0;">
                <button id="wh-btn-zoomin" style="border:none;background:transparent;color:#334155;padding:3px 6px;border-radius:4px;font-size:0.72rem;font-weight:800;cursor:pointer;" title="Zoom In">+</button>
                <button id="wh-btn-zoomout" style="border:none;background:transparent;color:#334155;padding:3px 6px;border-radius:4px;font-size:0.72rem;font-weight:800;cursor:pointer;" title="Zoom Out">−</button>
              </div>
              <button id="wh-btn-reset" style="border:none;background:transparent;color:#334155;padding:4px 6px;border-radius:6px;font-size:0.68rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:3px;" title="Reset Camera">
                ${WH_ICONS.refresh(11, '#334155')} <span>Reset</span>
              </button>
            </div>
          </div>

          <!-- 3. Live Category Stock & Capacity Summary Strip -->
          <div id="wh-rack-stock-bar" style="display:flex;flex-direction:column;gap:0.45rem;padding:0.65rem 0.85rem;background:#f8fbff;color:#0f172a;border:1px solid #bfdbfe;border-radius:10px;font-size:0.7rem;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-weight:800;color:#0f172a;display:flex;align-items:center;gap:6px;">
                <span id="wh-stat-icon" style="display:inline-flex;align-items:center;">${WH_ICONS.cctv(13, '#dc2626')}</span>
                <span id="wh-stat-title">CCTV SECURITY SYSTEMS</span>
              </span>
              <span style="font-size:0.64rem;color:#64748b;font-weight:500;">Click slot to inspect</span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:4px;">
              <span style="background:#ffffff;padding:3px 6px;border-radius:6px;border:1px solid #cbd5e1;color:#475569;font-weight:600;text-align:center;">
                Cap: <strong>36 Slots</strong>
              </span>
              <span style="background:#ecfdf5;padding:3px 6px;border-radius:6px;border:1px solid #a7f3d0;color:#065f46;font-weight:700;text-align:center;">
                Occupied: <strong id="wh-val-occupied">36</strong>
              </span>
              <span style="background:#eff6ff;padding:3px 6px;border-radius:6px;border:1px solid #bfdbfe;color:#1e40af;font-weight:700;text-align:center;">
                Stock: <strong id="wh-val-units">284</strong> Units
              </span>
              <span style="background:#fffbeb;padding:3px 6px;border-radius:6px;border:1px solid #fde68a;color:#92400e;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:3px;">
                ${WH_ICONS.alert(10, '#b45309')} Low: <strong id="wh-val-low">2</strong>
              </span>
              <span style="background:#fef2f2;padding:3px 6px;border-radius:6px;border:1px solid #fecdd3;color:#991b1b;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:3px;">
                ${WH_ICONS.shieldAlert(10, '#dc2626')} Out: <strong id="wh-val-out">2</strong>
              </span>
              <span id="wh-stat-empty" style="background:#f0f9ff;padding:3px 6px;border-radius:6px;border:1px dashed #38bdf8;color:#0369a1;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:3px;" title="Click to spotlight all available empty slots">
                ${WH_ICONS.emptySlot(10, '#0284c7')} Empty: <strong id="wh-val-empty">0</strong>
              </span>
            </div>
          </div>

          <!-- 4. Filter & Search Spotlight Bar -->
          <div style="display:flex;flex-direction:column;gap:0.45rem;padding:0.65rem 0.85rem;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;font-size:0.7rem;">
            <div style="position:relative;display:flex;align-items:center;">
              <span style="position:absolute;left:8px;display:inline-flex;align-items:center;color:#64748b;pointer-events:none;">${WH_ICONS.search(12, '#64748b')}</span>
              <input id="wh-search-input" type="text" placeholder="Search product or subcategory..." style="width:100%;border:1px solid #cbd5e1;background:#ffffff;border-radius:6px;padding:4px 24px 4px 26px;font-size:0.72rem;color:#1e293b;outline:none;" />
              <button id="wh-search-clear" style="position:absolute;right:6px;border:none;background:none;color:#94a3b8;cursor:pointer;display:none;align-items:center;">${WH_ICONS.xClose(11, '#94a3b8')}</button>
            </div>

            <!-- Filter Buttons -->
            <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
              <span style="font-weight:700;color:#475569;">Filter:</span>
              <button class="wh-filter-btn active" data-filter="all" style="border:1px solid #cbd5e1;background:#ffffff;color:#1e293b;padding:2px 7px;border-radius:5px;cursor:pointer;font-weight:700;">All (36)</button>
              <button class="wh-filter-btn" data-filter="instock" style="border:1px solid #bbf7d0;background:#f0fdf4;color:#15803d;padding:2px 7px;border-radius:5px;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:3px;">
                ${WH_ICONS.check(10, '#15803d')} <span>In Stock</span>
              </button>
              <button class="wh-filter-btn" data-filter="low" style="border:1px solid #fed7aa;background:#fffbeb;color:#b45309;padding:2px 7px;border-radius:5px;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:3px;">
                ${WH_ICONS.alert(10, '#b45309')} <span>Low</span>
              </button>
              <button class="wh-filter-btn" data-filter="critical" style="border:1px solid #fecaca;background:#fef2f2;color:#dc2626;padding:2px 7px;border-radius:5px;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:3px;">
                ${WH_ICONS.shieldAlert(10, '#dc2626')} <span>Out</span>
              </button>
              <button class="wh-filter-btn" data-filter="empty" style="border:1px solid #bae6fd;background:#f0f9ff;color:#0284c7;padding:2px 7px;border-radius:5px;cursor:pointer;font-weight:700;display:inline-flex;align-items:center;gap:3px;" title="Highlight all available empty slots">
                ${WH_ICONS.emptySlot(10, '#0284c7')} <span>Empty</span>
              </button>
            </div>

            <!-- Color Legend -->
            <div style="display:flex;gap:0.6rem;align-items:center;flex-wrap:wrap;padding-top:4px;border-top:1px dashed #f1f5f9;">
              ${[
                ['#22c55e', 'In Stock'],
                ['#f59e0b', 'Low Stock (1-2)'],
                ['#ef4444', 'Sold Out (0)'],
                ['#0284c7', 'Empty Slot']
              ].map(([c, l]) => `
                <div style="display:flex;align-items:center;gap:4px;">
                  <div style="width:8px;height:8px;border-radius:2px;background:${c};"></div>
                  <span style="font-size:0.64rem;color:#475569;font-weight:500;">${l}</span>
                </div>
              `).join('')}
            </div>
          </div>

        </div>

      </div>

      <!-- LOWER SHELVES & ALERTS SECTION: RACK SUBCATEGORIES, LOW STOCK ALERTS & DISPLAY LEGEND (MOVED UNDER 3D SECTION PER USER REQUEST) -->
      <div style="display:grid;grid-template-columns:1.2fr 1fr 0.8fr;gap:1rem;padding:0.85rem 1.25rem;background:#f8fafc;border-top:1px solid #e2e8f0;align-items:stretch;">
        
        <!-- 1. Shelf Rows & Subcategories Jump Card -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem 0.95rem;display:flex;flex-direction:column;box-shadow:0 1px 3px rgba(0,0,0,0.02);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.45rem;">
            <div style="font-size:0.75rem;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:6px;">
              <span id="wh-side-cat-icon" style="display:inline-flex;align-items:center;">${WH_ICONS.cctv(13, '#dc2626')}</span>
              <span id="wh-side-cat-title">CCTV Subcategories</span>
            </div>
            <span style="font-size:0.62rem;color:#64748b;font-weight:600;">Click row to aim view</span>
          </div>
          <div id="wh-side-subcat-list" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:0.66rem;color:#334155;max-height:140px;overflow-y:auto;padding-right:2px;">
            <!-- Populated dynamically with liquid cards -->
          </div>
        </div>

        <!-- 2. Low Stock Alerts Capsule -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem 0.95rem;display:flex;flex-direction:column;box-shadow:0 1px 3px rgba(0,0,0,0.02);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.45rem;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="display:inline-flex;align-items:center;padding:3px;border-radius:6px;background:rgba(217, 119, 6, 0.12);">${WH_ICONS.alert(13, '#b45309')}</span>
              <span style="font-size:0.75rem;font-weight:800;color:#92400e;">Low Stock Alerts (${allLowStock.length})</span>
            </div>
            <button id="wh-view-all-low" style="font-size:0.65rem;color:#b45309;font-weight:700;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;cursor:pointer;padding:2px 7px;">View all →</button>
          </div>
          <div style="max-height:140px;overflow-y:auto;padding-right:2px;">
            ${allCritical.length > 0 ? `
              <div style="margin-bottom:6px;padding:4px 6px;border-radius:6px;background:#fef2f2;border:1px solid #fecdd3;">
                <div style="font-size:0.66rem;font-weight:800;color:#dc2626;margin-bottom:2px;">Sold Out Slots (${allCritical.length})</div>
                ${outItems}
              </div>
            ` : ''}
            ${alertItems || `<div style="font-size:0.72rem;color:#15803d;padding:8px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;display:flex;align-items:center;gap:6px;">${WH_ICONS.check(13, '#16a34a')} <span>All shelf stock levels healthy</span></div>`}
          </div>
        </div>

        <!-- 3. Display Legend Panel -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem 0.95rem;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 1px 3px rgba(0,0,0,0.02);">
          <div style="font-size:0.75rem;font-weight:800;color:#0f172a;margin-bottom:0.45rem;display:flex;align-items:center;gap:6px;">
            <span style="display:inline-flex;align-items:center;">${WH_ICONS.box3d(13, '#1d68f0')}</span> Display Legend
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.45rem;">
            <div style="display:flex;align-items:center;gap:6px;background:#f8fafc;padding:5px 7px;border-radius:6px;border:1px solid #e2e8f0;">
              <div style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg, #fde047 0%, #eab308 100%);box-shadow:0 1px 4px rgba(234,179,8,0.4);flex-shrink:0;"></div>
              <div>
                <div style="font-size:0.65rem;font-weight:700;color:#0f172a;">Real Products</div>
                <div style="font-size:0.58rem;color:#64748b;">No Empty Boxes</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;background:#f8fafc;padding:5px 7px;border-radius:6px;border:1px solid #e2e8f0;">
              <div style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg, #4ade80 0%, #16a34a 100%);box-shadow:0 1px 4px rgba(22,163,74,0.4);flex-shrink:0;"></div>
              <div>
                <div style="font-size:0.65rem;font-weight:700;color:#0f172a;">Stock Facings</div>
                <div style="font-size:0.58rem;color:#64748b;">Quantity</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;background:#f8fafc;padding:5px 7px;border-radius:6px;border:1px solid #e2e8f0;">
              <div style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg, #f87171 0%, #dc2626 100%);box-shadow:0 1px 4px rgba(220,38,38,0.4);flex-shrink:0;"></div>
              <div>
                <div style="font-size:0.65rem;font-weight:700;color:#0f172a;">Red Channel</div>
                <div style="font-size:0.58rem;color:#64748b;">Price Strip</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;background:#f8fafc;padding:5px 7px;border-radius:6px;border:1px solid #e2e8f0;">
              <div style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg, #94a3b8 0%, #64748b 100%);box-shadow:0 1px 4px rgba(100,116,139,0.4);flex-shrink:0;"></div>
              <div>
                <div style="font-size:0.65rem;font-weight:700;color:#0f172a;">Ground Floor</div>
                <div style="font-size:0.58rem;color:#64748b;">Tiles</div>
              </div>
            </div>
          </div>
        </div>

      </div>
      ` : ''}

    </div>
  `;
}

// ──────────────────────────────────────────────────────────
// 3D MULTI-RACK ENGINE CONTROLLER
// ──────────────────────────────────────────────────────────
export function initWarehouse3D(container, store, onNavigate) {
  // Strict Settings Gate: If 3D Warehouse visualizer is disabled in settings, NEVER initialize
  if (store && store.settings && store.settings.enable3DWarehouse === false) {
    return () => {};
  }
  const root = container.querySelector('#dash-warehouse-root');
  if (!root) return () => {};

  const viewport = root.querySelector('#wh-3d-viewport');
  const canvas = root.querySelector('#wh-3d-canvas');
  const hud = root.querySelector('#wh-hover-hud');
  const hudLoc = root.querySelector('#wh-hud-location');
  const hudBadge = root.querySelector('#wh-hud-badge');
  const hudSubcat = root.querySelector('#wh-hud-subcat-text');
  const hudProdName = root.querySelector('#wh-hud-prod-name');
  const hudCat = root.querySelector('#wh-hud-cat');
  const hudPrice = root.querySelector('#wh-hud-price');
  const hudStockLine = root.querySelector('#wh-hud-stock-line');
  const autoRotateBtn = root.querySelector('#wh-btn-autorotate');
  const autoRotateIcon = root.querySelector('#wh-autorotate-icon');
  const tagsBtn = root.querySelector('#wh-btn-tags');
  const searchInput = root.querySelector('#wh-search-input');
  const searchClear = root.querySelector('#wh-search-clear');
  const manifestTitle = root.querySelector('#wh-manifest-rack-title');
  const manifestItems = root.querySelector('#wh-manifest-items');
  const statusBadge = root.querySelector('#wh-status-rack-badge');
  const sideCatIcon = root.querySelector('#wh-side-cat-icon');
  const sideCatTitle = root.querySelector('#wh-side-cat-title');
  const sideSubcatList = root.querySelector('#wh-side-subcat-list');
  const prevRackBtn = root.querySelector('#wh-btn-prev-rack');
  const nextRackBtn = root.querySelector('#wh-btn-next-rack');

  // Horizontal Scroll Controls
  const floatScrollLeft = root.querySelector('#wh-floating-scroll-left');
  const floatScrollRight = root.querySelector('#wh-floating-scroll-right');
  const scrubBtnLeft = root.querySelector('#wh-scrub-btn-left');
  const scrubBtnRight = root.querySelector('#wh-scrub-btn-right');
  const scrollTrack = root.querySelector('#wh-aisle-scroll-track');
  const scrollThumb = root.querySelector('#wh-aisle-scroll-thumb');
  const scrollLabel = root.querySelector('#wh-aisle-scroll-label');

  if (!canvas || !viewport) return;
  const ctx = canvas.getContext('2d');

  const allProducts = (store.products || []);

  // ──────────────────────────────────────────────────────────
  // RACK GEOMETRY SPECIFICATION (6 Rows x 8 Slots Grid)
  // Perfectly horizontal and straight!
  // ──────────────────────────────────────────────────────────
  const NUM_TIERS = 6;       // 6 Rows / Shelves
  const SLOTS_PER_ROW = 6;   // 8 Slots per row
  const SHELF_WIDTH = 26;    // Width of rack
  const SHELF_DEPTH = 2.6;   // Depth of rack
  const TIER_HEIGHT = 1.9;   // Height between shelf rows
  const BASE_FEET_H = 0.5;   // Base pedestal on ground
  const SLOT_WIDTH = SHELF_WIDTH / SLOTS_PER_ROW; // 3.25 units per slot
  const TOTAL_RACK_H = BASE_FEET_H + NUM_TIERS * TIER_HEIGHT + 1.2;

  // 3D X-Positions for each of the 4 Category Racks along the warehouse aisle
  const RACK_CONFIGS = [
    { id: 'cat-cctv',        index: 0, x: -54, name: 'CCTV Security Systems',    shortName: 'CCTV Systems',    prefix: 'CCTV', color: '#dc2626' },
    { id: 'cat-laptops',     index: 1, x: -18, name: 'Laptops & Computers',        shortName: 'Laptops & PCs',   prefix: 'LAP',  color: '#2563eb' },
    { id: 'cat-machines',    index: 2, x: 18,  name: 'Office Machines & Hardware', shortName: 'Office Machines', prefix: 'MAC',  color: '#059669' },
    { id: 'cat-accessories', index: 3, x: 54,  name: 'Networking & Accessories',   shortName: 'Networking',      prefix: 'ACC',  color: '#7c3aed' }
  ];

  const MIN_CAM_X = -54;
  const MAX_CAM_X = 54;

  let activeRackId = 'cat-cctv';
  let activeFilter = 'all';
  let showPriceTags = true;
  let showStockBadges = false;
  let hoveredSlotId = null;
  let hoveredItem = null;
  let searchedProduct = null;
  let animFrameId = null;

  // Camera targets centered on active rack
  let currentCamX = RACK_CONFIGS[0].x;
  let targetCamX = RACK_CONFIGS[0].x;

  const PACKAGE_THEMES = [
    { bg: '#facc15', header: '#ca8a04', text: '#713f12', border: '#eab308' }, // Yellow (Slot 1)
    { bg: '#22c55e', header: '#15803d', text: '#052e16', border: '#16a34a' }, // Green (Slot 2)
    { bg: '#ef4444', header: '#b91c1c', text: '#450a0a', border: '#dc2626' }, // Red snack box
    { bg: '#3b82f6', header: '#1d4ed8', text: '#172554', border: '#2563eb' }, // Blue box
    { bg: '#a855f7', header: '#7e22ce', text: '#3b0764', border: '#9333ea' }, // Purple box
    { bg: '#f97316', header: '#c2410c', text: '#431407', border: '#ea580c' }, // Orange box
    { bg: '#14b8a6', header: '#0f766e', text: '#042f2e', border: '#0d9488' }  // Teal box
  ];

  function getRackProducts(rackCfg) {
    const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === rackCfg.id);
    if (!catDef) return [];
    
    const realProds = allProducts.filter(p => {
      const pCat = (p.category || '').toLowerCase();
      const cName = catDef.name.toLowerCase();
      const pShort = catDef.shortName.toLowerCase();
      return pCat.includes(cName) || pCat.includes(pShort) || (p.sku && p.sku.startsWith(catDef.prefix));
    });

    const combined = [...realProds];
    (catDef.catalog || []).forEach(catItem => {
      if (!combined.some(p => p.name.toLowerCase() === catItem.name.toLowerCase())) {
        combined.push({
          id: `demo-${catDef.prefix}-${combined.length + 1}`,
          sku: `${catDef.prefix}-${1000 + combined.length}`,
          name: catItem.name,
          category: catDef.name,
          sellingPrice: catItem.price,
          stock: catItem.stock !== undefined ? catItem.stock : 10,
          minStockAlert: 3,
          subcat: catItem.subcat
        });
      }
    });

    return combined;
  }

  // Get up to 6 products strictly belonging to a specific subcategory row
  function getShelfRowProducts(rackCfg, subcatName, rackProducts) {
    const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === rackCfg.id);
    const subLow = (subcatName || '').toLowerCase().trim();
    
    // First find matching products for this subcategory
    let matched = rackProducts.filter(p => {
      const pSub = (p.subcat || '').toLowerCase().trim();
      return pSub === subLow || pSub.includes(subLow) || subLow.includes(pSub);
    });

    // If catalog has explicit items, ensure they are included
    if (catDef && catDef.catalog) {
      catDef.catalog.filter(c => (c.subcat || '').toLowerCase().trim() === subLow).forEach(cItem => {
        if (!matched.some(m => m.name.toLowerCase() === cItem.name.toLowerCase())) {
          matched.push({
            id: `demo-${catDef.prefix}-${matched.length + 1}`,
            sku: `${catDef.prefix}-${1000 + matched.length}`,
            name: cItem.name,
            category: catDef.name,
            sellingPrice: cItem.price,
            stock: cItem.stock !== undefined ? cItem.stock : 10,
            minStockAlert: 3,
            subcat: cItem.subcat
          });
        }
      });
    }

    // Limit to exactly 6 slots per row
    return matched.slice(0, 6);
  }
  
  // Camera settings
  // 100% STRAIGHT FRONT EYE-LEVEL VIEW (pitch: 0.0, yaw: 0.0)
  const cam = {
    yaw: 0.0,
    pitch: 0.0, // 0.0 guarantees perfectly level, straight horizontal shelves!
    zoom: 1.0,
    panX: 0,
    panY: 0,
    targetYaw: 0.0,
    targetPitch: 0.0,
    targetZoom: 1.0,
    targetPanX: 0,
    targetPanY: 0,
    autoRotate: false
  };

  // ──────────────────────────────────────────────────────────
  // TRUE PINHOLE PERSPECTIVE TRANSFORMATION MATH
  // ──────────────────────────────────────────────────────────
  let width = 800;
  let height = 510;
  let dpr = window.devicePixelRatio || 1;

  function resize() {
    const rect = viewport.getBoundingClientRect();
    width = rect.width || 800;
    height = rect.height || 510;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    render();
  }

  const CAM_DIST = 27;   // Camera distance in front of shelf
  const CAM_EYE_Z = 6.4; // Camera eye-level (exact vertical center of rack)

  function project(x, y, z) {
    // 1. Position relative to camera eye
    const relX = x - currentCamX;
    const relY = y - (-CAM_DIST); // Distance into screen along camera gaze
    const relZ = z - CAM_EYE_Z;   // Height relative to eye-level

    // 2. Yaw rotation around vertical axis
    const cosY = Math.cos(cam.yaw);
    const sinY = Math.sin(cam.yaw);
    const x1 = relX * cosY - relY * sinY;
    const y1 = relX * sinY + relY * cosY;
    const z1 = relZ;

    // 3. Pitch rotation around horizontal axis
    const cosP = Math.cos(cam.pitch);
    const sinP = Math.sin(cam.pitch);
    const x2 = x1;
    const y2 = y1 * cosP - z1 * sinP; // depth forward along camera gaze
    const z2 = y1 * sinP + z1 * cosP; // height in camera view

    const depth = Math.max(1.0, y2);
    const fov = 710 * cam.zoom;

    // 4. Perspective projection:
    // Screen X: centered at width / 2
    // Screen Y: height / 2 - (z2 / depth) * fov (MINUS because canvas Y points downwards!)
    const sx = width / 2 + (x2 / depth) * fov + cam.panX;
    const sy = height / 2 - (z2 / depth) * fov + cam.panY;

    return { x: sx, y: sy, depth };
  }

  function shadeColor(hex, factor) {
    if (!hex || !hex.startsWith('#')) return hex || '#cbd5e1';
    const num = parseInt(hex.replace('#', ''), 16);
    let r = (num >> 16) + factor;
    let g = ((num >> 8) & 0x00ff) + factor;
    let b = (num & 0x0000ff) + factor;
    r = Math.min(255, Math.max(0, r));
    g = Math.min(255, Math.max(0, g));
    b = Math.min(255, Math.max(0, b));
    return `rgb(${r},${g},${b})`;
  }

  function createBoxFaces(x, y, z, w, d, h, baseColor, meta = {}) {
    const faces = [];
    const p = [
      [x,   y,   z],
      [x+w, y,   z],
      [x+w, y+d, z],
      [x,   y+d, z],
      [x,   y,   z+h],
      [x+w, y,   z+h],
      [x+w, y+d, z+h],
      [x,   y+d, z+h],
    ];

    const defs = [
      { name: 'top',    idx: [4, 5, 6, 7], light: 26 },
      { name: 'front',  idx: [0, 1, 5, 4], light: 5 },
      { name: 'right',  idx: [1, 2, 6, 5], light: -20 },
      { name: 'back',   idx: [2, 3, 7, 6], light: -35 },
      { name: 'left',   idx: [3, 0, 4, 7], light: 15 },
      { name: 'bottom', idx: [3, 2, 1, 0], light: -40 }
    ];

    defs.forEach(f => {
      const pts = f.idx.map(i => p[i]);
      faces.push({
        pts,
        color: baseColor.startsWith('#') ? shadeColor(baseColor, f.light) : baseColor,
        stroke: meta.stroke || '#00000015',
        strokeWidth: meta.strokeWidth || 0.6,
        meta: { ...meta, faceName: f.name }
      });
    });

    return faces;
  }

  let shelfSlots = [];
  let priceTagItems = [];

  // ──────────────────────────────────────────────────────────
  // BUILD SCENE GEOMETRY: SHOWROOM FLOOR + 4 CATEGORY RACKS
  // Layer 0: Ground Floor, Tiles, Safety Line, Contact Shadows
  // Layer 1: Rack Steel Base Pedestal, Backboard, Upright Posts
  // Layer 2: Shelf Decks, Compartment Wire Dividers
  // Layer 3: Retail Product Packages (Every Row & Slot!), Red Price Lips
  // Layer 4: Illuminated Category Billboard Header
  // ──────────────────────────────────────────────────────────
  function isDarkMode() {
    if (typeof document === 'undefined') return false;
    return document.documentElement.getAttribute('data-theme') === 'dark' ||
           document.documentElement.classList.contains('dark-theme') ||
           document.body?.classList.contains('dark-theme') ||
           (typeof localStorage !== 'undefined' && localStorage.getItem('tts_theme_mode') === 'dark');
  }

  function buildSceneGeometry() {
    const isDark = isDarkMode();
    const faces = [];
    shelfSlots = [];
    priceTagItems = [];

    const halfW = SHELF_WIDTH / 2;
    const shelfBackY = SHELF_DEPTH / 2;
    const shelfFrontY = -SHELF_DEPTH / 2;

    const floorMinX = -85;
    const floorMaxX = 85;
    // Ground floor strictly in front of the racks (never behind or above rack base)
    const floorFrontY = shelfFrontY - 8.0;
    const floorBackY = shelfFrontY + 0.1;

    // A. Clean Polished Showroom Floor Base Plate (Layer 0)
    faces.push({
      pts: [
        [floorMinX, floorFrontY, 0],
        [floorMaxX, floorFrontY, 0],
        [floorMaxX, floorBackY, 0],
        [floorMinX, floorBackY, 0]
      ],
      color: isDark ? '#080b14' : '#e2e8f0',
      stroke: isDark ? '#1a1f30' : '#cbd5e1',
      strokeWidth: 1.0,
      meta: { type: 'ground-base', layer: 0 }
    });

    // B. Floor Perspective Tiles (Layer 0)
    for (let ty = floorFrontY; ty < floorBackY; ty += 2.0) {
      for (let tx = floorMinX; tx < floorMaxX; tx += 4.5) {
        const isAlt = (Math.round((tx + 85) / 4.5) + Math.round((ty - floorFrontY) / 2.0)) % 2 === 0;
        faces.push({
          pts: [
            [tx,       ty,       0.01],
            [tx + 4.5, ty,       0.01],
            [tx + 4.5, ty + 2.0, 0.01],
            [tx,       ty + 2.0, 0.01]
          ],
          color: isDark
            ? (isAlt ? '#0d111d' : '#080c15')
            : (isAlt ? '#ffffff' : '#f8fafc'),
          stroke: isDark ? '#182032' : '#e2e8f0',
          strokeWidth: 0.5,
          meta: { type: 'ground-tile', layer: 0 }
        });
      }
    }

    // C. Bright Yellow Aisle Safety Line in front of racks (Layer 0)
    faces.push({
      pts: [
        [floorMinX, shelfFrontY - 1.8, 0.02],
        [floorMaxX, shelfFrontY - 1.8, 0.02],
        [floorMaxX, shelfFrontY - 1.4, 0.02],
        [floorMinX, shelfFrontY - 1.4, 0.02]
      ],
      color: isDark ? '#f59e0b' : '#facc15',
      stroke: isDark ? '#b45309' : '#ca8a04',
      strokeWidth: 0.8,
      meta: { type: 'ground-safety-line', layer: 0 }
    });

    // ────────────────────────────────────────────────────────
    // 2. RENDER THE 4 CATEGORY RACKS STANDING ON GROUND
    // ────────────────────────────────────────────────────────
    RACK_CONFIGS.forEach(rackCfg => {
      const rx = rackCfg.x;
      const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === rackCfg.id);
      const subcats = catDef ? catDef.subcategories : [];
      const rackProducts = getRackProducts(rackCfg);

      // Deep contact shadow directly under rack base (Layer 0)
      faces.push({
        pts: [
          [rx - halfW - 0.5, shelfFrontY - 0.2, 0.01],
          [rx + halfW + 0.5, shelfFrontY - 0.2, 0.01],
          [rx + halfW + 0.5, shelfBackY + 0.2,  0.01],
          [rx - halfW - 0.5, shelfBackY + 0.2,  0.01]
        ],
        color: isDark ? 'rgba(0, 0, 0, 0.75)' : '#94a3b844',
        stroke: null,
        meta: { type: 'rack-shadow', layer: 0 }
      });

      // Steel Base Pedestal resting ON GROUND (Layer 1)
      faces.push(...createBoxFaces(rx - halfW - 0.2, shelfFrontY - 0.1, 0, SHELF_WIDTH + 0.4, SHELF_DEPTH + 0.2, BASE_FEET_H, isDark ? '#0f172a' : '#334155', {
        type: 'rack-base-pedestal',
        layer: 1,
        stroke: '#1e293b',
        strokeWidth: 0.8
      }));

      // White Gondola Backing Pegboard (Layer 1)
      faces.push({
        pts: [
          [rx - halfW, shelfBackY, BASE_FEET_H],
          [rx + halfW, shelfBackY, BASE_FEET_H],
          [rx + halfW, shelfBackY, TOTAL_RACK_H],
          [rx - halfW, shelfBackY, TOTAL_RACK_H]
        ],
        color: isDark ? '#13111c' : '#f8fafc',
        stroke: isDark ? '#261f33' : '#cbd5e1',
        strokeWidth: 1.0,
        meta: { type: 'backboard', layer: 1, rackId: rackCfg.id }
      });

      // Upright Metal Posts (Left, Center, Right) (Layer 1)
      [-halfW, 0, halfW].forEach(px => {
        faces.push(...createBoxFaces(rx + px - 0.18, shelfBackY - 0.1, 0, 0.36, 0.3, TOTAL_RACK_H, isDark ? '#302940' : '#64748b', { type: 'post', layer: 1 }));
      });

      // Top Illuminated Category Billboard Sign Header (Layer 4)
      const headerColor = rackCfg.color;
      faces.push(...createBoxFaces(rx - halfW - 0.2, shelfFrontY - 0.12, TOTAL_RACK_H - 0.6, SHELF_WIDTH + 0.4, SHELF_DEPTH + 0.24, 0.62, headerColor, {
        type: 'rack-header',
        layer: 4,
        rackId: rackCfg.id,
        rackName: rackCfg.name,
        prefix: rackCfg.prefix
      }));

      // ──────────────────────────────────────────────────────
      // Render 6 Shelf Rows / Tiers (Tier 0 to Tier 5)
      // Row 1 at TOP, down to Row 6 at BOTTOM
      for (let t = 0; t < NUM_TIERS; t++) {
        const rowZ = BASE_FEET_H + t * TIER_HEIGHT;
        const rowIndex = NUM_TIERS - t; // Row 1 at TOP, Row 6 at BOTTOM!
        const shelfThick = 0.15;

        // Clean white metal shelf deck (Layer 2)
        faces.push(...createBoxFaces(rx - halfW, shelfFrontY, rowZ, SHELF_WIDTH, SHELF_DEPTH, shelfThick, isDark ? '#181524' : '#ffffff', {
          type: 'shelf-deck',
          layer: 2,
          rackId: rackCfg.id,
          tier: rowIndex,
          stroke: isDark ? '#362d47' : '#cbd5e1'
        }));

        // Iconic Red Shelf Edge Price Channel on front lip (Layer 3)
        const redLipH = 0.34;
        faces.push(...createBoxFaces(rx - halfW, shelfFrontY - 0.1, rowZ - 0.08, SHELF_WIDTH, 0.12, redLipH, '#dc2626', {
          type: 'red-price-channel',
          layer: 3,
          rackId: rackCfg.id,
          tier: rowIndex
        }));

        // Dedicated Subcategory for this Shelf Row
        const subcatIdx = (rowIndex - 1) % subcats.length;
        const subcatName = subcats[subcatIdx] || 'General';
        const rowProducts = getShelfRowProducts(rackCfg, subcatName, rackProducts);

        // ────────────────────────────────────────────────────
        // Render 6 Dedicated Product Slots across this shelf row!
        // ────────────────────────────────────────────────────
        for (let s = 0; s < SLOTS_PER_ROW; s++) {
          const slotX = rx - halfW + s * SLOT_WIDTH;
          const slotId = `${rackCfg.id}-r${rowIndex}-s${s}`;
          const isHovered = hoveredSlotId === slotId;

          // Transparent wire dividers between slots
          if (s > 0) {
            faces.push({
              pts: [
                [slotX, shelfFrontY + 0.1, rowZ + shelfThick],
                [slotX, shelfBackY - 0.1,  rowZ + shelfThick],
                [slotX, shelfBackY - 0.1,  rowZ + TIER_HEIGHT * 0.75],
                [slotX, shelfFrontY + 0.1, rowZ + TIER_HEIGHT * 0.75]
              ],
              color: '#94a3b822',
              stroke: '#cbd5e1',
              strokeWidth: 0.5,
              meta: { type: 'slot-divider', layer: 2 }
            });
          }

          const prod = rowProducts[s] || null;
          const isAssigned = prod !== null;
          const stock = isAssigned ? Number(prod.stock !== undefined ? prod.stock : 10) : 0;
          const isEmpty = !isAssigned;
          const isOutOfStock = isAssigned && stock === 0;

          const slotAvailW = SLOT_WIDTH - 0.4;
          const slotCenterLocalX = slotX + SLOT_WIDTH / 2;

          let isDimmed = false;
          let isHighlighted = false;

          if (activeFilter === 'instock' && (isEmpty || stock === 0)) isDimmed = true;
          if (activeFilter === 'low' && (isEmpty || !(stock > 0 && stock <= (prod?.minStockAlert || 3)))) isDimmed = true;
          if (activeFilter === 'critical' && (!isOutOfStock)) isDimmed = true;
          if (activeFilter === 'empty' && (!isEmpty)) isDimmed = true;

          if (activeFilter === 'empty' && isEmpty) isHighlighted = true;
          if (activeFilter === 'critical' && isOutOfStock) isHighlighted = true;
          if (activeFilter === 'low' && stock > 0 && stock <= (prod?.minStockAlert || 3)) isHighlighted = true;
          if (activeFilter === 'instock' && stock > (prod?.minStockAlert || 3)) isHighlighted = true;

          const isSearchMatch = searchedProduct && prod && prod.id === searchedProduct.id;

          // 1. EMPTY SLOT: Clean empty shelf deck
          if (isEmpty) {
            faces.push({
              pts: [
                [slotX + 0.18, shelfFrontY + 0.18, rowZ + shelfThick + 0.01],
                [slotX + SLOT_WIDTH - 0.18, shelfFrontY + 0.18, rowZ + shelfThick + 0.01],
                [slotX + SLOT_WIDTH - 0.18, shelfBackY - 0.18, rowZ + shelfThick + 0.01],
                [slotX + 0.18, shelfBackY - 0.18, rowZ + shelfThick + 0.01]
              ],
              color: isHovered || isHighlighted ? '#e0f2fe' : (isDimmed ? '#f8fafc11' : '#f1f5f955'),
              stroke: isHovered || isHighlighted ? '#0284c7' : '#cbd5e1',
              strokeWidth: isHovered || isHighlighted ? 1.5 : 0.6,
              meta: { type: 'empty-slot-mat', layer: 2, slotId, isEmpty: true }
            });

            shelfSlots.push({
              slotId,
              rackId: rackCfg.id,
              rackName: rackCfg.name,
              rowIndex,
              slotIndex: s,
              subcatName,
              prod: null,
              prodName: 'Available Slot',
              stock: 0,
              isEmpty: true,
              isOutOfStock: false,
              x: slotCenterLocalX,
              y: shelfFrontY + 0.6,
              z: rowZ + shelfThick + 0.7,
              isSearchMatch: false
            });

            priceTagItems.push({
              x: slotCenterLocalX,
              y: shelfFrontY - 0.12,
              z: rowZ + 0.05,
              isEmpty: true,
              isOutOfStock: false,
              subcatName,
              rowIndex,
              slotIndex: s,
              slotId,
              isHovered,
              isHighlighted
            });
            continue;
          }

          // 2. OUT OF STOCK: Empty shelf space with red sold out outline
          if (isOutOfStock) {
            faces.push({
              pts: [
                [slotX + 0.18, shelfFrontY + 0.18, rowZ + shelfThick + 0.01],
                [slotX + SLOT_WIDTH - 0.18, shelfFrontY + 0.18, rowZ + shelfThick + 0.01],
                [slotX + SLOT_WIDTH - 0.18, shelfBackY - 0.18, rowZ + shelfThick + 0.01],
                [slotX + 0.18, shelfBackY - 0.18, rowZ + shelfThick + 0.01]
              ],
              color: isHovered || isHighlighted ? '#fee2e2' : (isDimmed ? '#fef2f211' : '#fef2f255'),
              stroke: isHovered || isHighlighted ? '#dc2626' : '#fca5a5',
              strokeWidth: isHovered || isHighlighted ? 1.8 : 0.8,
              meta: { type: 'out-of-stock-mat', layer: 2, slotId, isOutOfStock: true }
            });

            shelfSlots.push({
              slotId,
              rackId: rackCfg.id,
              rackName: rackCfg.name,
              rowIndex,
              slotIndex: s,
              subcatName,
              prod,
              prodName: prod.name,
              stock: 0,
              isEmpty: false,
              isOutOfStock: true,
              x: slotCenterLocalX,
              y: shelfFrontY + 0.6,
              z: rowZ + shelfThick + 0.7,
              isSearchMatch
            });

            priceTagItems.push({
              x: slotCenterLocalX,
              y: shelfFrontY - 0.12,
              z: rowZ + 0.05,
              prod,
              prodName: prod.name,
              subcatName,
              price: prod.sellingPrice || 1500,
              stock: 0,
              isEmpty: false,
              isOutOfStock: true,
              isSearchMatch,
              isHovered,
              isHighlighted,
              rowIndex,
              slotIndex: s,
              slotId
            });
            continue;
          }

          // 3. IN STOCK: Real Physical Product standing on the shelf deck!
          // (NO colorful cardboard block in the background!)
          faces.push({
            pts: [
              [slotX + 0.3, shelfFrontY + 0.3, rowZ + shelfThick],
              [slotX + SLOT_WIDTH - 0.3, shelfFrontY + 0.3, rowZ + shelfThick],
              [slotX + SLOT_WIDTH - 0.3, shelfFrontY + 0.3, rowZ + shelfThick + 1.45],
              [slotX + 0.3, shelfFrontY + 0.3, rowZ + shelfThick + 1.45]
            ],
            color: 'transparent',
            stroke: null,
            meta: {
              slotId,
              rackId: rackCfg.id,
              rackName: rackCfg.name,
              rowIndex,
              slotIndex: s,
              subcatName,
              prod,
              prodName: prod.name,
              stock,
              isDimmed,
              isHighlighted,
              isSearchMatch,
              isHovered,
              type: 'physical-product',
              layer: 3
            }
          });

          // Slot record for hit testing
          shelfSlots.push({
            slotId,
            rackId: rackCfg.id,
            rackName: rackCfg.name,
            rowIndex,
            slotIndex: s,
            subcatName,
            prod,
            prodName: prod.name,
            stock,
            isEmpty: false,
            isOutOfStock: false,
            x: slotCenterLocalX,
            y: shelfFrontY + 0.6,
            z: rowZ + shelfThick + 0.7,
            isSearchMatch
          });

          // Stock-aware clean price tag on red lip
          priceTagItems.push({
            x: slotCenterLocalX,
            y: shelfFrontY - 0.12,
            z: rowZ + 0.05,
            prod,
            prodName: prod.name,
            subcatName,
            price: prod.sellingPrice || 1500,
            stock,
            isEmpty: false,
            isOutOfStock: false,
            isSearchMatch,
            isHovered,
            isHighlighted,
            rowIndex,
            slotIndex: s,
            slotId
          });
        }
      }
    });

    return faces;
  }

  // ──────────────────────────────────────────────────────────
  // RENDER PIPELINE: GUARANTEED LAYER SORTING + DEPTH
  // ──────────────────────────────────────────────────────────
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);

    const isDark = isDarkMode();
    if (isDark) {
      // ══════════════════════════════════════════════════════════════
      // NATURAL PHOTOGRAPHIC TWILIGHT & REAL SUNSET HORIZON SKY
      // Continuous Rayleigh-to-Mie atmospheric scattering down to the true floor horizon
      // ══════════════════════════════════════════════════════════════
      const horizonProj = project(currentCamX, (-SHELF_DEPTH / 2) + 0.1, 0);
      const horizonY = Math.max(height * 0.72, Math.min(height * 0.96, horizonProj.y));

      // Ground base beneath horizon so sky never clamps or bleeds below floor
      ctx.fillStyle = '#080b14';
      ctx.fillRect(0, 0, width, height);

      // 1. Natural Twilight Sky Gradient (Zenith Night Indigo -> Blue Hour Slate -> Dusty Rose -> Warm Sunset Coral -> Pale Champagne Horizon)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0.00, '#060913'); // deep zenith midnight
      skyGrad.addColorStop(0.16, '#0b1326'); // upper night navy
      skyGrad.addColorStop(0.32, '#15223f'); // blue-hour Prussian twilight
      skyGrad.addColorStop(0.48, '#263050'); // atmospheric indigo-slate
      skyGrad.addColorStop(0.62, '#433856'); // muted ozone twilight mauve
      skyGrad.addColorStop(0.74, '#6b4557'); // dusty rose-plum dusk
      skyGrad.addColorStop(0.84, '#985751'); // natural muted terracotta-sienna
      skyGrad.addColorStop(0.92, '#c37453'); // warm natural sunset coral-copper
      skyGrad.addColorStop(0.97, '#dc9b68'); // soft golden-apricot horizon mist
      skyGrad.addColorStop(1.00, '#ecd29c'); // warm pale champagne horizon glow
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY + 2);

      // Clip atmospheric sky elements cleanly to the horizon plane
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, horizonY + 1);
      ctx.clip();

      // 2. Subtle Early-Twilight Pinpoint Stars in Upper Zenith
      const starSeeds = [
        [0.08, 0.07, 0.9, 0.34], [0.17, 0.14, 0.7, 0.22], [0.26, 0.05, 1.0, 0.38],
        [0.35, 0.19, 0.7, 0.18], [0.44, 0.09, 0.85, 0.30], [0.53, 0.15, 0.7, 0.20],
        [0.64, 0.06, 1.05, 0.36], [0.73, 0.17, 0.75, 0.21], [0.83, 0.08, 0.9, 0.32],
        [0.92, 0.13, 0.75, 0.24], [0.22, 0.24, 0.65, 0.14], [0.78, 0.23, 0.65, 0.15]
      ];
      for (let i = 0; i < starSeeds.length; i++) {
        const st = starSeeds[i];
        const sx = ((st[0] * width - currentCamX * 0.7) % width + width) % width;
        const sy = st[1] * horizonY;
        ctx.fillStyle = `rgba(226, 236, 255, ${st[3]})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st[2], 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Wide Horizontal Mie Atmospheric Sunset Glow Along the Horizon
      const sunX = (width * 0.46) - (currentCamX * 3.2);
      const sunR = Math.max(26, Math.min(width, height) * 0.065);
      const sunY = horizonY - sunR * 0.18;

      ctx.save();
      ctx.translate(sunX, horizonY);
      ctx.scale(2.5, 0.82);
      const wideGlow = ctx.createRadialGradient(0, 0, sunR * 0.1, 0, 0, sunR * 4.4);
      wideGlow.addColorStop(0.00, 'rgba(255, 236, 198, 0.42)');
      wideGlow.addColorStop(0.24, 'rgba(236, 168, 110, 0.26)');
      wideGlow.addColorStop(0.52, 'rgba(190, 104, 84, 0.14)');
      wideGlow.addColorStop(0.78, 'rgba(107, 68, 92, 0.05)');
      wideGlow.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = wideGlow;
      ctx.beginPath();
      ctx.arc(0, 0, sunR * 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4. Soft Setting Sun Disc Dipping Below the Horizon
      const sunDisc = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
      sunDisc.addColorStop(0.00, 'rgba(255, 252, 242, 0.96)');
      sunDisc.addColorStop(0.32, 'rgba(252, 226, 178, 0.84)');
      sunDisc.addColorStop(0.68, 'rgba(235, 154, 98, 0.42)');
      sunDisc.addColorStop(1.00, 'rgba(205, 112, 80, 0)');
      ctx.fillStyle = sunDisc;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // 5. Soft Feathered Dusk Cloud Wisps (Backlit Slate-Plum with Warm Underlit Edges)
      const cloudBands = [
        { rx: 0.22, ry: 0.56, rw: 0.24, rh: 0.022, alpha: 0.26, warm: 0.10 },
        { rx: 0.54, ry: 0.66, rw: 0.30, rh: 0.020, alpha: 0.24, warm: 0.13 },
        { rx: 0.82, ry: 0.60, rw: 0.22, rh: 0.018, alpha: 0.22, warm: 0.09 },
        { rx: 0.36, ry: 0.77, rw: 0.28, rh: 0.016, alpha: 0.22, warm: 0.15 },
        { rx: 0.70, ry: 0.81, rw: 0.25, rh: 0.015, alpha: 0.20, warm: 0.12 }
      ];
      for (let i = 0; i < cloudBands.length; i++) {
        const cb = cloudBands[i];
        const cx = ((cb.rx * width - currentCamX * 1.6) % (width * 1.3) + (width * 1.3)) % (width * 1.3) - width * 0.15;
        const cy = cb.ry * horizonY;
        const cw = Math.max(90, cb.rw * width);
        const ch = Math.max(6, cb.rh * horizonY);

        // Warm sunset under-rim
        ctx.save();
        ctx.translate(cx, cy + ch * 0.38);
        ctx.scale(1, ch / cw);
        const rimGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, cw);
        rimGrad.addColorStop(0, `rgba(242, 178, 124, ${cb.warm})`);
        rimGrad.addColorStop(0.6, `rgba(210, 122, 88, ${cb.warm * 0.45})`);
        rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(0, 0, cw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Soft twilight cloud body
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ch / cw);
        const cloudGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, cw);
        cloudGrad.addColorStop(0, `rgba(34, 31, 52, ${cb.alpha})`);
        cloudGrad.addColorStop(0.55, `rgba(48, 38, 60, ${cb.alpha * 0.55})`);
        cloudGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cloudGrad;
        ctx.beginPath();
        ctx.arc(0, 0, cw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Subtle Distant Horizon Hills Silhouette & Atmospheric Horizon Mist
      const mistGrad = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 2);
      mistGrad.addColorStop(0, 'rgba(236, 206, 156, 0)');
      mistGrad.addColorStop(0.75, 'rgba(232, 184, 132, 0.14)');
      mistGrad.addColorStop(1, 'rgba(18, 22, 38, 0.42)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, horizonY - 26, width, 28);

      ctx.fillStyle = 'rgba(12, 16, 30, 0.92)';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 2);
      const hillStep = 24;
      for (let hx = 0; hx <= width + hillStep; hx += hillStep) {
        const worldHx = hx + currentCamX * 1.9;
        const h1 = Math.sin(worldHx * 0.0085) * 4.5;
        const h2 = Math.cos(worldHx * 0.021) * 2.2;
        const ridgeY = horizonY - (6.5 + h1 + h2);
        ctx.lineTo(hx, ridgeY);
      }
      ctx.lineTo(width + hillStep, horizonY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    } else {
      // Soft showroom daylight gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#f8fafc');
      bgGrad.addColorStop(0.7, '#f1f5f9');
      bgGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    }

    const faces = buildSceneGeometry();

    const projectedFaces = [];
    faces.forEach(f => {
      let sumDepth = 0;
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      const poly = [];

      for (let i = 0; i < f.pts.length; i++) {
        const pt = project(f.pts[i][0], f.pts[i][1], f.pts[i][2]);
        poly.push(pt);
        sumDepth += pt.depth;
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }

      const avgDepth = sumDepth / f.pts.length;

      projectedFaces.push({
        ...f,
        poly,
        avgDepth,
        bbox: { minX, maxX, minY, maxY }
      });
    });

    // Two-level Sort:
    // 1. Primary sort: Render Layer (Layer 0=Ground/Shadow first, 1=Rack Base/Back/Posts, 2=Shelves, 3=Boxes & Red Lips, 4=Header Billboard)
    // 2. Secondary sort: Depth within layer (Farther faces first)
    projectedFaces.sort((a, b) => {
      const layerA = a.meta && a.meta.layer !== undefined ? a.meta.layer : 2;
      const layerB = b.meta && b.meta.layer !== undefined ? b.meta.layer : 2;
      if (layerA !== layerB) {
        return layerA - layerB; // Layer 0 rendered before Layer 1, etc.
      }
      return b.avgDepth - a.avgDepth;
    });

    // Draw all faces
    projectedFaces.forEach(f => {
      ctx.beginPath();
      ctx.moveTo(f.poly[0].x, f.poly[0].y);
      for (let i = 1; i < f.poly.length; i++) {
        ctx.lineTo(f.poly[i].x, f.poly[i].y);
      }
      ctx.closePath();

      ctx.fillStyle = f.color;
      ctx.fill();

      if (f.stroke) {
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = f.strokeWidth || 0.6;
        ctx.stroke();
      }

      // Real Physical Equipment standing on the shelf deck (NO colorful background box!)
      if (f.meta.type === 'physical-product' && f.poly.length >= 4) {
        drawPhysicalProductUnit(f);
      }

      // Billboard Text on top of Rack Header
      if (f.meta.type === 'rack-header' && f.meta.faceName === 'front' && f.poly.length >= 4) {
        drawRackHeaderBillboard(f);
      }
    });

    // Evening floor specular sunset reflection strictly on showroom tiles below horizon
    if (isDark) {
      const horizonProj = project(currentCamX, (-SHELF_DEPTH / 2) + 0.1, 0);
      const horizonY = Math.max(height * 0.72, Math.min(height * 0.96, horizonProj.y));
      const sunX = (width * 0.46) - (currentCamX * 3.2);
      const floorReflectY = Math.min(height - 4, horizonY + (height - horizonY) * 0.25);
      const floorReflect = ctx.createRadialGradient(sunX, floorReflectY, 8, sunX, floorReflectY, width * 0.36);
      floorReflect.addColorStop(0, 'rgba(236, 196, 142, 0.12)');
      floorReflect.addColorStop(0.38, 'rgba(198, 118, 84, 0.06)');
      floorReflect.addColorStop(0.72, 'rgba(107, 69, 87, 0.025)');
      floorReflect.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = floorReflect;
      ctx.fillRect(0, horizonY, width, Math.max(0, height - horizonY));
    }

    // Draw Barcode Price Tags on Red Lip
    if (showPriceTags) {
      drawShelfPriceTags();
    }

    // Draw 3D Floating Stock Badges
    if (showStockBadges) {
      drawShelfStockBadges();
    }

    ctx.restore();
  }

  // ──────────────────────────────────────────────────────────
  // REALISTIC 3D PRODUCT ILLUSTRATION RENDERER
  // Renders authentic physical retail products (CCTV Cameras, NVR/DVRs, HDDs, Laptops)
  // ──────────────────────────────────────────────────────────
  function drawPhysicalProductUnit(face) {
    const poly = face.poly;
    const cx = (poly[0].x + poly[1].x + poly[2].x + poly[3].x) / 4;
    const cy = (poly[0].y + poly[1].y + poly[2].y + poly[3].y) / 4;
    const pw = Math.abs(poly[1].x - poly[0].x) || 28;
    const ph = Math.abs(poly[2].y - poly[1].y) || 28;

    if (pw < 8 || ph < 10) return;

    ctx.save();
    const pName = face.meta.prodName || '';
    const subcat = face.meta.subcatName || '';
    const rackId = face.meta.rackId || '';
    const stock = face.meta.stock !== undefined ? face.meta.stock : 10;
    const isHovered = face.meta.isHovered;
    const isSearchMatch = face.meta.isSearchMatch;

    // Contact shadow directly beneath the equipment on the clean white shelf deck
    const shelfDeckY = Math.max(poly[0].y, poly[1].y);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, shelfDeckY - 1, pw * 0.42, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hover / Search glow ring on the shelf deck
    if (isHovered || isSearchMatch) {
      ctx.strokeStyle = isSearchMatch ? '#38bdf8' : '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, shelfDeckY - 1, pw * 0.44, 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const pCatLower = (rackId + ' ' + subcat + ' ' + pName).toLowerCase();
    const prodCenterY = cy + ph * 0.05;

    // Multiple physical facings if stock > 2, showing actual warehouse inventory on the shelf!
    const showMultiFacings = stock > 2;

    // 1. CCTV Bullet Cameras (Outdoor, Bullet, 4K, ColorVu)
    if (pCatLower.includes('bullet') || (rackId === 'cat-cctv' && subcat.includes('Bullet'))) {
      if (showMultiFacings) {
        drawCCTVBullet(cx - pw * 0.18, prodCenterY, pw * 0.72, ph * 0.85);
        drawCCTVBullet(cx + pw * 0.18, prodCenterY, pw * 0.72, ph * 0.85);
      } else {
        drawCCTVBullet(cx, prodCenterY, pw * 0.82, ph * 0.95);
      }
    }
    // 2. CCTV Dome & PTZ Cameras (Dome, Eyeball, PTZ, Fisheye)
    else if (pCatLower.includes('dome') || pCatLower.includes('ptz') || pCatLower.includes('fisheye') || (rackId === 'cat-cctv' && subcat.includes('Dome'))) {
      if (showMultiFacings) {
        drawCCTVDome(cx - pw * 0.18, prodCenterY, pw * 0.75, ph * 0.85);
        drawCCTVDome(cx + pw * 0.18, prodCenterY, pw * 0.75, ph * 0.85);
      } else {
        drawCCTVDome(cx, prodCenterY, pw * 0.85, ph * 0.95);
      }
    }
    // 3. Network Video Recorders (NVR) & Digital Video Recorders (DVR)
    else if (pCatLower.includes('nvr') || pCatLower.includes('dvr') || pCatLower.includes('recorder') || (rackId === 'cat-cctv' && subcat.includes('Recorder'))) {
      if (showMultiFacings) {
        // Stack of 2 NVR consoles on the shelf
        drawRecorderUnit(cx, prodCenterY - ph * 0.12, pw * 0.85, ph * 0.75);
        drawRecorderUnit(cx, prodCenterY + ph * 0.12, pw * 0.85, ph * 0.75);
      } else {
        drawRecorderUnit(cx, prodCenterY, pw * 0.9, ph * 0.85);
      }
    }
    // 4. Surveillance Hard Drives (WD Purple / SkyHawk HDD)
    else if (pCatLower.includes('hdd') || pCatLower.includes('hard drive') || pCatLower.includes('purple') || (rackId === 'cat-cctv' && subcat.includes('Hard Drive'))) {
      if (showMultiFacings) {
        drawHardDrive(cx - pw * 0.16, prodCenterY, pw * 0.68, ph * 0.85, pName);
        drawHardDrive(cx + pw * 0.16, prodCenterY, pw * 0.68, ph * 0.85, pName);
      } else {
        drawHardDrive(cx, prodCenterY, pw * 0.75, ph * 0.92, pName);
      }
    }
    // 5. Centralized CCTV Power Supplies & Adapters
    else if (pCatLower.includes('power') || pCatLower.includes('adapter') || pCatLower.includes('injector') || pCatLower.includes('ups') || (rackId === 'cat-cctv' && subcat.includes('Power'))) {
      drawPowerBox(cx, prodCenterY, pw * 0.82, ph * 0.85, pName);
    }
    // 6. Cables, Connectors & Video Baluns
    else if (pCatLower.includes('cable') || pCatLower.includes('coax') || pCatLower.includes('balun') || pCatLower.includes('bnc') || pCatLower.includes('connector') || (rackId === 'cat-cctv' && subcat.includes('Cables'))) {
      drawCablingSpool(cx, prodCenterY, pw * 0.8, ph * 0.85, pName);
    }
    // 7. Laptops & Computers
    else if (rackId === 'cat-laptops' || pCatLower.includes('laptop') || pCatLower.includes('notebook')) {
      if (pCatLower.includes('desktop') || pCatLower.includes('tower') || pCatLower.includes('workstation')) {
        drawDesktopPC(cx, prodCenterY, pw * 0.75, ph * 0.88);
      } else if (pCatLower.includes('screen') || pCatLower.includes('monitor') || pCatLower.includes('display')) {
        drawMonitorScreen(cx, prodCenterY, pw * 0.85, ph * 0.85);
      } else {
        drawLaptopComputer(cx, prodCenterY, pw * 0.82, ph * 0.85);
      }
    }
    // 8. Office Machines & Hardware
    else if (rackId === 'cat-machines') {
      if (pCatLower.includes('scanner')) {
        drawBarcodeScanner(cx, prodCenterY, pw * 0.75, ph * 0.85);
      } else if (pCatLower.includes('fingerprint') || pCatLower.includes('attendance') || pCatLower.includes('face')) {
        drawAttendanceTerminal(cx, prodCenterY, pw * 0.78, ph * 0.85);
      } else if (pCatLower.includes('currency') || pCatLower.includes('counter') || pCatLower.includes('note')) {
        drawCurrencyCounter(cx, prodCenterY, pw * 0.82, ph * 0.85);
      } else if (pCatLower.includes('drawer')) {
        drawCashDrawer(cx, prodCenterY, pw * 0.85, ph * 0.75);
      } else {
        drawPOSPrinter(cx, prodCenterY, pw * 0.75, ph * 0.85);
      }
    }
    // 9. Networking & Accessories
    else {
      if (pCatLower.includes('switch') || pCatLower.includes('hub')) {
        drawNetworkSwitch(cx, prodCenterY, pw * 0.85, ph * 0.75);
      } else if (pCatLower.includes('cable') || pCatLower.includes('drum')) {
        drawCablingSpool(cx, prodCenterY, pw * 0.8, ph * 0.85, pName);
      } else {
        drawWirelessRouter(cx, prodCenterY, pw * 0.8, ph * 0.82);
      }
    }

    ctx.restore();
  }

  function drawCCTVBullet(cx, cy, pw, ph) {
    const camW = pw * 0.62;
    const camH = ph * 0.28;
    const leftX = cx - camW * 0.45;
    const topY = cy - camH * 0.45;

    ctx.save();
    // Swivel wall mount bracket (Rear left)
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.rect(leftX - 3, cy - 2, 3, 4);
    ctx.fill();

    // Dark Sunshield Visor (Top hood)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(leftX + 2, topY - 1);
    ctx.lineTo(leftX + camW + 2, topY - 1);
    ctx.lineTo(leftX + camW + 3, topY + 2);
    ctx.lineTo(leftX + 2, topY + 2);
    ctx.closePath();
    ctx.fill();

    // Metallic Camera Body with cylindrical shading
    const bodyGrad = ctx.createLinearGradient(leftX, topY, leftX, topY + camH);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.35, '#f8fafc');
    bodyGrad.addColorStop(0.75, '#cbd5e1');
    bodyGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.rect(leftX, topY + 1, camW, camH);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Forward Lens Face Cone
    const lensR = camH * 0.45;
    const lensCx = leftX + camW - 1;
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.ellipse(lensCx, cy + 1, lensR * 0.7, lensR, 0, 0, Math.PI * 2);
    ctx.fill();

    // Blue Optical Glass Reflection & IR Ring
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(lensCx, cy + 1, lensR * 0.38, lensR * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Central Pupil
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(lensCx, cy + 1, lensR * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Status LED dot
    ctx.fillStyle = '#ef4444'; // Red recording LED
    ctx.beginPath();
    ctx.arc(leftX + 4, cy - 2, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. REALISTIC 3D CCTV DOME CAMERA
  function drawCCTVDome(cx, cy, pw, ph) {
    const domeR = Math.min(pw * 0.36, ph * 0.3);
    ctx.save();
    
    // Circular Ceiling Base Plate
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy - domeR * 0.35, domeR * 1.15, domeR * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dark Glossy Tinted Dome Hemisphere
    const domeGrad = ctx.createRadialGradient(cx - domeR * 0.3, cy - domeR * 0.2, 1, cx, cy, domeR);
    domeGrad.addColorStop(0, '#334155');
    domeGrad.addColorStop(0.6, '#0f172a');
    domeGrad.addColorStop(1, '#020617');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - domeR * 0.2, domeR, 0, Math.PI);
    ctx.fill();

    // Eyeball Camera Lens Eye inside dome
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(cx, cy + domeR * 0.32, domeR * 0.32, 0, Math.PI * 2);
    ctx.fill();

    // Specular Glare Reflection on Glass Dome
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(cx - domeR * 0.25, cy + domeR * 0.1, domeR * 0.55, Math.PI * 0.75, Math.PI * 1.15);
    ctx.stroke();
    ctx.restore();
  }

  // 3. REALISTIC 3D NVR / DVR RACK RECORDER CONSOLE
  function drawRecorderUnit(cx, cy, pw, ph) {
    const unitW = pw * 0.78;
    const unitH = ph * 0.24;
    const x = cx - unitW / 2;
    const y = cy - unitH / 2;

    ctx.save();
    // 1U Matte Black Console Body
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(x, y, unitW, unitH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x, y, unitW, unitH);

    // Front Brushed Faceplate Strip
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 1, y + 1, unitW - 2, unitH * 0.6);

    // Status LED Lights: Green (Pwr), Amber (HDD), Blue (Net)
    const ledY = y + unitH * 0.35;
    ctx.fillStyle = '#22c55e'; // Green Power LED
    ctx.fillRect(x + 3, ledY, 1.5, 1.5);
    ctx.fillStyle = '#f59e0b'; // Amber HDD LED
    ctx.fillRect(x + 6, ledY, 1.5, 1.5);
    ctx.fillStyle = '#38bdf8'; // Blue Link LED
    ctx.fillRect(x + 9, ledY, 1.5, 1.5);

    // Silkscreen "4K NVR"
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 4px sans-serif';
    ctx.fillText('4K PoE', x + unitW - 9, ledY + 1.5);

    // Cooling Vent Slots
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.5;
    for (let vx = x + unitW * 0.4; vx < x + unitW * 0.65; vx += 2) {
      ctx.beginPath();
      ctx.moveTo(vx, y + unitH * 0.72);
      ctx.lineTo(vx, y + unitH * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. REALISTIC 3D SURVEILLANCE HARD DRIVE (HDD)
  function drawHardDrive(cx, cy, pw, ph, pName) {
    const hddW = pw * 0.68;
    const hddH = ph * 0.44;
    const x = cx - hddW / 2;
    const y = cy - hddH / 2;

    ctx.save();
    // Silver Metallic Hard Drive Chassis
    const hddGrad = ctx.createLinearGradient(x, y, x + hddW, y + hddH);
    hddGrad.addColorStop(0, '#f1f5f9');
    hddGrad.addColorStop(0.5, '#cbd5e1');
    hddGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = hddGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, hddW, hddH, 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.6;
    ctx.stroke();

    // Top Brand Label Sticker (WD Purple / Seagate SkyHawk)
    const isPurple = pName.toLowerCase().includes('purple');
    ctx.fillStyle = isPurple ? '#581c87' : '#0369a1';
    ctx.fillRect(x + 2, y + 2, hddW - 4, hddH * 0.38);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 4.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isPurple ? 'PURPLE PRO' : 'SURVEILLANCE', cx, y + hddH * 0.2);

    // Circular Spindle Motor Platter Disk
    const spindleY = y + hddH * 0.68;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(cx, spindleY, hddW * 0.24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, spindleY, hddW * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. REALISTIC 3D LAPTOP & WORKSTATION
  function drawLaptopComputer(cx, cy, pw, ph) {
    const lapW = pw * 0.72;
    const lapH = ph * 0.42;
    const x = cx - lapW / 2;
    const y = cy - lapH / 2;

    ctx.save();
    // Upright Metallic Display Lid
    const screenH = lapH * 0.6;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x + 2, y, lapW - 4, screenH, [2, 2, 0, 0]);
    ctx.fill();

    // Glowing Desktop Wallpaper Display
    const dispGrad = ctx.createLinearGradient(x + 4, y + 2, x + lapW - 4, y + screenH - 2);
    dispGrad.addColorStop(0, '#0284c7');
    dispGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = dispGrad;
    ctx.fillRect(x + 3.5, y + 1.5, lapW - 7, screenH - 3);

    // Keyboard Base Deck (Angled perspective)
    const baseH = lapH * 0.4;
    const baseY = y + screenH;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(x + 2, baseY);
    ctx.lineTo(x + lapW - 2, baseY);
    ctx.lineTo(x + lapW, baseY + baseH);
    ctx.lineTo(x, baseY + baseH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Mini Keyboard Grid & Trackpad
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 3, baseY + 1, lapW - 6, baseH * 0.55);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - 3, baseY + baseH * 0.65, 6, baseH * 0.28);
    ctx.restore();
  }

  // 6. REALISTIC 3D OFFICE MACHINE / PRINTER
  function drawOfficeMachine(cx, cy, pw, ph) {
    const machW = pw * 0.7;
    const machH = ph * 0.4;
    const x = cx - machW / 2;
    const y = cy - machH / 2;

    ctx.save();
    // White / Grey Machine Chassis
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, machW, machH);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x, y, machW, machH);

    // Top Scanner Glass Platen
    ctx.fillStyle = '#38bdf844';
    ctx.fillRect(x + 2, y + 1, machW - 4, machH * 0.25);

    // Output Paper Tray & Paper Sheet
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 2, y + machH * 0.4, machW - 4, machH * 0.45);
    ctx.fillStyle = '#ffffff'; // White printed paper sheet
    ctx.fillRect(x + 4, y + machH * 0.48, machW - 8, machH * 0.3);

    // LCD Screen
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x + machW - 6, y + 2, 4, 3);
    ctx.restore();
  }

  // 7. REALISTIC 3D NETWORKING HUB / ROUTER
  function drawNetworkingHub(cx, cy, pw, ph) {
    const hubW = pw * 0.72;
    const hubH = ph * 0.26;
    const x = cx - hubW / 2;
    const y = cy - hubH / 2;

    ctx.save();
    // Dual Antennas (Left and right angled upward)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x - 2, y - ph * 0.25);
    ctx.moveTo(x + hubW - 2, y);
    ctx.lineTo(x + hubW + 2, y - ph * 0.25);
    ctx.stroke();

    // Black Router / Switch Chassis
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x, y, hubW, hubH, 2);
    ctx.fill();

    // Row of 5 Green Ethernet Link Status LEDs
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 3 + i * 2.8, y + hubH * 0.4, 1.2, 1.2);
    }
    ctx.restore();
  }

  
  // Additional Realistic Physical Showroom Hardware Drawing Functions

  // A. Centralized Power Supply Box & Adapters
  function drawPowerBox(cx, cy, pw, ph, pName) {
    const boxW = pw * 0.65;
    const boxH = ph * 0.55;
    const x = cx - boxW / 2;
    const y = cy - boxH / 2;
    ctx.save();
    // Metal enclosure
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, boxW, boxH);
    // Keylock
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(x + boxW - 5, cy, 2, 0, Math.PI * 2);
    ctx.fill();
    // Ventilation louvers
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.6;
    for (let ly = y + 4; ly < y + boxH - 6; ly += 3) {
      ctx.beginPath();
      ctx.moveTo(x + 4, ly);
      ctx.lineTo(x + boxW - 10, ly);
      ctx.stroke();
    }
    // Status LEDs
    ctx.fillStyle = '#22c55e'; // Green OK
    ctx.fillRect(x + 4, y + boxH - 4, 2, 2);
    ctx.fillStyle = '#ef4444'; // Red Fuse
    ctx.fillRect(x + 8, y + boxH - 4, 2, 2);
    ctx.restore();
  }

  // B. Cable Spool / Drum
  function drawCablingSpool(cx, cy, pw, ph, pName) {
    const spoolR = Math.min(pw * 0.38, ph * 0.42);
    ctx.save();
    // Outer wooden/plastic flange
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(cx, cy, spoolR, spoolR * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wound Cable Coil
    ctx.fillStyle = pName.toLowerCase().includes('cat6') ? '#2563eb' : '#0f172a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, spoolR * 0.78, spoolR * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Center Core
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(cx, cy, spoolR * 0.28, spoolR * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // C. Desktop Workstation Tower
  function drawDesktopPC(cx, cy, pw, ph) {
    const pcW = pw * 0.55;
    const pcH = ph * 0.75;
    const x = cx - pcW / 2;
    const y = cy - pcH / 2;
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x, y, pcW, pcH, 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // RGB strip
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + pcW * 0.75, y + 4);
    ctx.lineTo(x + pcW * 0.75, y + pcH - 4);
    ctx.stroke();
    // Power button
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(x + 4, y + 4, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // D. Frameless IPS Monitor
  function drawMonitorScreen(cx, cy, pw, ph) {
    const monW = pw * 0.82;
    const monH = ph * 0.52;
    const x = cx - monW / 2;
    const y = cy - monH * 0.65;
    ctx.save();
    // Bezel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, monW, monH);
    // Display screen
    const scrGrad = ctx.createLinearGradient(x + 1, y + 1, x + monW, y + monH);
    scrGrad.addColorStop(0, '#0284c7');
    scrGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = scrGrad;
    ctx.fillRect(x + 1.5, y + 1.5, monW - 3, monH - 3);
    // Stand column & base
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - 1.5, y + monH, 3, ph * 0.2);
    ctx.fillRect(cx - 8, y + monH + ph * 0.18, 16, 2.5);
    ctx.restore();
  }

  // E. POS Thermal Receipt Printer
  function drawPOSPrinter(cx, cy, pw, ph) {
    const prW = pw * 0.68;
    const prH = ph * 0.55;
    const x = cx - prW / 2;
    const y = cy - prH / 2;
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(x, y, prW, prH, 3);
    ctx.fill();
    // Receipt Paper Output Slit
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 3, y + 3, prW - 6, 2.5);
    // White Paper Feed
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 5, y + 1, prW - 10, 4);
    // Feed button & LED
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 4, y + prH - 5, 2, 2);
    ctx.restore();
  }

  // F. Handheld Barcode Scanner Gun
  function drawBarcodeScanner(cx, cy, pw, ph) {
    ctx.save();
    // Cradle
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 6, cy + ph * 0.2, 12, 3);
    // Handle
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 2);
    ctx.lineTo(cx - 4, cy + ph * 0.2);
    ctx.lineTo(cx + 4, cy + ph * 0.2);
    ctx.lineTo(cx + 2, cy - 2);
    ctx.closePath();
    ctx.fill();
    // Scanner Head
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 7, cy - ph * 0.3, 14, 8);
    // Yellow Trigger
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 1, cy - 1, 2, 3);
    ctx.restore();
  }

  // G. Biometric Time Attendance Terminal
  function drawAttendanceTerminal(cx, cy, pw, ph) {
    const tW = pw * 0.68;
    const tH = ph * 0.62;
    const x = cx - tW / 2;
    const y = cy - tH / 2;
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x, y, tW, tH, 3);
    ctx.fill();
    // Color LCD Screen
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x + 3, y + 3, tW - 6, tH * 0.42);
    // Green Optical Fingerprint Sensor
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(cx, y + tH * 0.72, 4, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // H. Heavy-Duty Currency Counter
  function drawCurrencyCounter(cx, cy, pw, ph) {
    const cW = pw * 0.76;
    const cH = ph * 0.6;
    const x = cx - cW / 2;
    const y = cy - cH / 2;
    ctx.save();
    // Chassis
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(x, y, cW, cH, 3);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    // Top hopper
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 4, y - 2, cW - 8, 4);
    // Stacker window
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 4, y + 6, cW - 8, cH * 0.45);
    // Digital Display
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + cW - 9, y + 2, 7, 3);
    ctx.restore();
  }

  // I. Heavy-Duty Cash Drawer
  function drawCashDrawer(cx, cy, pw, ph) {
    const dW = pw * 0.85;
    const dH = ph * 0.35;
    const x = cx - dW / 2;
    const y = cy - dH / 2;
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x, y, dW, dH, 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.stroke();
    // Cheque Media Slot
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 5, y + 3, dW * 0.5, 1.2);
    // Keylock
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(x + dW - 6, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // J. Network Switch 1U
  function drawNetworkSwitch(cx, cy, pw, ph) {
    const sW = pw * 0.85;
    const sH = ph * 0.28;
    const x = cx - sW / 2;
    const y = cy - sH / 2;
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, sW, sH);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(x, y, sW, sH);
    // RJ45 port bank
    for (let p = 0; p < 8; p++) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 4 + p * 3.4, y + 2, 2.4, 3.2);
      ctx.fillStyle = '#22c55e'; // Green Link LED
      ctx.fillRect(x + 4 + p * 3.4, y + sH - 2.5, 1, 1);
    }
    ctx.restore();
  }

  // K. Wireless Smart Router
  function drawWirelessRouter(cx, cy, pw, ph) {
    const rW = pw * 0.75;
    const rH = ph * 0.28;
    const x = cx - rW / 2;
    const y = cy - rH / 2;
    ctx.save();
    // Antennas
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x - 3, y - ph * 0.35);
    ctx.moveTo(x + rW - 2, y);
    ctx.lineTo(x + rW + 3, y - ph * 0.35);
    ctx.stroke();
    // Router body
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(x, y, rW, rH, 2);
    ctx.fill();
    // LED strip
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 5 + i * 3, y + rH * 0.45, 1.2, 1.2);
    }
    ctx.restore();
  }

// Draw illuminated billboard text over the Rack Header
  function drawRackHeaderBillboard(face) {
    const poly = face.poly;
    const cx = (poly[0].x + poly[1].x + poly[2].x + poly[3].x) / 4;
    const cy = (poly[0].y + poly[1].y + poly[2].y + poly[3].y) / 4;
    const pw = Math.abs(poly[1].x - poly[0].x) || 120;
    const ph = Math.abs(poly[2].y - poly[1].y) || 20;

    if (pw < 40 || ph < 7) return;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(7.5, Math.min(12, pw * 0.042))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '0.04em';

    const title = `${face.meta.rackName.toUpperCase()} [${face.meta.prefix}]`;
    ctx.fillText(title, cx, cy);
    ctx.restore();
  }

  // Draw white barcode price tags on the red shelf lip
  function drawShelfPriceTags() {
    ctx.save();
    priceTagItems.forEach(tag => {
      const pt = project(tag.x, tag.y, tag.z);
      if (pt.depth > 40 || pt.depth < 10) return;

      // Spacious retail shelf tag for 6-slot layout
      const tagW = Math.max(46, 62 * cam.zoom);
      const tagH = Math.max(18, 23 * cam.zoom);
      const tx = pt.x - tagW / 2;
      const ty = pt.y - tagH / 2;

      // A. Empty Slot Tag
      if (tag.isEmpty) {
        ctx.fillStyle = tag.isHovered || tag.isHighlighted ? '#e0f2fe' : '#f8fafc';
        ctx.strokeStyle = tag.isHovered || tag.isHighlighted ? '#0284c7' : '#94a3b8';
        ctx.lineWidth = tag.isHovered || tag.isHighlighted ? 1.8 : 0.8;
        if (ctx.setLineDash) ctx.setLineDash([3, 2]);

        ctx.beginPath();
        ctx.roundRect(tx, ty, tagW, tagH, 3);
        ctx.fill();
        ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);

        ctx.fillStyle = tag.isHovered || tag.isHighlighted ? '#0369a1' : '#64748b';
        ctx.font = 'bold 6.2px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('AVAILABLE SLOT', tx + tagW / 2, ty + 2.5);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '5.4px sans-serif';
        ctx.fillText(`Slot ${tag.slotIndex + 1} · Empty`, tx + tagW / 2, ty + 10.5);
        return;
      }

      // B. Out of Stock Tag (Sold Out)
      if (tag.isOutOfStock || tag.stock === 0) {
        ctx.fillStyle = '#fef2f2';
        ctx.strokeStyle = tag.isHovered || tag.isHighlighted ? '#dc2626' : '#fca5a5';
        ctx.lineWidth = tag.isHovered || tag.isHighlighted ? 2.0 : 0.8;

        ctx.beginPath();
        ctx.roundRect(tx, ty, tagW, tagH, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#991b1b';
        const barX = tx + 3;
        const barY = ty + 3;
        const barH = tagH - 6;
        for (let b = 0; b < 3; b++) {
          ctx.fillRect(barX + b * 2, barY, 1.0, barH);
        }

        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 6.0px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const shortName = tag.prodName.length > 12 ? tag.prodName.slice(0, 11) + '…' : tag.prodName;
        ctx.fillText(shortName, tx + 10, ty + 2.2);

        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 6.2px monospace';
        ctx.fillText(`0 IN STOCK`, tx + 10, ty + 9.5);
        return;
      }

      // C. Normal In-Stock Tag with EXACT STOCK PILL
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = tag.isSearchMatch ? '#38bdf8' : (tag.isHovered || tag.isHighlighted ? '#f59e0b' : '#cbd5e1');
      ctx.lineWidth = tag.isSearchMatch || tag.isHovered || tag.isHighlighted ? 2.0 : 0.8;

      ctx.beginPath();
      ctx.roundRect(tx, ty, tagW, tagH, 3);
      ctx.fill();
      ctx.stroke();

      // Mini barcode lines
      ctx.fillStyle = '#1e293b';
      const barX = tx + 3;
      const barY = ty + 3;
      const barH = tagH - 6;
      for (let b = 0; b < 3; b++) {
        ctx.fillRect(barX + b * 2, barY, 1.0, barH);
      }

      // Product Name
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 6.0px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const shortName = tag.prodName.length > 11 ? tag.prodName.slice(0, 10) + '…' : tag.prodName;
      ctx.fillText(shortName, tx + 10, ty + 2.2);

      // Price
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 6.8px monospace';
      const pStr = typeof tag.price === 'number' ? `Rs.${tag.price.toLocaleString()}` : `Rs.${tag.price}`;
      ctx.fillText(pStr, tx + 10, ty + 9.5);

      // EXACT STOCK QUANTITY PILL BADGE on right edge
      const isLow = tag.stock <= 2;
      const pillBg = isLow ? '#fef3c7' : '#dcfce7';
      const pillText = isLow ? '#b45309' : '#15803d';
      const pillBorder = isLow ? '#fde68a' : '#86efac';

      const pillStr = isLow ? `${tag.stock} low` : `${tag.stock} in stock`;
      ctx.font = 'bold 5.4px monospace';
      const pW = ctx.measureText(pillStr).width + 5;
      const pX = tx + tagW - pW - 2.5;
      const pY = ty + 8.0;

      ctx.fillStyle = pillBg;
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.roundRect(pX, pY, pW, 9.0, 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pillText;
      ctx.textAlign = 'center';
      ctx.fillText(pillStr, pX + pW / 2, pY + 1.6);
    });
    ctx.restore();
  }
  function drawShelfStockBadges() {
    ctx.save();
    shelfSlots.forEach(slot => {
      const pt = project(slot.x, -SHELF_DEPTH / 2 - 0.08, slot.z + 0.85);
      if (pt.depth > 38 || pt.depth < 12) return;

      const badgeW = Math.max(26, 34 * cam.zoom);
      const badgeH = Math.max(12, 15 * cam.zoom);
      const bx = pt.x - badgeW / 2;
      const by = pt.y - badgeH / 2;

      let bg = '#15803d';
      let text = `${slot.stock} QTY`;

      if (slot.isEmpty) {
        bg = '#475569';
        text = 'EMPTY';
      } else if (slot.isOutOfStock || slot.stock === 0) {
        bg = '#dc2626';
        text = '0 QTY';
      } else if (slot.stock <= 2) {
        bg = '#d97706';
        text = `${slot.stock} LOW`;
      }

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(bx, by, badgeW, badgeH, 3);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(5.2, 6.2 * cam.zoom)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, pt.x, pt.y);
    });
    ctx.restore();
  }

  // ──────────────────────────────────────────────────────────
  // HORIZONTAL SCROLL & DRAG SYSTEM
  // ──────────────────────────────────────────────────────────
  let isDragging = false;
  let isOrbitMode = false;
  let lastX = 0;
  let lastY = 0;

  let isLoopRunning = false;
  let isDestroyed = false;

  function requestRenderLoop() {
    if (isDestroyed) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!isLoopRunning) {
      isLoopRunning = true;
      animFrameId = requestAnimationFrame(animationLoop);
    }
  }

  viewport.addEventListener('mousedown', (e) => {
    isDragging = true;
    isOrbitMode = e.button === 2 || e.shiftKey;
    lastX = e.clientX;
    lastY = e.clientY;
    viewport.style.cursor = 'grabbing';
    if (cam.autoRotate) {
      cam.autoRotate = false;
      updateAutoRotateUI();
    }
    requestRenderLoop();
  });

  const handleWindowMouseMove = (e) => {
    if (isScrubbing) {
      updateScrubberFromPointer(e.clientX);
      return;
    }

    if (!isDragging) {
      handleMouseMoveHover(e);
      return;
    }

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    if (isOrbitMode) {
      cam.yaw += dx * 0.007;
      cam.pitch += dy * 0.007;
      cam.pitch = Math.max(-0.4, Math.min(0.8, cam.pitch));
      cam.targetYaw = cam.yaw;
      cam.targetPitch = cam.pitch;
    } else {
      // Natural horizontal scroll along the aisle
      targetCamX -= dx * 0.28;
      targetCamX = Math.max(MIN_CAM_X, Math.min(MAX_CAM_X, targetCamX));

      // Keep straight front view
      cam.targetPitch = 0.0;
    }

    render();
    requestRenderLoop();
  };

  const handleWindowMouseUp = () => {
    if (isDragging) {
      isDragging = false;
      viewport.style.cursor = 'grab';
    }
    if (isScrubbing) {
      isScrubbing = false;
    }
  };

  window.addEventListener('mousemove', handleWindowMouseMove);
  window.addEventListener('mouseup', handleWindowMouseUp);

  viewport.addEventListener('contextmenu', (e) => e.preventDefault());

  // Trackpad & mouse wheel horizontal scroll
  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();

    if (e.ctrlKey) {
      const zoomDelta = e.deltaY > 0 ? 0.92 : 1.08;
      cam.zoom = Math.max(0.6, Math.min(2.5, cam.zoom * zoomDelta));
      cam.targetZoom = cam.zoom;
    } else {
      const scrollAmt = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.12;
      targetCamX += scrollAmt;
      targetCamX = Math.max(MIN_CAM_X, Math.min(MAX_CAM_X, targetCamX));
    }

    render();
    requestRenderLoop();
  }, { passive: false });

  // Touch drag support
  let touchStartDist = 0;
  viewport.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      isDragging = true;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
      if (cam.autoRotate) {
        cam.autoRotate = false;
        updateAutoRotateUI();
      }
    } else if (e.touches.length === 2) {
      touchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: true });

  viewport.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && isDragging) {
      const dx = e.touches[0].clientX - lastX;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;

      targetCamX -= dx * 0.32;
      targetCamX = Math.max(MIN_CAM_X, Math.min(MAX_CAM_X, targetCamX));
      render();
      requestRenderLoop();
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (touchStartDist > 0) {
        const factor = dist / touchStartDist;
        cam.zoom = Math.max(0.6, Math.min(2.5, cam.zoom * (factor > 1 ? 1.03 : 0.97)));
        touchStartDist = dist;
        render();
        requestRenderLoop();
      }
    }
  }, { passive: true });

  viewport.addEventListener('touchend', () => {
    isDragging = false;
    touchStartDist = 0;
  });

  // Keyboard navigation
  const handleWindowKeyDown = (e) => {
    if (document.activeElement === searchInput) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      scrollByStep(-18);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      scrollByStep(18);
    }
  };
  window.addEventListener('keydown', handleWindowKeyDown);

  function scrollByStep(deltaX) {
    targetCamX += deltaX;
    targetCamX = Math.max(MIN_CAM_X, Math.min(MAX_CAM_X, targetCamX));
    cam.targetYaw = 0.0;
    cam.targetPitch = 0.0;
    cam.autoRotate = false;
    updateAutoRotateUI();
    render();
    requestRenderLoop();
  }

  // Floating buttons
  if (floatScrollLeft) {
    floatScrollLeft.addEventListener('click', (e) => {
      e.stopPropagation();
      scrollByStep(-36);
    });
  }

  if (floatScrollRight) {
    floatScrollRight.addEventListener('click', (e) => {
      e.stopPropagation();
      scrollByStep(36);
    });
  }

  // Bottom Scrubber buttons
  if (scrubBtnLeft) {
    scrubBtnLeft.addEventListener('click', () => scrollByStep(-36));
  }
  if (scrubBtnRight) {
    scrubBtnRight.addEventListener('click', () => scrollByStep(36));
  }

  // Interactive Bottom Scroll Track
  let isScrubbing = false;

  function updateScrubberFromPointer(clientX) {
    if (!scrollTrack || !scrollThumb) return;
    const rect = scrollTrack.getBoundingClientRect();
    const trackW = rect.width;
    const thumbW = scrollThumb.offsetWidth || 95;
    const maxLeft = Math.max(1, trackW - thumbW);

    const relX = clientX - rect.left - thumbW / 2;
    const clampedX = Math.max(0, Math.min(maxLeft, relX));
    const ratio = clampedX / maxLeft;

    targetCamX = MIN_CAM_X + ratio * (MAX_CAM_X - MIN_CAM_X);
    cam.targetYaw = 0.0;
    cam.targetPitch = 0.0;
    render();
    requestRenderLoop();
  }

  if (scrollTrack) {
    scrollTrack.addEventListener('mousedown', (e) => {
      isScrubbing = true;
      updateScrubberFromPointer(e.clientX);
    });
  }

  function syncScrubberUI() {
    if (!scrollTrack || !scrollThumb || !scrollLabel) return;
    const trackW = scrollTrack.offsetWidth;
    const thumbW = scrollThumb.offsetWidth || 95;
    const maxLeft = Math.max(1, trackW - thumbW);

    const ratio = Math.max(0, Math.min(1, (currentCamX - MIN_CAM_X) / (MAX_CAM_X - MIN_CAM_X)));
    const thumbLeft = Math.round(ratio * maxLeft);
    scrollThumb.style.left = `${thumbLeft}px`;

    let closestRack = RACK_CONFIGS[0];
    let minD = Infinity;
    RACK_CONFIGS.forEach(r => {
      const d = Math.abs(currentCamX - r.x);
      if (d < minD) {
        minD = d;
        closestRack = r;
      }
    });

    scrollLabel.innerHTML = `${closestRack.prefix} · Rack ${closestRack.index + 1}/4`;
    scrollThumb.style.background = closestRack.color;

    if (activeRackId !== closestRack.id && activeRackId !== 'all') {
      activeRackId = closestRack.id;
      root.querySelectorAll('.wh-rack-btn').forEach(b => {
        const bRack = b.getAttribute('data-rack');
        if (bRack === activeRackId) {
          b.classList.add('active');
          b.style.background = closestRack.color;
          b.style.color = '#ffffff';
          b.style.fontWeight = '700';
        } else {
          b.classList.remove('active');
          b.style.background = 'transparent';
          b.style.color = '#334155';
          b.style.fontWeight = '600';
        }
      });

      if (statusBadge) {
        const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === activeRackId);
        if (catDef) {
          statusBadge.innerHTML = `${WH_ICONS[catDef.iconKey || 'cctv'](12, catDef.themeColor)} <span>${catDef.name.toUpperCase()} RACK</span>`;
          statusBadge.style.color = catDef.themeColor;
        }
      }

      updateSideSubcategoryList(activeRackId);
      updateRackStockStats(activeRackId);
    }
  }

  // ──────────────────────────────────────────────────────────
  // LIVE RACK CAPACITY & STOCK METRIC CALCULATOR
  // ──────────────────────────────────────────────────────────
  function updateRackStockStats(rackId) {
    const rackCfg = RACK_CONFIGS.find(r => r.id === rackId) || RACK_CONFIGS[0];
    const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === rackCfg.id);
    const rackProds = getRackProducts(rackCfg);

    const totalSlots = NUM_TIERS * SLOTS_PER_ROW; // 48
    const assignedSlots = Math.min(totalSlots, rackProds.length);
    const emptySlots = Math.max(0, totalSlots - assignedSlots);

    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalUnits = 0;

    for (let i = 0; i < assignedSlots; i++) {
      const p = rackProds[i];
      const s = Number(p.stock !== undefined ? p.stock : 10);
      totalUnits += s;
      if (s === 0) outOfStockCount++;
      else if (s <= (p.minStockAlert || 3)) lowStockCount++;
      else inStockCount++;
    }

    const titleEl = root.querySelector('#wh-stat-title');
    const iconEl = root.querySelector('#wh-stat-icon');
    const occEl = root.querySelector('#wh-val-occupied');
    const unitsEl = root.querySelector('#wh-val-units');
    const lowEl = root.querySelector('#wh-val-low');
    const outEl = root.querySelector('#wh-val-out');
    const emptyEl = root.querySelector('#wh-val-empty');

    if (titleEl) titleEl.textContent = `${rackCfg.name.toUpperCase()}`;
    if (iconEl && catDef) iconEl.innerHTML = WH_ICONS[catDef.iconKey || 'cctv'](13, '#ffffff');
    if (occEl) occEl.textContent = assignedSlots;
    if (unitsEl) unitsEl.textContent = totalUnits.toLocaleString();
    if (lowEl) lowEl.textContent = lowStockCount;
    if (outEl) outEl.textContent = outOfStockCount;
    if (emptyEl) emptyEl.textContent = emptySlots;

    if (statusBadge && catDef) {
      statusBadge.innerHTML = `${WH_ICONS[catDef.iconKey || 'cctv'](12, catDef.themeColor)} <span>${catDef.name.toUpperCase()} • ${assignedSlots}/48 Slots (${totalUnits} Units)</span>`;
      statusBadge.style.color = catDef.themeColor;
    }
  }

  // ──────────────────────────────────────────────────────────
  // PRODUCT & EMPTY SLOT HOVER INSPECTOR
  // ──────────────────────────────────────────────────────────
  function handleMouseMoveHover(e) {
    const rect = viewport.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
      if (hud) hud.style.display = 'none';
      if (hoveredSlotId) {
        hoveredSlotId = null;
        hoveredItem = null;
        render();
      }
      return;
    }

    let closestSlot = null;
    let closestDist = Infinity;

    shelfSlots.forEach(slot => {
      const pt = project(slot.x, slot.y, slot.z);
      const dist = Math.hypot(pt.x - mouseX, pt.y - mouseY);
      if (dist < 28 * cam.zoom && dist < closestDist) {
        closestDist = dist;
        closestSlot = slot;
      }
    });

    if (closestSlot) {
      hoveredSlotId = closestSlot.slotId;
      hoveredItem = closestSlot;

      if (hud) {
        hud.style.display = 'block';
        hud.style.left = Math.min(width - 260, Math.max(10, mouseX + 15)) + 'px';
        hud.style.top = Math.min(height - 160, Math.max(10, mouseY - 50)) + 'px';

        const p = closestSlot.prod;
        const stock = closestSlot.stock;

        if (closestSlot.isEmpty) {
          hudLoc.textContent = `ROW ${closestSlot.rowIndex} · SLOT ${closestSlot.slotIndex + 1}`;
          hudBadge.textContent = 'AVAILABLE EMPTY SLOT';
          hudBadge.style.background = '#0284c7';
          hudBadge.style.color = '#ffffff';

          hudSubcat.textContent = closestSlot.subcatName;
          hudProdName.textContent = 'Empty Shelf Space';
          hudCat.textContent = `${closestSlot.rackName} · Compartment S${closestSlot.slotIndex + 1}`;
          hudPrice.textContent = 'Unallocated Slot';
          hudStockLine.innerHTML = `Slot Status: <span style="color:#38bdf8;font-size:0.85rem;font-weight:800;">0 Units (Available for Allocation)</span>`;
        } else if (closestSlot.isOutOfStock || stock === 0) {
          hudLoc.textContent = `ROW ${closestSlot.rowIndex} · SLOT ${closestSlot.slotIndex + 1}`;
          hudBadge.textContent = 'OUT OF STOCK (0)';
          hudBadge.style.background = '#dc2626';
          hudBadge.style.color = '#ffffff';

          hudSubcat.textContent = closestSlot.subcatName;
          hudProdName.textContent = p ? p.name : closestSlot.prodName;
          hudCat.textContent = `${closestSlot.rackName} ${p?.sku ? `· SKU: ${p.sku}` : ''}`;
          hudPrice.textContent = `Price: Rs. ${(p?.sellingPrice || 1500).toLocaleString()}`;
          hudStockLine.innerHTML = `Shelf Stock: <span style="color:#ef4444;font-size:0.85rem;font-weight:800;">0 Units on Shelf (SOLD OUT)</span>`;
        } else {
          const isCrit = stock <= 1;
          const isLow = stock <= (p?.minStockAlert || 3);
          const statusText = isCrit ? 'CRITICALLY LOW' : (isLow ? 'LOW STOCK' : 'IN STOCK');
          const badgeBg = isCrit ? '#ef4444' : (isLow ? '#d97706' : '#15803d');

          hudLoc.textContent = `ROW ${closestSlot.rowIndex} · SLOT ${closestSlot.slotIndex + 1}`;
          hudBadge.textContent = `${statusText} (${stock} QTY)`;
          hudBadge.style.background = badgeBg;
          hudBadge.style.color = '#ffffff';

          hudSubcat.textContent = closestSlot.subcatName;
          hudProdName.textContent = p ? p.name : closestSlot.prodName;
          hudCat.textContent = `${closestSlot.rackName} ${p?.sku ? `· SKU: ${p.sku}` : ''}`;
          hudPrice.textContent = `Price: Rs. ${(p?.sellingPrice || 1500).toLocaleString()}`;
          hudStockLine.innerHTML = `Exact Shelf Stock: <span style="color:#38bdf8;font-size:0.9rem;font-weight:800;">${stock} Units Available</span>`;
        }
      }

      updateManifestBar(closestSlot.rackId, closestSlot.rowIndex, closestSlot.prod);
      render();
    } else {
      if (hoveredSlotId !== null) {
        hoveredSlotId = null;
        hoveredItem = null;
        render();
      }
      if (hud) hud.style.display = 'none';
      clearManifestBar();
    }
  }

  function updateManifestBar(rackId, rowIndex, highlightProd = null) {
    if (!manifestTitle || !manifestItems) return;
    const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === rackId) || TECH_TRIBE_CATEGORIES[0];
    manifestTitle.innerHTML = `Row ${rowIndex} (${catDef.shortName}):`;

    const rowSlots = shelfSlots.filter(s => s.rackId === rackId && s.rowIndex === rowIndex);
    if (rowSlots.length === 0) return;

    manifestItems.innerHTML = rowSlots.map(s => {
      const isSelected = highlightProd && s.prod && s.prod.id === highlightProd.id;
      let dot = '#16a34a';
      let tag = `${s.stock} in stock`;
      let titleName = s.prod ? s.prod.name.slice(0, 10) + '…' : 'Empty';

      if (s.isEmpty) {
        dot = '#0284c7';
        tag = 'Empty Slot';
        titleName = 'Available';
      } else if (s.isOutOfStock || s.stock === 0) {
        dot = '#dc2626';
        tag = '0 Sold Out';
      } else if (s.stock <= 2) {
        dot = '#d97706';
        tag = `${s.stock} Low`;
      }

      const bg = isSelected ? '#fee2e2' : '#f8fafc';
      const border = isSelected ? '#dc2626' : (s.isEmpty ? '#bae6fd' : '#e2e8f0');

      return `
        <div class="wh-manifest-chip" data-slot="${s.slotId}" data-name="${s.prod ? s.prod.name : ''}" style="display:inline-flex;align-items:center;gap:6px;background:${bg};border:1px solid ${border};padding:2px 8px;border-radius:12px;cursor:pointer;white-space:nowrap;transition:all 0.15s ease;" title="${s.subcatName}">
          <div style="width:7px;height:7px;border-radius:50%;background:${dot};"></div>
          <span style="font-weight:700;color:#0f172a;font-size:0.65rem;">S${s.slotIndex + 1}: ${s.subcatName}</span>
          <span style="font-weight:600;color:#475569;font-size:0.65rem;">(${titleName})</span>
          <span style="font-family:monospace;font-weight:700;color:${dot};font-size:0.65rem;">${tag}</span>
        </div>
      `;
    }).join('');

    manifestItems.querySelectorAll('.wh-manifest-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const pName = chip.getAttribute('data-name');
        if (pName) onNavigate('inventory', { searchQuery: pName });
        else onNavigate('inventory', { category: catDef.name });
      });
    });
  }

  function clearManifestBar() {
    if (!manifestTitle || !manifestItems) return;
    const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === activeRackId) || TECH_TRIBE_CATEGORIES[0];
    manifestTitle.innerHTML = `${catDef.shortName} Slots:`;
    manifestItems.innerHTML = `<span style="color:#64748b;font-style:italic;font-size:0.68rem;">Hover or click any product package on the shelves above to inspect details</span>`;
  }

  function updateSideSubcategoryList(catId) {
    if (!sideSubcatList || !sideCatTitle || !sideCatIcon) return;
    const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === catId);
    if (catDef) {
      sideCatIcon.innerHTML = WH_ICONS[catDef.iconKey || 'cctv'](13, catDef.themeColor);
      sideCatTitle.textContent = `${catDef.shortName} Shelf Rows`;
    }

    const rackProds = getRackProducts({ id: catId });

    sideSubcatList.innerHTML = catDef.subcategories.map((sub, idx) => {
      const rowIndex = idx + 1;
      const subLow = sub.toLowerCase().trim();
      const count = rackProds.filter(p => (p.subcat || '').toLowerCase().trim().includes(subLow) || subLow.includes((p.subcat || '').toLowerCase().trim())).reduce((acc, p) => acc + (p.stock || 10), 0);

      return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 9px;background:rgba(255,255,255,0.75);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.9);box-shadow:0 2px 6px rgba(0,0,0,0.03);border-radius:9px;cursor:pointer;transition:all 0.18s cubic-bezier(0.4, 0, 0.2, 1);" class="wh-subcat-jump" data-cat="${catDef.name}" data-sub="${sub}" data-row="${rowIndex}"
           onmouseover="this.style.transform='translateY(-1px)'; this.style.borderColor='${catDef.themeColor}'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.08)';"
           onmouseout="this.style.transform='none'; this.style.borderColor='rgba(255,255,255,0.9)'; this.style.boxShadow='0 2px 6px rgba(0,0,0,0.03)';">
        <div style="display:flex;align-items:center;gap:7px;">
          <span style="font-size:0.62rem;font-weight:800;color:${catDef.themeColor};background:${catDef.themeColor}15;padding:2px 6px;border-radius:4px;">Row ${rowIndex}</span>
          <div>
            <div style="font-size:0.68rem;font-weight:700;color:#0f172a;">${sub}</div>
            <div style="font-size:0.58rem;color:#16a34a;font-weight:600;">6 Products · ${count} Units</div>
          </div>
        </div>
        <span style="font-size:0.6rem;color:#64748b;display:flex;align-items:center;gap:2px;">${WH_ICONS.chevronRight(11, '#64748b')}</span>
      </div>
      `;
    }).join('');

    sideSubcatList.querySelectorAll('.wh-subcat-jump').forEach(item => {
      item.addEventListener('click', () => {
        const sub = item.getAttribute('data-sub');
        const row = Number(item.getAttribute('data-row'));
        // Aim camera smoothly at this row
        const targetRowZ = BASE_FEET_H + (NUM_TIERS - row) * TIER_HEIGHT + 0.9;
        cam.targetPanY = (targetRowZ - (BASE_FEET_H + TOTAL_RACK_H / 2)) * 32;
        updateManifestBar(catId, row);
        render();
      });
    });
  }

  viewport.addEventListener('click', () => {
    if (hoveredItem && hoveredItem.prod) {
      onNavigate('inventory', { searchQuery: hoveredItem.prod.name });
    }
  });

  function setActiveRack(rackId) {
    activeRackId = rackId;
    root.querySelectorAll('.wh-rack-btn').forEach(b => {
      const bRack = b.getAttribute('data-rack');
      if (bRack === rackId) {
        b.classList.add('active');
        b.style.background = bRack === 'all' ? '#0284c7' : '#dc2626';
        b.style.color = '#ffffff';
        b.style.fontWeight = '700';
      } else {
        b.classList.remove('active');
        b.style.background = 'transparent';
        b.style.color = '#334155';
        b.style.fontWeight = '600';
      }
    });

    if (rackId === 'all') {
      targetCamX = 0;
      cam.targetYaw = 0.0;
      cam.targetPitch = 0.15;
      cam.targetZoom = 0.45;
      cam.targetPanX = 0;
      cam.targetPanY = 0;
      if (statusBadge) {
        statusBadge.innerHTML = `${WH_ICONS.allRacks(12, '#0284c7')} <span>ALL 4 CATEGORY RACKS ON GROUND</span>`;
        statusBadge.style.color = '#0284c7';
      }
    } else {
      const r = RACK_CONFIGS.find(cfg => cfg.id === rackId) || RACK_CONFIGS[0];
      targetCamX = r.x;
      cam.targetYaw = 0.0;
      cam.targetPitch = 0.0; // 100% straight front view!
      cam.targetZoom = 1.0;
      cam.targetPanX = 0;
      cam.targetPanY = 0;

      if (statusBadge) {
        const catDef = TECH_TRIBE_CATEGORIES.find(c => c.id === rackId);
        statusBadge.innerHTML = `${WH_ICONS[catDef.iconKey || 'cctv'](12, catDef.themeColor)} <span>${catDef.name.toUpperCase()} RACK</span>`;
        statusBadge.style.color = catDef.themeColor;
      }
      updateSideSubcategoryList(rackId);
    }

    clearManifestBar();
    render();
  }

  root.querySelectorAll('.wh-rack-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const rId = btn.getAttribute('data-rack');
      setActiveRack(rId);
    });
  });

  if (prevRackBtn) {
    prevRackBtn.addEventListener('click', () => {
      const currentIdx = RACK_CONFIGS.findIndex(r => r.id === activeRackId);
      const nextIdx = currentIdx > 0 ? currentIdx - 1 : RACK_CONFIGS.length - 1;
      setActiveRack(RACK_CONFIGS[nextIdx].id);
    });
  }

  if (nextRackBtn) {
    nextRackBtn.addEventListener('click', () => {
      const currentIdx = RACK_CONFIGS.findIndex(r => r.id === activeRackId);
      const nextIdx = currentIdx < RACK_CONFIGS.length - 1 ? currentIdx + 1 : 0;
      setActiveRack(RACK_CONFIGS[nextIdx].id);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.toLowerCase().trim();
      if (searchClear) searchClear.style.display = query ? 'block' : 'none';

      if (!query) {
        searchedProduct = null;
        render();
        clearManifestBar();
        return;
      }

      const match = allProducts.find(p =>
        p.name.toLowerCase().includes(query) ||
        (p.sku && p.sku.toLowerCase().includes(query)) ||
        (p.category && p.category.toLowerCase().includes(query))
      );

      if (match) {
        searchedProduct = match;
        let matchedCatId = 'cat-cctv';
        const pCat = (match.category || '').toLowerCase();
        if (pCat.includes('laptop')) matchedCatId = 'cat-laptops';
        else if (pCat.includes('machine')) matchedCatId = 'cat-machines';
        else if (pCat.includes('access') || pCat.includes('network')) matchedCatId = 'cat-accessories';

        setActiveRack(matchedCatId);
      }
    });

    if (searchClear) {
      searchClear.addEventListener('click', () => {
        searchInput.value = '';
        searchClear.style.display = 'none';
        searchedProduct = null;
        render();
        clearManifestBar();
      });
    }
  }

  if (tagsBtn) {
    tagsBtn.addEventListener('click', () => {
      showPriceTags = !showPriceTags;
      if (showPriceTags) {
        tagsBtn.style.background = '#fee2e2';
        tagsBtn.style.color = '#b91c1c';
      } else {
        tagsBtn.style.background = 'transparent';
        tagsBtn.style.color = '#64748b';
      }
      render();
    });
  }

  // Camera presets
  root.querySelectorAll('.wh-cam-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-cam');
      root.querySelectorAll('.wh-cam-btn').forEach(b => {
        b.style.background = 'transparent';
        b.style.color = '#64748b';
        b.style.fontWeight = '600';
        b.style.boxShadow = 'none';
      });
      btn.style.background = '#ffffff';
      btn.style.color = '#1e293b';
      btn.style.fontWeight = '700';
      btn.style.boxShadow = '0 1px 2px rgba(0,0,0,0.06)';

      if (mode === 'front') {
        cam.targetYaw = 0.0;
        cam.targetPitch = 0.0;
        cam.targetZoom = 1.0;
      } else if (mode === 'iso') {
        cam.targetYaw = -0.38;
        cam.targetPitch = 0.15;
        cam.targetZoom = 0.95;
      } else if (mode === 'top') {
        cam.targetYaw = 0.0;
        cam.targetPitch = 0.85;
        cam.targetZoom = 0.95;
      }
      cam.autoRotate = false;
      updateAutoRotateUI();
    });
  });

  function updateAutoRotateUI() {
    if (!autoRotateBtn) return;
    if (cam.autoRotate) {
      autoRotateBtn.style.background = '#eff6ff';
      autoRotateBtn.style.color = '#2563eb';
      if (autoRotateIcon) autoRotateIcon.innerHTML = WH_ICONS.pause(12, '#2563eb');
    } else {
      autoRotateBtn.style.background = 'transparent';
      autoRotateBtn.style.color = '#475569';
      if (autoRotateIcon) autoRotateIcon.innerHTML = WH_ICONS.refresh(12, 'currentColor');
    }
  }

  if (autoRotateBtn) {
    autoRotateBtn.addEventListener('click', () => {
      cam.autoRotate = !cam.autoRotate;
      updateAutoRotateUI();
      if (cam.autoRotate) requestRenderLoop();
    });
  }

  const zoomInBtn = root.querySelector('#wh-btn-zoomin');
  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', () => {
      cam.targetZoom = Math.min(2.5, cam.zoom * 1.18);
      requestRenderLoop();
    });
  }

  const zoomOutBtn = root.querySelector('#wh-btn-zoomout');
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', () => {
      cam.targetZoom = Math.max(0.6, cam.zoom * 0.82);
      requestRenderLoop();
    });
  }

  const resetBtn = root.querySelector('#wh-btn-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      setActiveRack(activeRackId);
      requestRenderLoop();
    });
  }

  root.querySelectorAll('.wh-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('.wh-filter-btn').forEach(b => {
        b.classList.remove('active');
        b.style.fontWeight = '600';
      });
      btn.classList.add('active');
      btn.style.fontWeight = '700';
      activeFilter = btn.getAttribute('data-filter') || 'all';
      render();
    });
  });

  const stockBadgesBtn = root.querySelector('#wh-btn-stock-badges');
  if (stockBadgesBtn) {
    stockBadgesBtn.addEventListener('click', () => {
      showStockBadges = !showStockBadges;
      stockBadgesBtn.style.background = showStockBadges ? '#dbeafe' : 'transparent';
      stockBadgesBtn.style.color = showStockBadges ? '#1e40af' : '#475569';
      stockBadgesBtn.innerHTML = `${WH_ICONS.barcode(12, showStockBadges ? '#1e40af' : 'currentColor')} <span>Stock Counts: ${showStockBadges ? 'ON' : 'OFF'}</span>`;
      render();
    });
  }

  const statEmptyPill = root.querySelector('#wh-stat-empty');
  if (statEmptyPill) {
    statEmptyPill.addEventListener('click', () => {
      root.querySelectorAll('.wh-filter-btn').forEach(b => {
        b.classList.remove('active');
        b.style.fontWeight = '600';
        if (b.getAttribute('data-filter') === 'empty') {
          b.classList.add('active');
          b.style.fontWeight = '700';
        }
      });
      activeFilter = 'empty';
      render();
    });
  }

  root.querySelectorAll('.wh-alert-item').forEach(item => {
    item.addEventListener('click', () => {
      const pName = item.getAttribute('data-name');
      const cat = item.getAttribute('data-cat');
      if (pName) {
        onNavigate('inventory', { searchQuery: pName });
      } else if (cat) {
        onNavigate('inventory', { category: cat });
      }
    });
  });

  const viewAllLowBtn = root.querySelector('#wh-view-all-low');
  if (viewAllLowBtn) {
    viewAllLowBtn.addEventListener('click', () => {
      onNavigate('inventory', { filterLowStockOnly: true });
    });
  }

  // ──────────────────────────────────────────────────────────
  // CONTINUOUS ANIMATION LOOP
  // ──────────────────────────────────────────────────────────
  function animationLoop() {
    if (isDestroyed || (typeof document !== 'undefined' && document.hidden)) {
      isLoopRunning = false;
      animFrameId = null;
      return;
    }

    let needsRender = false;

    if (cam.autoRotate && !isDragging) {
      cam.yaw += 0.003;
      cam.targetYaw = cam.yaw;
      needsRender = true;
    }

    const dCamX = targetCamX - currentCamX;
    if (Math.abs(dCamX) > 0.04) {
      currentCamX += dCamX * 0.14;
      syncScrubberUI();
      needsRender = true;
    }

    if (!isDragging) {
      const dyaw = cam.targetYaw - cam.yaw;
      const dpitch = cam.targetPitch - cam.pitch;
      const dzoom = cam.targetZoom - cam.zoom;
      const dpanX = cam.targetPanX - cam.panX;
      const dpanY = cam.targetPanY - cam.panY;

      if (Math.abs(dyaw) > 0.0003) { cam.yaw += dyaw * 0.12; needsRender = true; }
      if (Math.abs(dpitch) > 0.0003) { cam.pitch += dpitch * 0.12; needsRender = true; }
      if (Math.abs(dzoom) > 0.001) { cam.zoom += dzoom * 0.12; needsRender = true; }
      if (Math.abs(dpanX) > 0.1) { cam.panX += dpanX * 0.12; needsRender = true; }
      if (Math.abs(dpanY) > 0.1) { cam.panY += dpanY * 0.12; needsRender = true; }
    }

    if (needsRender) {
      render();
      animFrameId = requestAnimationFrame(animationLoop);
    } else {
      isLoopRunning = false;
      animFrameId = null;
    }
  }

  const ro = new ResizeObserver(() => {
    resize();
    render();
    requestRenderLoop();
  });
  ro.observe(viewport);

  const themeObserver = new MutationObserver(() => {
    render();
    requestRenderLoop();
  });
  if (typeof document !== 'undefined') {
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  const handleVisibilityChange = () => {
    if (typeof document !== 'undefined') {
      if (document.hidden) {
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
        isLoopRunning = false;
      } else if (!isDestroyed) {
        render();
        if (cam.autoRotate) {
          requestRenderLoop();
        }
      }
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  updateSideSubcategoryList('cat-cctv');
  updateRackStockStats('cat-cctv');
  syncScrubberUI();
  resize();
  render();
  requestRenderLoop();

  return () => {
    isDestroyed = true;
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    isLoopRunning = false;
    ro.disconnect();
    if (themeObserver) themeObserver.disconnect();
    window.removeEventListener('mousemove', handleWindowMouseMove);
    window.removeEventListener('mouseup', handleWindowMouseUp);
    window.removeEventListener('keydown', handleWindowKeyDown);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
}
