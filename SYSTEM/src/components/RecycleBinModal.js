// ==========================================================================
// TECH TRIBE SOLUTIONS - RECYCLE BIN & 1-CLICK RECOVERY MODAL
// ==========================================================================

export function openRecycleBinModal(store, onUpdate) {
  const existing = document.getElementById('recycle-bin-modal');
  if (existing) existing.remove();

  let activeFilter = 'all'; // all | product | order | customer

  const modalOverlay = document.createElement('div');
  modalOverlay.id = 'recycle-bin-modal';
  modalOverlay.style.cssText = `
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(11, 20, 40, 0.7);
    backdrop-filter: blur(5px);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    animation: fadeIn 0.15s ease-out;
  `;

  function renderContent() {
    const binItems = store.recycleBin || [];
    const filteredItems = binItems.filter(item => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'template') return item.type === 'beta_invoice_template' || item.type === 'template';
      return item.type === activeFilter;
    });

    const counts = {
      all: binItems.length,
      product: binItems.filter(i => i.type === 'product').length,
      order: binItems.filter(i => i.type === 'order').length,
      quotation: binItems.filter(i => i.type === 'quotation').length,
      customer: binItems.filter(i => i.type === 'customer').length,
      template: binItems.filter(i => i.type === 'beta_invoice_template' || i.type === 'template').length
    };

    return `
      <div class="erp-card" style="width: 100%; max-width: 820px; max-height: 90vh; display: flex; flex-direction: column; background: #ffffff; border-radius: 12px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35); overflow: hidden; border: 1px solid #cbd5e1;">
        
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; background: #f8fafc;">
          <div style="display: flex; align-items: center; gap: 0.6rem;">
            <div style="background: #fee2e2; color: #ef4444; width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem;">
              
            </div>
            <div>
              <h3 style="font-size: 1.1rem; font-weight: 800; color: #0b1428; margin: 0;">Recycle Bin & Data Recovery</h3>
              <p style="font-size: 0.75rem; color: #64748b; margin: 0;">Items deleted from Stock, Invoices, Quotations, Customers, or Beta Templates are safely held here and can be recovered anytime.</p>
            </div>
          </div>
          <button id="close-recycle-bin-btn" style="background: none; border: none; font-size: 1.3rem; color: #94a3b8; cursor: pointer; padding: 4px;">Close</button>
        </div>

        <!-- Filter Bar & Actions -->
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1.25rem; border-bottom: 1px solid #f1f5f9; background: #ffffff; flex-wrap: wrap; gap: 0.5rem;">
          <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
            <button class="bin-filter-btn ${activeFilter === 'all' ? 'active' : ''}" data-filter="all" style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${activeFilter === 'all' ? '#1d68f0' : '#e2e8f0'}; background: ${activeFilter === 'all' ? '#eff6ff' : '#ffffff'}; color: ${activeFilter === 'all' ? '#1d68f0' : '#64748b'}; cursor: pointer;">
              All (${counts.all})
            </button>
            <button class="bin-filter-btn ${activeFilter === 'product' ? 'active' : ''}" data-filter="product" style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${activeFilter === 'product' ? '#1d68f0' : '#e2e8f0'}; background: ${activeFilter === 'product' ? '#eff6ff' : '#ffffff'}; color: ${activeFilter === 'product' ? '#1d68f0' : '#64748b'}; cursor: pointer;">
              Products (${counts.product})
            </button>
            <button class="bin-filter-btn ${activeFilter === 'order' ? 'active' : ''}" data-filter="order" style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${activeFilter === 'order' ? '#1d68f0' : '#e2e8f0'}; background: ${activeFilter === 'order' ? '#eff6ff' : '#ffffff'}; color: ${activeFilter === 'order' ? '#1d68f0' : '#64748b'}; cursor: pointer;">
              Invoices (${counts.order})
            </button>
            <button class="bin-filter-btn ${activeFilter === 'quotation' ? 'active' : ''}" data-filter="quotation" style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${activeFilter === 'quotation' ? '#1d68f0' : '#e2e8f0'}; background: ${activeFilter === 'quotation' ? '#eff6ff' : '#ffffff'}; color: ${activeFilter === 'quotation' ? '#1d68f0' : '#64748b'}; cursor: pointer;">
              Quotations (${counts.quotation})
            </button>
            <button class="bin-filter-btn ${activeFilter === 'customer' ? 'active' : ''}" data-filter="customer" style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${activeFilter === 'customer' ? '#1d68f0' : '#e2e8f0'}; background: ${activeFilter === 'customer' ? '#eff6ff' : '#ffffff'}; color: ${activeFilter === 'customer' ? '#1d68f0' : '#64748b'}; cursor: pointer;">
              Customers (${counts.customer})
            </button>
            <button class="bin-filter-btn ${activeFilter === 'template' ? 'active' : ''}" data-filter="template" style="padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${activeFilter === 'template' ? '#1d68f0' : '#e2e8f0'}; background: ${activeFilter === 'template' ? '#eff6ff' : '#ffffff'}; color: ${activeFilter === 'template' ? '#1d68f0' : '#64748b'}; cursor: pointer;">
              Templates (${counts.template})
            </button>
          </div>

          ${counts.all > 0 ? `
            <button id="empty-bin-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="color: #ef4444; border-color: #fca5a5; font-size: 0.75rem; gap: 0.3rem;">
              Empty Recycle Bin
            </button>
          ` : ''}
        </div>

        <!-- Items List -->
        <div style="flex: 1; overflow-y: auto; padding: 1rem 1.25rem;">
          ${filteredItems.length === 0 ? `
            <div style="text-align: center; padding: 3rem 1rem; color: #94a3b8;">
              <div style="font-size: 2.8rem; margin-bottom: 0.5rem; opacity: 0.6;"></div>
              <h4 style="font-size: 1rem; font-weight: 700; color: #475569; margin: 0 0 0.25rem 0;">Recycle Bin is Empty</h4>
              <p style="font-size: 0.78rem; color: #94a3b8; margin: 0;">Any items or bills deleted in the future will appear here for safe recovery.</p>
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 0.6rem;">
              ${filteredItems.map(item => `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; border: 1px solid #e2e8f0; border-radius: 8px; background: #ffffff; transition: background 0.15s ease;">
                  <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <div style="font-size: 1.3rem; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: #f1f5f9; border-radius: 6px;">
                      ${item.type === 'product' ? '' : item.type === 'order' ? '' : item.type === 'quotation' ? '' : (item.type === 'beta_invoice_template' || item.type === 'template') ? '' : ''}
                    </div>
                    <div>
                      <div style="font-size: 0.88rem; font-weight: 700; color: #0f172a;">${item.title}</div>
                      <div style="font-size: 0.72rem; color: #64748b;">${item.meta}</div>
                      <div style="font-size: 0.68rem; color: #94a3b8; margin-top: 2px;">
                        Deleted: ${new Date(item.deletedAt).toLocaleString()} • ${item.reason || 'Soft Deleted'}
                      </div>
                    </div>
                  </div>

                  <div style="display: flex; gap: 0.4rem; align-items: center;">
                    <button class="recover-item-btn erp-btn erp-btn-sm" data-id="${item.id}" style="background: #10b981; color: #ffffff; font-weight: 700; font-size: 0.75rem; padding: 0.35rem 0.75rem; border-radius: 6px; border: none; cursor: pointer; gap: 0.25rem;">
                      ↺ Recover
                    </button>
                    <button class="purge-item-btn" data-id="${item.id}" title="Delete permanently" style="background: none; border: 1px solid #fee2e2; color: #ef4444; border-radius: 6px; padding: 4px 8px; cursor: pointer; font-size: 0.75rem;">
                      
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Footer / Backup note -->
        <div style="padding: 0.75rem 1.25rem; border-top: 1px solid #e2e8f0; background: #f8fafc; display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #64748b;">
          <span><b>Backup Guaranteed:</b> All items in this bin are preserved in your 3-Tier Backups & Cloud Sync.</span>
          <button id="close-recycle-bin-bottom-btn" class="erp-btn erp-btn-outline erp-btn-sm" style="font-size: 0.75rem;">
            Done
          </button>
        </div>

      </div>
    `;
  }

  function render() {
    modalOverlay.innerHTML = renderContent();
    attachEvents();
  }

  function attachEvents() {
    modalOverlay.querySelector('#close-recycle-bin-btn')?.addEventListener('click', () => modalOverlay.remove());
    modalOverlay.querySelector('#close-recycle-bin-bottom-btn')?.addEventListener('click', () => modalOverlay.remove());

    modalOverlay.querySelectorAll('.bin-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-filter');
        render();
      });
    });

    modalOverlay.querySelectorAll('.recover-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.recoverItem(id);
        if (onUpdate) onUpdate();
        render();
      });
    });

    modalOverlay.querySelectorAll('.purge-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (confirm('Are you sure you want to permanently delete this item? This action cannot be recovered.')) {
          store.permanentlyDeleteItem(id);
          if (onUpdate) onUpdate();
          render();
        }
      });
    });

    modalOverlay.querySelector('#empty-bin-btn')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to completely empty the Recycle Bin? All deleted items will be erased permanently.')) {
        store.emptyRecycleBin();
        if (onUpdate) onUpdate();
        render();
      }
    });

    // Close on backdrop click
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.remove();
    });
  }

  document.body.appendChild(modalOverlay);
  render();
}
