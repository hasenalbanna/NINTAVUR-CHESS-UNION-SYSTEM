// ==========================================================================
// TECH TRIBE ENTERPRISE - UNIFIED 3-IN-1 PORTAL HUB VIEW
// ==========================================================================
// Central visual gateway for Tech Tribe Solutions, Tours & Events
// ==========================================================================

export const SYSTEMS_META = {
  solutions: {
    id: 'solutions',
    name: 'TECH TRIBE SOLUTIONS',
    shortName: 'Solutions',
    badge: 'SECURITY & IT ERP',
    categoryTitle: 'CCTV & IT Solutions',
    subtitle: 'Security Surveillance, POS Billing & IT Hardware Inventory',
    tagline: 'FOR ALL KIND OF IT & DIGITAL SOLUTIONS ENHANCED POWER WITH ARTIFICIAL INTELLIGENCE',
    themeColor: '#1d68f0',
    themeGradient: 'linear-gradient(135deg, #1d68f0 0%, #3b82f6 100%)',
    bgGradient: 'radial-gradient(circle at 50% 15%, #0f172a 0%, #030712 100%)',
    cardGlow: 'rgba(29, 104, 240, 0.35)',
    dbNamespace: 'erp_data',
    icon: `<img src="/assets/tech_tribe_cctv_logo.png" alt="Tech Tribe Solutions IT & CCTV" style="width: 32px; height: 32px; border-radius: 6px; object-fit: contain; background: #ffffff; padding: 2px;" onerror="this.src='/assest/Tech%20Tribe%20Solutions%20IT%20%26%20CCTV.png'" />`,
    heroImage: '/assets/tech_tribe_cctv_logo.png',
    features: [
      'CCTV Cameras & NVR/DVR Stock',
      'Retail POS & Fast Barcode Billing',
      'Serial & Warranty Tracking',
      'Price Quotations & Tax Invoices'
    ]
  },
  tours: {
    id: 'tours',
    name: 'TECH TRIBE TOURS',
    shortName: 'Tours',
    badge: 'TRAVEL & TOURS ERP',
    categoryTitle: 'Travel & Tourism',
    subtitle: 'Holiday Packages, Fleet Bookings & Travel Itineraries',
    tagline: 'PREMIUM SRI LANKA TRAVEL, HOLIDAY PACKAGES & LUXURY FLEET MANAGEMENT',
    themeColor: '#059669',
    themeGradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
    bgGradient: 'radial-gradient(circle at 50% 15%, #064e3b 0%, #022c22 100%)',
    cardGlow: 'rgba(5, 150, 105, 0.35)',
    dbNamespace: 'tours_erp_data',
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.3c.4-.2.6-.6.5-1.1z"/></svg>`,
    heroImage: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80',
    features: [
      'Sri Lanka Tour Packages & Day Trips',
      'Vehicle Fleet & Chauffeur Hire',
      'Hotel Bookings & Villa Stays',
      'Custom Itineraries & Quotations'
    ]
  },
  events: {
    id: 'events',
    name: 'TECH TRIBE EVENTS',
    shortName: 'Events',
    badge: 'EVENTS & PRODUCTION ERP',
    categoryTitle: 'Events & Productions',
    subtitle: 'Stage, Audio/Visual, Lighting, Photography & Rentals',
    tagline: 'ELITE EVENT PLANNING, AUDIO-VISUAL PRODUCTION, STAGE & LIGHTING RENTALS',
    themeColor: '#7c3aed',
    themeGradient: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)',
    bgGradient: 'radial-gradient(circle at 50% 15%, #4c1d95 0%, #2e1065 100%)',
    cardGlow: 'rgba(124, 58, 237, 0.35)',
    dbNamespace: 'events_erp_data',
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    heroImage: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
    features: [
      'Stage, Truss & Backdrop Setup',
      'Pro Sound & Dynamic Lighting FX',
      'Photography & 4K Videography',
      'Event Costing, Estimates & Invoices'
    ]
  }
};

export function renderPortalHubView(container, store, onSelectSystem) {
  const currentSys = store.activeSystem || 'solutions';
  const currentUser = store.currentUser;

  container.innerHTML = `
    <div class="portal-hub-root" style="min-height: 100vh; width: 100vw; background: radial-gradient(circle at 50% 10%, #0f172a 0%, #030712 100%); font-family: 'Inter', system-ui, -apple-system, sans-serif; position: fixed; inset: 0; z-index: 999999; overflow-y: auto; padding: 2rem 1.5rem; color: #f8fafc; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center;">
      
      <!-- Background Ambient Glows -->
      <div style="position: absolute; width: 600px; height: 600px; background: radial-gradient(circle, rgba(29, 104, 240, 0.15) 0%, transparent 70%); top: -100px; left: 10%; pointer-events: none; filter: blur(90px);"></div>
      <div style="position: absolute; width: 500px; height: 500px; background: radial-gradient(circle, rgba(5, 150, 105, 0.12) 0%, transparent 70%); bottom: -50px; left: 45%; pointer-events: none; filter: blur(80px);"></div>
      <div style="position: absolute; width: 500px; height: 500px; background: radial-gradient(circle, rgba(124, 58, 237, 0.15) 0%, transparent 70%); top: 10%; right: 10%; pointer-events: none; filter: blur(90px);"></div>

      <!-- Portal Header Section -->
      <div style="max-width: 1200px; width: 100%; text-align: center; margin-bottom: 2.5rem; position: relative; z-index: 10;">
        
        <div style="display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15); padding: 6px 14px; border-radius: 6px; margin-bottom: 1.25rem; backdrop-filter: blur(12px);">
          <span style="display: inline-block; width: 8px; height: 8px; background: #10b981; border-radius: 50%; box-shadow: 0 0 10px #10b981;"></span>
          <span style="font-size: 0.76rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #cbd5e1;">Tech Tribe Enterprise Cloud Ecosystem</span>
        </div>

        <h1 style="font-size: 2.35rem; font-weight: 900; margin: 0 0 0.5rem 0; letter-spacing: -0.02em; background: linear-gradient(135deg, #ffffff 0%, #cbd5e1 50%, #94a3b8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
          Choose Your Business Workspace
        </h1>
        <p style="font-size: 0.95rem; color: #94a3b8; margin: 0 auto; max-width: 650px; line-height: 1.5;">
          Select the enterprise management system you want to access. Each system operates with its own 100% isolated, secure cloud database.
        </p>

        ${currentUser ? `
          <div style="margin-top: 1rem; display: inline-flex; align-items: center; gap: 0.75rem; background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(255,255,255,0.12); padding: 6px 16px; border-radius: 12px;">
            <div style="width: 28px; height: 28px; border-radius: 50%; background: #1d68f0; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800;">
              ${currentUser.avatar || 'AD'}
            </div>
            <span style="font-size: 0.82rem; color: #e2e8f0; font-weight: 600;">Signed in as <strong>${currentUser.name || currentUser.email}</strong></span>
            <span style="color: #64748b;">•</span>
            <button id="hub-logout-btn" style="background: none; border: none; color: #f87171; font-size: 0.78rem; font-weight: 700; cursor: pointer; text-decoration: underline; padding: 0;">Logout</button>
          </div>
        ` : ''}
      </div>

      <!-- 3 System Cards Grid -->
      <div style="max-width: 1250px; width: 100%; display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.75rem; position: relative; z-index: 10; margin-bottom: 2rem;">
        
        ${Object.values(SYSTEMS_META).map(sys => {
          const isAllowed = store.canAccessSystem ? store.canAccessSystem(sys.id) : true;
          const isCurrentActive = store.activeSystem === sys.id && store.currentUser;
          
          return `
            <div class="system-hub-card" data-system="${sys.id}" style="background: linear-gradient(165deg, rgba(15, 23, 42, 0.92) 0%, rgba(10, 15, 29, 0.98) 100%); border: 1.5px solid ${isCurrentActive ? sys.themeColor : 'rgba(255, 255, 255, 0.1)'}; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.7); position: relative; cursor: pointer;"
                 onmouseover="this.style.transform='translateY(-6px)'; this.style.borderColor='${sys.themeColor}'; this.style.boxShadow='0 25px 50px -10px ${sys.cardGlow}';"
                 onmouseout="this.style.transform='translateY(0)'; this.style.borderColor='${isCurrentActive ? sys.themeColor : 'rgba(255, 255, 255, 0.1)'}'; this.style.boxShadow='0 20px 40px -15px rgba(0, 0, 0, 0.7)';">
              
              <!-- Card Image Banner with Gradient Overlay -->
              <div style="position: relative; height: 160px; width: 100%; overflow: hidden; background: #0b1428;">
                <img src="${sys.heroImage}" alt="${sys.name}" style="width: 100%; height: 100%; object-fit: cover; filter: brightness(0.65) saturate(1.2); transition: transform 0.4s ease;" onmouseover="this.style.transform='scale(1.05)';" onmouseout="this.style.transform='scale(1)';" />
                <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(15, 23, 42, 0.95) 100%);"></div>
                
                <!-- System Badge Tag on Image -->
                <div style="position: absolute; top: 14px; left: 14px; background: ${sys.themeGradient}; color: #ffffff; padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; box-shadow: 0 4px 12px rgba(0,0,0,0.4); display: flex; align-items: center; gap: 4px;">
                  ${sys.badge}
                </div>

                <!-- Database Status Badge -->
                <div style="position: absolute; top: 14px; right: 14px; background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15); color: #cbd5e1; padding: 4px 8px; border-radius: 6px; font-size: 0.68rem; font-weight: 700; display: flex; align-items: center; gap: 5px;">
                  <span style="width: 6px; height: 6px; background: #10b981; border-radius: 50%;"></span>
                  <span>Firebase Isolated</span>
                </div>

                <!-- System Icon floating above divider -->
                <div style="position: absolute; bottom: 12px; left: 20px; width: 48px; height: 48px; border-radius: 14px; background: ${sys.themeGradient}; color: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(0,0,0,0.5); border: 2px solid rgba(255,255,255,0.2);">
                  ${sys.icon}
                </div>
              </div>

              <!-- Card Content Body -->
              <div style="padding: 1.5rem 1.5rem 1.75rem 1.5rem; display: flex; flex-direction: column; flex-grow: 1; justify-content: space-between;">
                
                <div>
                  <h3 style="font-size: 1.25rem; font-weight: 900; margin: 0 0 0.4rem 0; color: #ffffff; letter-spacing: -0.01em;">
                    ${sys.name}
                  </h3>
                  <p style="font-size: 0.82rem; color: #94a3b8; margin: 0 0 1.25rem 0; line-height: 1.45; min-height: 38px;">
                    ${sys.subtitle}
                  </p>

                  <!-- Key Features Pill List -->
                  <div style="display: flex; flex-direction: column; gap: 0.45rem; margin-bottom: 1.5rem; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.06); padding: 0.85rem 1rem; border-radius: 12px;">
                    ${sys.features.map(f => `
                      <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: #cbd5e1;">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${sys.themeColor}" stroke-width="2.5" style="flex-shrink:0;"><polyline points="20 6 9 17 4 12"/></svg>
                        <span>${f}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <!-- Launch Action Button -->
                <div>
                  ${isAllowed ? `
                    <button class="launch-sys-btn" data-system="${sys.id}" style="width: 100%; padding: 12px 18px; border-radius: 12px; border: none; background: ${sys.themeGradient}; color: #ffffff; font-weight: 800; font-size: 0.88rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; box-shadow: 0 6px 20px ${sys.cardGlow}; transition: all 0.2s ease;">
                      <span>${isCurrentActive ? 'Continue Working' : 'Launch ' + sys.shortName + ' ERP'}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                    </button>
                  ` : `
                    <div style="width: 100%; padding: 10px 14px; border-radius: 10px; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.25); color: #fca5a5; font-size: 0.76rem; font-weight: 700; text-align: center; display: flex; align-items: center; justify-content: center; gap: 0.4rem;">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                      <span>Access Restricted (Contact Admin)</span>
                    </div>
                  `}
                </div>

              </div>

            </div>
          `;
        }).join('')}

      </div>

      <!-- Footer Info Note -->
      <div style="font-size: 0.74rem; color: #64748b; text-align: center; max-width: 600px; z-index: 10; line-height: 1.4; display: flex; align-items: center; justify-content: center; gap: 6px;">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
        <span>All 3 enterprise systems are isolated in the cloud. Data is synced in real-time with Google Firebase Firestore & Realtime Database.</span>
      </div>

    </div>
  `;

  // Attach card click handlers
  container.querySelectorAll('.system-hub-card, .launch-sys-btn').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const sysId = el.getAttribute('data-system');
      if (sysId) {
        if (store.canAccessSystem && !store.canAccessSystem(sysId)) {
          alert('Access Denied: You do not have permission for ' + (SYSTEMS_META[sysId]?.name || sysId) + '. Please contact your Super Admin.');
          return;
        }
        onSelectSystem(sysId);
      }
    });
  });

  // Attach logout handler if present
  const logoutBtn = container.querySelector('#hub-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.logout();
      renderPortalHubView(container, store, onSelectSystem);
    });
  }
}
