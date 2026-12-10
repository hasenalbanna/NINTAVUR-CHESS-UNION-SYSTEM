// ==========================================================================
// TECH TRIBE SOLUTIONS - CATEGORY & SUBCATEGORY MANAGEMENT MODAL
// ==========================================================================
import { showToast } from '../utils/helpers.js';
import { PREMIUM_ICONS } from '../utils/premiumIcons.js';

export function openCategoryManagerModal(store, onCategoriesUpdated) {
  let modalContainer = document.getElementById('category-manager-modal-box');
  if (!modalContainer) {
    modalContainer = document.createElement('div');
    modalContainer.id = 'category-manager-modal-box';
    document.body.appendChild(modalContainer);
  }

  function renderModal() {
    const allTemplates = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];

    modalContainer.innerHTML = `
      <div style="position: fixed; inset: 0; background: rgba(11,20,40,0.65); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1200; padding: 1.5rem;">
        <div class="erp-card" style="width: 100%; max-width: 780px; max-height: 90vh; overflow-y: auto; box-shadow: 0 25px 50px rgba(0,0,0,0.25);">
          <!-- Modal Header -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px solid #e2e8f0;">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <div style="width: 36px; height: 36px; border-radius: 8px; background: #eff6ff; color: #1d68f0; display: flex; align-items: center; justify-content: center;">
                ${PREMIUM_ICONS.tag(20, '#1d68f0')}
              </div>
              <div>
                <h3 style="font-size: 1.2rem; font-weight: 800; color: #0f172a; margin: 0;">Category & Subcategory Hierarchy</h3>
                <div style="font-size: 0.76rem; color: #64748b;">Manage categories, auto-item code prefixes & assign custom invoice layouts.</div>
              </div>
            </div>
            <button id="close-cat-mgr" style="background: none; border: none; font-size: 1.4rem; color: #94a3b8; cursor: pointer;">Close</button>
          </div>

          <!-- Existing Categories List -->
          <div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.5rem;">
            ${store.categories.map((cat, idx) => {
              const assignedTplId = cat.invoiceTemplate || 'cctv_security';
              return `
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem;">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
                    <div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                        <span style="font-weight: 800; color: #0f172a; font-size: 1rem;">${cat.name}</span>
                        <span style="font-family: monospace; font-weight: 800; font-size: 0.75rem; background: #e0e7ff; color: #3730a3; padding: 2px 6px; border-radius: 4px;">
                          Prefix: ${cat.codePrefix || 'N/A'}
                        </span>
                        
                        <!-- Inline Template Selector for Category -->
                        <div style="display: inline-flex; align-items: center; gap: 4px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 1px 6px;">
                          <span style="font-size: 0.68rem; color: #475569; font-weight: 700;">Template:</span>
                          <select class="cat-template-select erp-input" data-id="${cat.id}" style="padding: 1px 4px; font-size: 0.72rem; height: 24px; border: none; background: transparent; font-weight: 700; color: #1e40af; cursor: pointer;">
                            <option value="" ${!cat.invoiceTemplate || cat.invoiceTemplate === 'default' || cat.invoiceTemplate === 'inherit' ? 'selected' : ''}>• Default (Inherit Main Invoice Template)</option>
                            <optgroup label="System Built-in Layouts">
                              ${allTemplates.filter(t => t.isSystem && !t.isBeta).map(t => `
                                <option value="${t.id}" ${assignedTplId === t.id ? 'selected' : ''}>${t.name}</option>
                              `).join('')}
                            </optgroup>
                            ${allTemplates.some(t => t.isBeta) ? `
                              <optgroup label="Canva Pro (Beta) Templates">
                                ${allTemplates.filter(t => t.isBeta).map(t => `
                                  <option value="${t.id}" ${assignedTplId === t.id ? 'selected' : ''}>${t.name}</option>
                                `).join('')}
                              </optgroup>
                            ` : ''}
                            ${allTemplates.some(t => !t.isSystem && !t.isBeta) ? `
                              <optgroup label="Custom User Templates">
                                ${allTemplates.filter(t => !t.isSystem && !t.isBeta).map(t => `
                                  <option value="${t.id}" ${assignedTplId === t.id ? 'selected' : ''}>${t.name} (Custom)</option>
                                `).join('')}
                              </optgroup>
                            ` : ''}
                          </select>
                        </div>
                      </div>
                      <div style="font-size: 0.74rem; color: #64748b; margin-top: 4px;">${cat.description || 'No description provided'}</div>
                    </div>

                    <div style="display: flex; gap: 0.35rem; align-items: center;">
                      <button class="edit-category-btn erp-btn erp-btn-sm erp-btn-outline" data-id="${cat.id}" style="padding: 2px 8px; font-size: 0.72rem; color: #1d68f0; border-color: #bfdbfe; display: flex; align-items: center; gap: 4px;" title="Edit Category Details">
                        ${PREMIUM_ICONS.edit(12, '#1d68f0')}
                        <span>Edit</span>
                      </button>
                      <button class="delete-category-btn" data-id="${cat.id}" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 4px;" title="Delete Category">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </div>
                  </div>

                  <!-- Subcategories Chips -->
                  <div style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px dashed #cbd5e1;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: #475569; margin-bottom: 4px;">Subcategories:</div>
                    <div style="display: flex; flex-wrap: wrap; gap: 0.35rem; align-items: center;">
                      ${(cat.subcategories || []).map((sub, sIdx) => `
                        <span style="font-size: 0.74rem; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 2px 8px; color: #334155; font-weight: 600; display: inline-flex; align-items: center; gap: 4px;">
                          ${sub}
                          <button type="button" class="del-sub-btn" data-catid="${cat.id}" data-subidx="${sIdx}" style="background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 0.75rem; padding: 0 2px;" title="Remove Subcategory">Close</button>
                        </span>
                      `).join('')}

                      <!-- Inline add subcategory input -->
                      <div style="display: inline-flex; gap: 0.25rem; align-items: center; margin-left: 0.25rem;">
                        <input type="text" class="add-sub-input" data-catid="${cat.id}" placeholder="+ Subcategory (Enter)" style="padding: 2px 8px; font-size: 0.74rem; border: 1px dashed #94a3b8; border-radius: 6px; width: 140px; background: #fff;" />
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Add New Category Form -->
          <div style="background: #ffffff; border: 2px dashed #cbd5e1; border-radius: 8px; padding: 1.25rem;">
            <h4 style="font-size: 0.95rem; font-weight: 800; color: #0f172a; margin-bottom: 0.75rem; display: flex; align-items: center; gap: 5px;">
              ${PREMIUM_ICONS.plus(15, '#1d68f0')}
              <span>Add New Category</span>
            </h4>
            <form id="add-cat-form" style="display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 0.75rem;">
              <div>
                <label style="font-size: 0.72rem; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Category Name *</label>
                <input type="text" id="new-cat-name" class="erp-input" placeholder="e.g. Solar & Inverter Systems" required />
              </div>

              <div>
                <label style="font-size: 0.72rem; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Code Prefix (for SKU) *</label>
                <input type="text" id="new-cat-prefix" class="erp-input" placeholder="e.g. SOL" maxlength="5" required style="font-family: monospace; text-transform: uppercase;" />
              </div>

              <div>
                <label style="font-size: 0.72rem; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Invoice Template</label>
                <select id="new-cat-template" class="erp-input">
                  <optgroup label="System Built-in Layouts">
                    ${allTemplates.filter(t => t.isSystem && !t.isBeta).map(t => `
                      <option value="${t.id}">${t.name}</option>
                    `).join('')}
                  </optgroup>
                  ${allTemplates.some(t => t.isBeta) ? `
                    <optgroup label="Canva Pro (Beta) Templates">
                      ${allTemplates.filter(t => t.isBeta).map(t => `
                        <option value="${t.id}">${t.name}</option>
                      `).join('')}
                    </optgroup>
                  ` : ''}
                  ${allTemplates.some(t => !t.isSystem && !t.isBeta) ? `
                    <optgroup label="Custom User Templates">
                      ${allTemplates.filter(t => !t.isSystem && !t.isBeta).map(t => `
                        <option value="${t.id}">${t.name} (Custom)</option>
                      `).join('')}
                    </optgroup>
                  ` : ''}
                </select>
              </div>

              <div style="grid-column: 1 / -1;">
                <label style="font-size: 0.72rem; font-weight: 700; color: #475569; display: block; margin-bottom: 2px;">Initial Subcategories (comma separated)</label>
                <input type="text" id="new-cat-subs" class="erp-input" placeholder="e.g. Hybrid Inverters, Lithium Batteries, Solar Panels" />
              </div>

              <div style="grid-column: 1 / -1; display: flex; justify-content: flex-end; margin-top: 0.5rem;">
                <button type="submit" class="erp-btn erp-btn-primary" style="padding: 0.5rem 1.5rem;">
                  Save Category
                </button>
              </div>
            </form>
          </div>

          <!-- Bottom Close -->
          <div style="display: flex; justify-content: flex-end; margin-top: 1.25rem;">
            <button id="done-cat-mgr" class="erp-btn erp-btn-outline" style="padding: 0.4rem 1.25rem;">
              Done
            </button>
          </div>
        </div>
      </div>
    `;

    attachEvents();
  }

  function attachEvents() {
    const close = () => {
      modalContainer.innerHTML = '';
      if (onCategoriesUpdated) onCategoriesUpdated();
    };

    const closeBtn = modalContainer.querySelector('#close-cat-mgr');
    const doneBtn = modalContainer.querySelector('#done-cat-mgr');
    if (closeBtn) closeBtn.onclick = close;
    if (doneBtn) doneBtn.onclick = close;

    // Delete category
    modalContainer.querySelectorAll('.delete-category-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const cat = store.categories.find(c => c.id === id);
        if (cat && confirm(`Delete category "${cat.name}"?`)) {
          store.deleteCategory(id);
          showToast(`Deleted category ${cat.name}`, 'info');
          renderModal();
        }
      };
    });

    // Change Category Template
    modalContainer.querySelectorAll('.modal-cat-tpl-select').forEach(sel => {
      sel.onchange = (e) => {
        const id = sel.getAttribute('data-id');
        const newTpl = e.target.value;
        store.updateCategory(id, { invoiceTemplate: newTpl });
        const all = store.getAllInvoiceTemplates ? store.getAllInvoiceTemplates() : [];
        const tplObj = all.find(t => t.id === newTpl);
        showToast(`Template changed to "${tplObj?.name || newTpl}"!`, 'success');
      };
    });

    // Edit category
    modalContainer.querySelectorAll('.edit-category-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const cat = store.categories.find(c => c.id === id);
        if (!cat) return;
        const newName = prompt('Edit Category Name:', cat.name);
        if (newName === null) return;
        const newPrefix = prompt('Edit SKU Code Prefix (e.g. CCTV, LAP, MAC):', cat.codePrefix || '');
        if (newPrefix === null) return;
        store.updateCategory(id, {
          name: newName.trim() || cat.name,
          codePrefix: (newPrefix.trim() || cat.codePrefix || 'GEN').toUpperCase()
        });
        showToast(`Category updated to "${newName.trim()}"`, 'success');
        renderModal();
      };
    });

    // Delete subcategory chip
    modalContainer.querySelectorAll('.del-sub-btn').forEach(btn => {
      btn.onclick = () => {
        const catId = btn.getAttribute('data-catid');
        const subIdx = parseInt(btn.getAttribute('data-subidx'), 10);
        const cat = store.categories.find(c => c.id === catId);
        if (cat && cat.subcategories && cat.subcategories[subIdx] !== undefined) {
          const removed = cat.subcategories.splice(subIdx, 1);
          store.persist(false);
          showToast(`Removed subcategory "${removed[0]}"`, 'info');
          renderModal();
        }
      };
    });

    // Add subcategory on Enter
    modalContainer.querySelectorAll('.add-sub-input').forEach(inp => {
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = inp.value.trim();
          const catId = inp.getAttribute('data-catid');
          if (val) {
            store.addSubcategory(catId, val);
            showToast(`Added "${val}"`, 'success');
            renderModal();
          }
        }
      };
    });

    // Add category form
    const form = modalContainer.querySelector('#add-cat-form');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const name = modalContainer.querySelector('#new-cat-name').value.trim();
        const codePrefix = modalContainer.querySelector('#new-cat-prefix').value.trim().toUpperCase();
        const invoiceTemplate = modalContainer.querySelector('#new-cat-template').value;
        const subsRaw = modalContainer.querySelector('#new-cat-subs').value.trim();
        const subcategories = subsRaw ? subsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];

        if (!name || !codePrefix) {
          showToast('Category name and code prefix are required', 'warning');
          return;
        }

        store.addCategory({ name, codePrefix, invoiceTemplate, subcategories });
        showToast(`Category "${name}" created!`, 'success');
        renderModal();
      };
    }
  }

  renderModal();
}
