// ==========================================================================
// NINTAVUR CHESS UNION — CENTRAL DESIGN SYSTEM & SHARED UI COMPONENTS
// Single Icon Wrapper (1.65px stroke) • Chess SVGs • SaaS Components • Ctrl+K
// ==========================================================================

const ICON_PATHS = {
  // Navigation & Core UI
  'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  'shopping-cart': '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  'receipt': '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  'credit-card': '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  'package': '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  'package-plus': '<path d="M16 16h6"/><path d="M19 13v6"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" x2="12" y1="22" y2="12"/>',
  'boxes': '<path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"/><path d="m7 16.5-4.74-2.85"/><path d="m7 16.5 5-3"/><path d="M7 16.5v5.17"/><path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"/><path d="m17 16.5-5-3"/><path d="m17 16.5 4.74-2.85"/><path d="M17 16.5v5.17"/><path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"/><path d="M12 8 7.26 5.15"/><path d="m12 8 4.74-2.85"/><path d="M12 13.5V8"/>',
  'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  'user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="16" x2="22" y1="11" y2="11"/>',
  'truck': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18.5" r="2.5"/><circle cx="7" cy="18.5" r="2.5"/>',
  'bar-chart': '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  'sparkles': '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  'trash': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  'search': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  'plus': '<line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/>',
  'check': '<polyline points="20 6 9 17 4 12"/>',
  'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  'alert-triangle': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  'alert-circle': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-up': '<path d="m18 15-6-6-6 6"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'more-horizontal': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  'moon': '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  'bell': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  'command': '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
  'phone': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  'message-square': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  'message-circle': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  'wallet': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  'calendar-check': '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="m9 16 2 2 4-4"/>',
  'more-vertical': '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
  'archive': '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  'copy': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  'help-circle': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  'send': '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  'printer': '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
  'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  'refresh': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  'edit': '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  'eye': '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  'camera': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  'filter': '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
  'grid': '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  'list': '<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
  'shield': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  'lock': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  'star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  'zap': '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  'activity': '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  'arrow-up-right': '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  'arrow-down-right': '<path d="m7 7 10 10"/><path d="M17 7v10H7"/>',
  'home': '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  'map-pin': '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  'building': '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
  'calendar': '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
  'clock': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  'trophy': '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  'award': '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  'target': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  'banknote': '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  'smartphone': '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  'landmark': '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  'sunset': '<path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
  'zoom-in': '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
  'zoom-out': '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="8" x2="14" y1="11" y2="11"/>',
  'maximize': '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  'minimize': '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  'compass': '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  'map': '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>',
  'layers': '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',

  // Custom Chess-Specific Line Icons (matching 1.65px stroke)
  'chess-knight': '<path d="M19 21H5v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2Z"/><path d="M8 17c.5-3.5 1-5.5 3-7.5l-2.5.5-2-2.5 2-4 3-1 1.5 1.5c2.5 0 5 2.5 5 6.5 0 2.5-1 4.5-2 6.5"/><circle cx="10.5" cy="6.5" r="0.5"/>',
  'chess-king': '<path d="M12 2v4"/><path d="M10 4h4"/><path d="M7 17h10l1.5-6.5a3 3 0 0 0-5.2-2.5L12 9.5 10.7 8a3 3 0 0 0-5.2 2.5L7 17Z"/><path d="M5 21h14v-2a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v2Z"/>',
  'chess-pawn': '<circle cx="12" cy="7" r="3"/><path d="M9 10h6l-1 4 2 3H8l2-3-1-4Z"/><path d="M6 21h12v-2a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v2Z"/>',
  'chess-board': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
  'snowflake': '<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  'sliders': '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  'minus': '<line x1="5" x2="19" y1="12" y2="12"/>',
  'minus-circle': '<circle cx="12" cy="12" r="10"/><line x1="8" x2="16" y1="12" y2="12"/>',
  'plus-circle': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="16"/><line x1="8" x2="16" y1="12" y2="12"/>',
  'heart': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  'edit-3': '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  'bar-chart-2': '<line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/>',
  'ticket': '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  'shopping-bag': '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'
};

export function Icon(name, { size = 18, color = 'currentColor', strokeWidth = 1.65, className = '' } = {}) {
  const path = ICON_PATHS[name] || ICON_PATHS['sparkles'];
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="ds-icon ${className}" aria-hidden="true" style="display:inline-block;vertical-align:middle;flex-shrink:0;">${path}</svg>`;
}

export function renderBadge({ text, variant = 'neutral', icon = null }) {
  const iconHtml = icon ? Icon(icon, { size: 12, strokeWidth: 2 }) : '';
  return `<span class="ds-badge ${variant}">${iconHtml}<span>${text}</span></span>`;
}

const BREADCRUMB_TAB_MAP = {
  'main': 'dashboard',
  'super admin': 'dashboard',
  'dashboard': 'dashboard',
  'dashboard & 3d': 'dashboard',
  'people': 'customers',
  'coach portal': 'coach_portal',
  'student portal': 'student_portal',
  'events & public': 'tournaments',
  'finance & payroll': 'salary_calculator',
  'gifts & tickets library': 'tickets_studio',
  'golden tickets studio': 'tickets_studio',
  'golden tickets': 'tickets_studio',
  'branches, coaches & tables': 'branches_coaches',
  'branches & coaches': 'branches_coaches',
  'coaches & requests': 'coaches_hub',
  'coaches': 'coaches_hub',
  'ncu senior players': 'senior_players',
  'ncu teachers': 'ncu_teachers',
  'students': 'customers',
  'students & attendance': 'customers',
  'expenses': 'expenses',
  'ncu funds': 'ncu_funds',
  'set notification': 'notifications',
  'salary calculator': 'salary_calculator',
  'tournaments & pairings': 'tournaments',
  'tournaments': 'tournaments',
  'ncu tournaments': 'tournament_hosting',
  'my coach & quick mark': 'my_coach_view',
  'my coach & mark': 'my_coach_view',
  'billing & sales': 'shop_pos',
  'stock & gear': 'inventory',
  'inventory': 'inventory',
  'settings': 'settings'
};

if (typeof document !== 'undefined' && !window.__ncuBreadcrumbListenerAttached) {
  window.__ncuBreadcrumbListenerAttached = true;
  document.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('[data-bc-tab]');
    if (!btn) return;
    const tabId = btn.getAttribute('data-bc-tab');
    if (tabId && typeof window.switchTab === 'function') {
      e.preventDefault();
      window.switchTab(tabId);
    }
  });
}

export function renderPageHeader({ title, description = '', breadcrumbs = [], actionsHtml = '' }) {
  const bcHtml = breadcrumbs.length
    ? `<nav class="ds-breadcrumbs" aria-label="Breadcrumb">${breadcrumbs.map((b, i) => {
        const isLast = i === breadcrumbs.length - 1;
        const isObj = b && typeof b === 'object';
        const label = String(isObj ? (b.label || '') : (b || '')).trim();
        const mappedTab = isObj
          ? (b.tab !== undefined ? b.tab : (BREADCRUMB_TAB_MAP[label.toLowerCase()] || ''))
          : (BREADCRUMB_TAB_MAP[label.toLowerCase()] || '');
        const customAttr = isObj && b.dataAction ? ` data-bc-action="${b.dataAction}"` : '';
        const sep = !isLast ? `<span class="ds-breadcrumb-sep" aria-hidden="true">${Icon('chevron-right', { size: 12 })}</span>` : '';

        if (isLast) {
          return `<span class="ds-breadcrumb-current" aria-current="page">${label}</span>`;
        }
        if (isObj && b.dataAction) {
          return `<button type="button" class="ds-breadcrumb-link"${customAttr} title="Go to ${label}">${label}</button>${sep}`;
        }
        if (mappedTab) {
          return `<button type="button" class="ds-breadcrumb-link" data-bc-tab="${mappedTab}" title="Go to ${label}">${label}</button>${sep}`;
        }
        return `<span class="ds-breadcrumb-text">${label}</span>${sep}`;
      }).join('')}</nav>`
    : '';
  let titleHtml = String(title || '');
  if (!titleHtml.includes('<')) {
    const words = titleHtml.trim().split(/\s+/);
    if (words.length > 1) {
      titleHtml = `${words[0]} <span class="ui-page-title-muted">${words.slice(1).join(' ')}</span>`;
    }
  }
  return `
    <div class="ds-page-header" style="margin-bottom:var(--space-4);display:flex;align-items:flex-start;justify-content:space-between;gap:14px 16px;flex-wrap:wrap;">
      <div style="min-width:min(100%, 260px);flex:1 1 280px;">
        ${bcHtml}
        <h1 class="ui-page-title" style="word-break:break-word;overflow-wrap:anywhere;">${titleHtml}</h1>
        ${description ? `<p class="ds-page-desc" style="margin:6px 0 0;font-size:14px;color:var(--text-secondary);max-width:760px;">${description}</p>` : ''}
      </div>
      ${actionsHtml ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:0 1 auto;max-width:100%;">${actionsHtml}</div>` : ''}
    </div>
  `;
}

export function renderStatCard({ id = '', label, value, delta = '', deltaType = 'neutral', icon = 'activity', accent = 'primary', clickable = false }) {
  const deltaBadge = delta
    ? renderBadge({
        text: delta,
        variant: deltaType === 'up' ? 'success' : deltaType === 'down' ? 'danger' : 'neutral',
        icon: deltaType === 'up' ? 'arrow-up-right' : deltaType === 'down' ? 'arrow-down-right' : null
      })
    : '';
  return `
    <div ${id ? `id="${id}"` : ''} class="ds-stat-card ${clickable ? 'is-clickable' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span class="ds-caption" style="font-weight:600;">${label}</span>
        <span class="ds-icon-chip ${accent}" style="width:32px;height:32px;border-radius:8px;">${Icon(icon, { size: 16 })}</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
        <span class="ds-stat-value">${value}</span>
        ${deltaBadge}
      </div>
    </div>
  `;
}

export function renderEmptyState({ icon = 'chess-knight', title = 'No records yet', description = '', actionHtml = '' }) {
  return `
    <div class="ds-empty-state">
      <div class="ds-icon-chip neutral" style="width:44px;height:44px;border-radius:12px;margin-bottom:12px;">
        ${Icon(icon, { size: 22 })}
      </div>
      <div style="font-size:15px;font-weight:600;color:var(--ds-text);margin-bottom:4px;">${title}</div>
      ${description ? `<div class="ds-caption" style="max-width:380px;margin-bottom:14px;">${description}</div>` : ''}
      ${actionHtml || ''}
    </div>
  `;
}

export function renderSkeletonRows(rows = 4) {
  return Array.from({ length: rows }).map(() => `
    <div style="display:flex;gap:12px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--ds-border);">
      <div class="ds-skeleton" style="width:32px;height:32px;border-radius:8px;flex-shrink:0;"></div>
      <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
        <div class="ds-skeleton" style="width:42%;height:12px;"></div>
        <div class="ds-skeleton" style="width:26%;height:10px;"></div>
      </div>
      <div class="ds-skeleton" style="width:72px;height:20px;border-radius:999px;"></div>
    </div>
  `).join('');
}

// ==========================================================================
// GLOBAL COMMAND PALETTE (Ctrl+K / Cmd+K)
// ==========================================================================
export function openCommandPalette(store, onNavigate) {
  const existing = document.getElementById('ds-cmdk-overlay');
  if (existing) {
    existing.remove();
    return;
  }

  const rawRoutes = [
    { label: 'My Profile & Class Times', tab: 'student_portal', group: 'Student Portal', icon: 'user' },
    { label: 'Coach Portal & My Classes', tab: 'coach_portal', group: 'Coach Portal', icon: 'chess-king' },
    { label: 'Academy Dashboard & 3D', tab: 'dashboard', group: 'Navigate', icon: 'layout-dashboard' },
    { label: 'Fee Billing & Chess POS', tab: 'shop_pos', group: 'Navigate', icon: 'shopping-cart' },
    { label: 'Branches, Coaches & Tables', tab: 'branches_coaches', group: 'Navigate', icon: 'building' },
    { label: 'Tournaments & Pairings', tab: 'tournaments', group: 'Navigate', icon: 'trophy' },
    { label: 'Students & FIDE CRM', tab: 'customers', group: 'Navigate', icon: 'chess-knight' },
    { label: 'Quotations & Estimates', tab: 'quotations', group: 'Navigate', icon: 'file-text' },
    { label: 'Sales & Invoices', tab: 'purchase_history', group: 'Navigate', icon: 'receipt' },
    { label: 'Payments History', tab: 'payments', group: 'Navigate', icon: 'credit-card' },
    { label: 'Inventory Catalog', tab: 'inventory', group: 'Navigate', icon: 'boxes' },
    { label: 'Add Purchase', tab: 'add_purchase', group: 'Navigate', icon: 'package-plus' },
    { label: 'Suppliers', tab: 'suppliers', group: 'Navigate', icon: 'truck' },
    { label: 'Business Analytics', tab: 'analytics', group: 'Navigate', icon: 'bar-chart' },
    { label: 'Market Analysis', tab: 'market_planner', group: 'Navigate', icon: 'trending-up' },
    { label: 'Settings', tab: 'settings', group: 'System', icon: 'settings' },
    { label: 'Canva Studio (Pro)', tab: 'invoice_customizer_beta', group: 'System', icon: 'sparkles' }
  ];

  const canAccess = tab => (store?.hasPermission ? store.hasPermission(tab) : true);
  const routes = rawRoutes.filter(r => canAccess(r.tab));

  const students = canAccess('customers')
    ? (store?.customers || []).slice(0, 20).map(s => ({
        label: `${s.name} (${s.studentNo || s.studentNumber || 'Student'})`,
        sub: `FIDE ${s.rating || s.fideRating || 0} • ${s.branchName || 'Academy'}`,
        tab: 'customers',
        opts: { studentId: s.id },
        group: 'Students',
        icon: 'chess-pawn'
      }))
    : [];

  const branches = canAccess('branches_coaches')
    ? (store?.branches || []).map(b => ({
        label: b.name,
        sub: b.location || 'Branch',
        tab: 'branches_coaches',
        opts: { branchId: b.id },
        group: 'Branches',
        icon: 'map-pin'
      }))
    : [];

  const allItems = [...routes, ...students, ...branches];

  const overlay = document.createElement('div');
  overlay.id = 'ds-cmdk-overlay';
  overlay.className = 'ds-cmdk-backdrop';
  overlay.innerHTML = `
    <div class="ds-cmdk-dialog" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="ds-cmdk-input-row">
        ${Icon('search', { size: 18, color: 'var(--ds-text-muted)' })}
        <input id="ds-cmdk-input" class="ds-cmdk-input" type="text" placeholder="Jump to page, student, branch..." autocomplete="off" />
        <button id="ds-cmdk-close" class="ds-btn ds-btn-ghost ds-btn-sm" aria-label="Close command palette">Esc</button>
      </div>
      <div id="ds-cmdk-list" class="ds-cmdk-list"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const input = overlay.querySelector('#ds-cmdk-input');
  const list = overlay.querySelector('#ds-cmdk-list');
  let selectedIdx = 0;

  const renderList = (query = '') => {
    const q = query.trim().toLowerCase();
    const filtered = !q
      ? allItems.slice(0, 14)
      : allItems.filter(it => (`${it.label} ${it.sub || ''} ${it.group}`).toLowerCase().includes(q)).slice(0, 14);
    if (selectedIdx >= filtered.length) selectedIdx = 0;

    if (!filtered.length) {
      list.innerHTML = `<div class="ds-caption" style="padding:20px;text-align:center;">No matching pages, students, or branches.</div>`;
      return;
    }

    list.innerHTML = filtered.map((it, idx) => `
      <button type="button" class="ds-cmdk-item ${idx === selectedIdx ? 'is-selected' : ''}" data-idx="${idx}">
        <span style="display:flex;align-items:center;gap:10px;min-width:0;">
          ${Icon(it.icon, { size: 16 })}
          <span style="font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${it.label}</span>
          ${it.sub ? `<span class="ds-caption">${it.sub}</span>` : ''}
        </span>
        <span class="ds-badge neutral">${it.group}</span>
      </button>
    `).join('');

    list.querySelectorAll('.ds-cmdk-item').forEach((btn, idx) => {
      btn.onclick = () => {
        const chosen = filtered[idx];
        overlay.remove();
        if (onNavigate && chosen) onNavigate(chosen.tab, chosen.opts || {});
      };
    });
  };

  renderList('');
  setTimeout(() => input?.focus(), 20);

  input.oninput = (e) => {
    selectedIdx = 0;
    renderList(e.target.value);
  };

  input.onkeydown = (e) => {
    const btns = list.querySelectorAll('.ds-cmdk-item');
    if (e.key === 'Escape') {
      overlay.remove();
    } else if (e.key === 'ArrowDown' && btns.length) {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % btns.length;
      renderList(input.value);
    } else if (e.key === 'ArrowUp' && btns.length) {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + btns.length) % btns.length;
      renderList(input.value);
    } else if (e.key === 'Enter' && btns[selectedIdx]) {
      e.preventDefault();
      btns[selectedIdx].click();
    }
  };

  overlay.querySelector('#ds-cmdk-close').onclick = () => overlay.remove();
  bindSafeBackdropClose(overlay, () => overlay.remove());
}

/**
 * Only closes a modal/drawer backdrop when BOTH mousedown/pointerdown AND click
 * originate on the backdrop itself (prevents closing when drag-selecting text in inputs).
 */
export function bindSafeBackdropClose(backdropEl, onClose) {
  if (!backdropEl || typeof onClose !== 'function') return;
  let startedOnBackdrop = false;
  const markStart = (e) => {
    startedOnBackdrop = (e.target === backdropEl);
  };
  backdropEl.addEventListener('mousedown', markStart);
  backdropEl.addEventListener('pointerdown', markStart);
  backdropEl.addEventListener('click', (e) => {
    const shouldClose = startedOnBackdrop && e.target === backdropEl;
    startedOnBackdrop = false;
    if (shouldClose) onClose(e);
  });
}

/**
 * Compresses an uploaded image File into a compact JPEG data URL for offline-first storage.
 */
export function resizeImageFileToDataUrl(file, { maxSide = 320, quality = 0.84 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
