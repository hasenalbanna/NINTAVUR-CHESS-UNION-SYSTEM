// ==========================================================================
// TECH TRIBE SOLUTIONS - EQUIPMENT SERVICE REPORT (CANVA-STYLE CUSTOMIZER)
// Exact Template Replication with Full Text Editing, Moving/Nudging, Resizing,
// Font Styling, Color Picker, Printing, and Layout Persistence
// ==========================================================================

import { showToast } from '../utils/helpers.js';
import { printHtmlDocument } from '../utils/printHelper.js';

// Default document structure matching the exact reference template with completely independent, granular movable elements
const DEFAULT_CONFIG = {
  version: 3,
  fontFamily: 'Arial, sans-serif',
  baseFontSize: 13,
  textColor: '#000000',
  paperPadding: '45px 55px',
  elements: [
    {
      id: 'company_title',
      name: 'Company Title',
      type: 'text',
      text: 'TECH TRIBE SOLUTION',
      fontSize: 22,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'center',
      offsetX: 0,
      offsetY: 0,
      letterSpacing: 1.5,
      marginBottom: 6
    },
    {
      id: 'report_title',
      name: 'Report Title',
      type: 'text',
      text: 'EQUIPMENT SERVICE REPORT',
      fontSize: 17,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: true,
      strike: false,
      textTransform: 'uppercase',
      align: 'center',
      offsetX: 0,
      offsetY: 0,
      letterSpacing: 1,
      marginBottom: 35
    },

    // Row: Customer Name (Separately movable label & dots line)
    {
      id: 'customer_name_label',
      name: 'Customer Name Label',
      type: 'text',
      text: 'CUSTOMER NAME :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'customer_name_dots',
      name: 'Customer Name Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Address (Separately movable label & dots line)
    {
      id: 'address_label',
      name: 'Address Label',
      type: 'text',
      text: 'ADDRESS :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'address_dots',
      name: 'Address Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Contact Number (Separately movable label & dots line)
    {
      id: 'contact_number_label',
      name: 'Contact Number Label',
      type: 'text',
      text: 'CONTACT NUMBER :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'contact_number_dots',
      name: 'Contact Number Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Equipment (Separately movable label & dots line)
    {
      id: 'equipment_label',
      name: 'Equipment Label',
      type: 'text',
      text: 'EQUIPMENT :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'equipment_dots',
      name: 'Equipment Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Model & Serial No (All 4 components separately movable)
    {
      id: 'model_label',
      name: 'Model Label',
      type: 'text',
      text: 'MODEL :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'model_dots',
      name: 'Model Line',
      type: 'text',
      text: '.........................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1.2
    },
    {
      id: 'serial_label',
      name: 'Serial No Label',
      type: 'text',
      text: 'SERIAL NO :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0
    },
    {
      id: 'serial_dots',
      name: 'Serial No Line',
      type: 'text',
      text: '.......................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Observation (Separately movable label & dots line)
    {
      id: 'observation_label',
      name: 'Observation Label',
      type: 'text',
      text: 'OBSERVATION :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'observation_dots',
      name: 'Observation Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Officer Block (Title, Line, and Subtitle each separately movable)
    {
      id: 'officer_title',
      name: 'Received Officer Title',
      type: 'text',
      text: 'RECEIVED OFFICER',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'center',
      offsetX: 0,
      offsetY: 0,
      marginBottom: 24
    },
    {
      id: 'officer_line',
      name: 'Officer Signature Line',
      type: 'text',
      text: '........................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'center',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      marginBottom: 4
    },
    {
      id: 'officer_sub',
      name: 'Officer Subtitle',
      type: 'text',
      text: 'AE/OIC (MTCE)',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'center',
      offsetX: 0,
      offsetY: 0,
      marginBottom: 35
    },

    // Row: Service Report (Separately movable label & dots line)
    {
      id: 'service_report_label',
      name: 'Service Report Label',
      type: 'text',
      text: 'SERVICE REPORT :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'service_report_dots',
      name: 'Service Report Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Spares Used (Separately movable label & two lines)
    {
      id: 'spares_used_label',
      name: 'Spares Used Label',
      type: 'text',
      text: 'SPARES USED :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'spares_used_dots_1',
      name: 'Spares Used Line 1',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },
    {
      id: 'spares_used_dots_2',
      name: 'Spares Used Line 2',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Row: Serviced By (Separately movable label & dots line)
    {
      id: 'serviced_by_label',
      name: 'Serviced By Label',
      type: 'text',
      text: 'SERVICED BY :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      width: 175
    },
    {
      id: 'serviced_by_dots',
      name: 'Serviced By Line',
      type: 'text',
      text: '....................................................................................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      flex: 1
    },

    // Working Condition Statement
    {
      id: 'condition_statement',
      name: 'Working Condition Statement',
      type: 'text',
      text: 'RECEIVED EQUIPMENT IN WORKING CONDITION.',
      fontSize: 14,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0,
      marginBottom: 35
    },

    // Footer Block (Date label & line, Signature line & label each separately movable)
    {
      id: 'date_label',
      name: 'Date Label',
      type: 'text',
      text: 'DATE :',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'left',
      offsetX: 0,
      offsetY: 0
    },
    {
      id: 'date_dots',
      name: 'Date Line',
      type: 'text',
      text: '...........................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'left',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0
    },
    {
      id: 'customer_sig_line',
      name: 'Customer Signature Line',
      type: 'text',
      text: '........................................',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'none',
      align: 'center',
      letterSpacing: 1.5,
      offsetX: 0,
      offsetY: 0,
      marginBottom: 5
    },
    {
      id: 'customer_sig_label',
      name: 'Customer Signature Label',
      type: 'text',
      text: 'CUSTOMER SIGNATURE',
      fontSize: 13,
      fontFamily: 'Arial, sans-serif',
      color: '#000000',
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      textTransform: 'uppercase',
      align: 'center',
      offsetX: 0,
      offsetY: 0
    }
  ],
  customElements: []
};

// Automatic Migration helper: upgrades legacy grouped configurations into granular independent elements
function normalizeReportConfig(cfg) {
  if (!cfg) return JSON.parse(JSON.stringify(DEFAULT_CONFIG));

  const hasLegacy = Array.isArray(cfg.elements) && cfg.elements.some(e => ['row', 'dual_row', 'officer_block', 'footer_block'].includes(e.type));
  if (cfg.version === 3 && !hasLegacy && Array.isArray(cfg.elements) && cfg.elements.length >= 25) {
    cfg.elements.forEach(e => {
      if (e && typeof e.text === 'string') {
        e.text = e.text.replace(/:\s*:/g, ':').replace(/\s+:/g, ' :');
      }
    });
    return cfg;
  }
  if (cfg.version === 2 && !hasLegacy && Array.isArray(cfg.elements) && cfg.elements.length >= 25) {
    // Restore original template order/positions once (reset any drift from moves)
    cfg.elements.forEach(e => { e.offsetX = 0; e.offsetY = 0; if (typeof e.text === 'string' && /_label$/.test(e.id) && !['serial_label','date_label'].includes(e.id)) e.text = e.text.replace(/\s*:\s*$/, ''); });
    cfg.version = 3;
    try { localStorage.setItem('tts_equipment_service_report_config', JSON.stringify(cfg)); } catch (err) {}
    return cfg;
  }

  const defaultCopy = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  const oldMap = new Map();
  if (Array.isArray(cfg.elements)) {
    cfg.elements.forEach(e => {
      if (e && e.id) oldMap.set(e.id, e);
    });
  }

  defaultCopy.elements = defaultCopy.elements.map(defElem => {
    if (oldMap.has(defElem.id)) {
      const old = oldMap.get(defElem.id);
      return { ...defElem, ...old, text: old.text !== undefined ? old.text : defElem.text };
    }

    // Customer Name
    if (defElem.id === 'customer_name_label' && oldMap.has('customer_name')) {
      const old = oldMap.get('customer_name');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'customer_name_dots' && oldMap.has('customer_name')) {
      const old = oldMap.get('customer_name');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Address
    if (defElem.id === 'address_label' && oldMap.has('address')) {
      const old = oldMap.get('address');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'address_dots' && oldMap.has('address')) {
      const old = oldMap.get('address');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Contact Number
    if (defElem.id === 'contact_number_label' && oldMap.has('contact_number')) {
      const old = oldMap.get('contact_number');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'contact_number_dots' && oldMap.has('contact_number')) {
      const old = oldMap.get('contact_number');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Equipment
    if (defElem.id === 'equipment_label' && oldMap.has('equipment')) {
      const old = oldMap.get('equipment');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'equipment_dots' && oldMap.has('equipment')) {
      const old = oldMap.get('equipment');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Model & Serial
    if (defElem.id === 'model_label' && oldMap.has('model_serial')) {
      const old = oldMap.get('model_serial');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'model_dots' && oldMap.has('model_serial')) {
      const old = oldMap.get('model_serial');
      return { ...defElem, text: old.value1 || old.dots1 || defElem.text };
    }
    if (defElem.id === 'serial_label' && oldMap.has('model_serial')) {
      const old = oldMap.get('model_serial');
      return { ...defElem, text: old.label2 ? `${old.label2} :` : defElem.text };
    }
    if (defElem.id === 'serial_dots' && oldMap.has('model_serial')) {
      const old = oldMap.get('model_serial');
      return { ...defElem, text: old.value2 || old.dots2 || defElem.text };
    }

    // Observation
    if (defElem.id === 'observation_label' && oldMap.has('observation')) {
      const old = oldMap.get('observation');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'observation_dots' && oldMap.has('observation')) {
      const old = oldMap.get('observation');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Officer Block
    if (defElem.id === 'officer_title' && oldMap.has('received_officer_block')) {
      const old = oldMap.get('received_officer_block');
      return { ...defElem, text: old.title || defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'officer_line' && oldMap.has('received_officer_block')) {
      const old = oldMap.get('received_officer_block');
      return { ...defElem, text: old.line || defElem.text };
    }
    if (defElem.id === 'officer_sub' && oldMap.has('received_officer_block')) {
      const old = oldMap.get('received_officer_block');
      return { ...defElem, text: old.sub || defElem.text };
    }

    // Service Report
    if (defElem.id === 'service_report_label' && oldMap.has('service_report')) {
      const old = oldMap.get('service_report');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'service_report_dots' && oldMap.has('service_report')) {
      const old = oldMap.get('service_report');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Spares Used
    if (defElem.id === 'spares_used_label' && oldMap.has('spares_used_row_1')) {
      const old = oldMap.get('spares_used_row_1');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'spares_used_dots_1' && oldMap.has('spares_used_row_1')) {
      const old = oldMap.get('spares_used_row_1');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }
    if (defElem.id === 'spares_used_dots_2' && oldMap.has('spares_used_row_2')) {
      const old = oldMap.get('spares_used_row_2');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Serviced By
    if (defElem.id === 'serviced_by_label' && oldMap.has('serviced_by')) {
      const old = oldMap.get('serviced_by');
      return { ...defElem, text: old.label ? `${old.label} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'serviced_by_dots' && oldMap.has('serviced_by')) {
      const old = oldMap.get('serviced_by');
      return { ...defElem, text: old.value || old.dots || defElem.text };
    }

    // Footer Block
    if (defElem.id === 'date_label' && oldMap.has('footer_signature_block')) {
      const old = oldMap.get('footer_signature_block');
      return { ...defElem, text: old.dateLabel ? `${old.dateLabel} :` : defElem.text, offsetX: old.offsetX || 0, offsetY: old.offsetY || 0 };
    }
    if (defElem.id === 'date_dots' && oldMap.has('footer_signature_block')) {
      const old = oldMap.get('footer_signature_block');
      return { ...defElem, text: old.dateValue || defElem.text };
    }
    if (defElem.id === 'customer_sig_line' && oldMap.has('footer_signature_block')) {
      const old = oldMap.get('footer_signature_block');
      return { ...defElem, text: old.sigLine || defElem.text };
    }
    if (defElem.id === 'customer_sig_label' && oldMap.has('footer_signature_block')) {
      const old = oldMap.get('footer_signature_block');
      return { ...defElem, text: old.sigLabel || defElem.text };
    }

    return defElem;
  });

  defaultCopy.customElements = Array.isArray(cfg.customElements) ? cfg.customElements : [];
  defaultCopy.elements.forEach(e => { if (typeof e.text === 'string' && /_label$/.test(e.id) && !['serial_label','date_label'].includes(e.id)) e.text = e.text.replace(/\s*:\s*$/, ''); });
  defaultCopy.version = 3;

  try {
    localStorage.setItem('tts_equipment_service_report_config', JSON.stringify(defaultCopy));
  } catch (err) {}

  return defaultCopy;
}

// Available font families matching Invoice Designer
const FONT_FAMILIES = [
  { name: 'Arial', value: 'Arial, sans-serif' },
  { name: 'Inter (Modern)', value: "'Inter', sans-serif" },
  { name: 'Roboto', value: "'Roboto', sans-serif" },
  { name: 'Poppins (Clean)', value: "'Poppins', sans-serif" },
  { name: 'Montserrat', value: "'Montserrat', sans-serif" },
  { name: 'Playfair (Luxury)', value: "'Playfair Display', serif" },
  { name: 'Times New Roman', value: "'Times New Roman', serif" },
  { name: 'Impact (Bold)', value: "'Impact', sans-serif" },
  { name: 'Courier New (Mono)', value: "'Courier New', monospace" }
];

export function renderEquipmentServiceReportView(container, store, onNavigate) {
  if (!container) return;

  // 1. Load saved config from store or localStorage or fallback
  let rawConfig = null;
  try {
    const savedLocal = localStorage.getItem('tts_equipment_service_report_config');
    if (savedLocal) {
      rawConfig = JSON.parse(savedLocal);
    } else if (store && store.settings && store.settings.equipmentServiceReport) {
      rawConfig = JSON.parse(JSON.stringify(store.settings.equipmentServiceReport));
    }
  } catch (e) {
    console.warn('[ESR] Could not load saved config, using defaults:', e);
  }

  // Normalize / migrate to granular independent elements
  let reportConfig = normalizeReportConfig(rawConfig);

  // Active editor states
  let isEditMode = false;
  let selectedElemId = null;
  let isFitMode = window.innerWidth <= 900;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let initialOffsetX = 0;
  let initialOffsetY = 0;

  function saveConfig(silent = false) {
    try {
      localStorage.setItem('tts_equipment_service_report_config', JSON.stringify(reportConfig));
      if (!silent) {
        if (store && store.updateSettings) {
          store.updateSettings({ equipmentServiceReport: reportConfig });
        }
        showToast('Equipment Service Report layout saved successfully!', 'success');
      }
    } catch (err) {
      console.error('[ESR] Failed to save config:', err);
      if (!silent) showToast('Failed to save configuration', 'error');
    }
  }

  // Synchronize current live text and content from the on-screen DOM into reportConfig
  function syncLiveDomToConfig() {
    const sheet = container.querySelector('#esr-printable-sheet');
    if (!sheet) return;
    sheet.querySelectorAll('.esr-elem-wrapper').forEach(wrapper => {
      const elemId = wrapper.getAttribute('data-elem-id');
      const elem = getElementById(elemId);
      if (!elem) return;
      const contentNode = wrapper.querySelector('.esr-editable-content');
      if (contentNode) {
        elem.text = contentNode.innerHTML;
      }
    });
  }

  function getElementById(id) {
    let elem = reportConfig.elements.find(e => e.id === id);
    if (!elem && Array.isArray(reportConfig.customElements)) {
      elem = reportConfig.customElements.find(e => e.id === id);
    }
    return elem;
  }

  function rgbToHex(val) {
    if (!val) return '#000000';
    if (val.startsWith('#')) return val;
    const match = val.match(/\d+/g);
    if (!match || match.length < 3) return '#000000';
    const r = parseInt(match[0], 10).toString(16).padStart(2, '0');
    const g = parseInt(match[1], 10).toString(16).padStart(2, '0');
    const b = parseInt(match[2], 10).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }

  // Generate CSS style for an element
  function getElementCss(elem) {
    if (!elem) return '';
    const textDecoration = [
      elem.underline ? 'underline' : '',
      elem.strike ? 'line-through' : ''
    ].filter(Boolean).join(' ') || 'none';

    return `
      font-family: ${elem.fontFamily || reportConfig.fontFamily || 'Arial, sans-serif'};
      font-size: ${elem.fontSize || 13}px;
      color: ${elem.color || '#000000'};
      font-weight: ${elem.bold ? '700' : '400'};
      font-style: ${elem.italic ? 'italic' : 'normal'};
      text-decoration: ${textDecoration};
      text-transform: ${elem.textTransform || 'none'};
      text-align: ${elem.align || 'left'};
      letter-spacing: ${elem.letterSpacing !== undefined ? elem.letterSpacing + 'px' : 'normal'};
      transform: translate(${elem.offsetX || 0}px, ${elem.offsetY || 0}px);
      ${elem.marginBottom !== undefined ? `margin-bottom: ${elem.marginBottom}px;` : ''}
      ${elem.width !== undefined ? `min-width: ${typeof elem.width === 'number' ? elem.width + 'px' : elem.width};` : ''}
      ${elem.flex !== undefined ? `flex: ${elem.flex};` : ''}
      position: relative;
    `;
  }

  // Directly apply style changes to DOM element to avoid DOM reconstruction
  function updateElementStylesInDom(elem) {
    if (!elem) return;
    const sheet = container.querySelector('#esr-printable-sheet');
    if (!sheet) return;
    const wrapper = sheet.querySelector(`.esr-elem-wrapper[data-elem-id="${elem.id}"]`);
    if (!wrapper) return;

    const textDecoration = [
      elem.underline ? 'underline' : '',
      elem.strike ? 'line-through' : ''
    ].filter(Boolean).join(' ') || 'none';

    wrapper.style.fontFamily = elem.fontFamily || reportConfig.fontFamily || 'Arial, sans-serif';
    wrapper.style.fontSize = `${elem.fontSize || 13}px`;
    wrapper.style.color = elem.color || '#000000';
    wrapper.style.fontWeight = elem.bold ? '700' : '400';
    wrapper.style.fontStyle = elem.italic ? 'italic' : 'normal';
    wrapper.style.textDecoration = textDecoration;
    wrapper.style.textTransform = elem.textTransform || 'none';
    wrapper.style.textAlign = elem.align || 'left';
    wrapper.style.letterSpacing = elem.letterSpacing !== undefined ? `${elem.letterSpacing}px` : 'normal';
    wrapper.style.transform = `translate(${elem.offsetX || 0}px, ${elem.offsetY || 0}px)`;
    saveConfig(true);
  }

  // Helper to render an individual granular element with its own wrapper and drag handle
  function renderElem(elem, extraStyle = '', extraAttrs = '', forPrint = false) {
    if (!elem) return '';
    const isSelected = !forPrint && isEditMode && selectedElemId === elem.id;
    const isDots = elem.id && (elem.id.endsWith('_dots') || elem.id.includes('_dots_') || elem.id.endsWith('_line'));
    const wrapperClass = `esr-elem-wrapper ${isSelected ? 'selected' : ''} ${isEditMode && !forPrint ? 'hoverable' : ''} ${isDots ? 'esr-dots-elem' : ''}`;
    const style = getElementCss(elem);

    return `
      <div class="${wrapperClass}" data-elem-id="${elem.id}" ${extraAttrs} style="${style} ${extraStyle}">
        <div class="esr-editable-content" data-field="text" contenteditable="${!forPrint ? 'true' : 'false'}" style="outline: none;">${elem.text !== undefined ? elem.text : ''}</div>
        <div class="esr-drag-handle" title="Drag to move '${elem.name || 'this item'}'" style="display: ${isEditMode && !forPrint ? 'flex' : 'none'};">
          
        </div>
      </div>
    `;
  }

  // Label column: fixed width with the colon aligned at the right edge (matches original template)
  function renderLabel(elem, forPrint = false) {
    if (!elem) return '<span style="min-width: 175px; width: 175px; display: inline-block;"></span>';
    if (typeof elem.text === 'string') {
      elem.text = elem.text.replace(/[\s:]+$/, '');
    }
    return `
      <span class="esr-field-label" style="min-width: 175px; width: 175px; display: inline-flex; justify-content: space-between; align-items: baseline; flex-shrink: 0; white-space: nowrap !important; flex-wrap: nowrap !important;">
        ${renderElem(elem, 'flex: 1; min-width: 0 !important; width: auto !important;', '', forPrint)}
        <span style="margin-left: 4px; font-weight: 700; font-size: ${elem.fontSize || 13}px; flex-shrink: 0; user-select: none;">:</span>
      </span>
    `;
  }

  // Render the Document HTML (used both on screen and for clean printing)
  function renderDocumentHtml(forPrint = false) {
    return `
      <div id="esr-printable-sheet" class="esr-sheet ${isEditMode && !forPrint ? 'edit-mode-active' : ''}" style="width: 794px; min-height: 1123px; background: #ffffff; margin: 0 auto; padding: ${reportConfig.paperPadding || '45px 55px'}; box-sizing: border-box; color: #000000; font-family: ${reportConfig.fontFamily || 'Arial, sans-serif'}; position: relative; ${!forPrint ? 'box-shadow: 0 10px 35px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.08); border-radius: 4px;' : ''}">

        <!-- 1. Header Section -->
        <div style="text-align: center; margin-bottom: 6px;">
          ${renderElem(getElementById('company_title'), 'display: block;', '', forPrint)}
        </div>
        <div style="text-align: center; margin-bottom: 35px;">
          ${renderElem(getElementById('report_title'), 'display: inline-block;', '', forPrint)}
        </div>

        <!-- 2. Row: Customer Name (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; position: relative;">
          ${renderLabel(getElementById('customer_name_label'), forPrint)}
          ${renderElem(getElementById('customer_name_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 3. Row: Address (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; position: relative;">
          ${renderLabel(getElementById('address_label'), forPrint)}
          ${renderElem(getElementById('address_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 4. Row: Contact Number (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; position: relative;">
          ${renderLabel(getElementById('contact_number_label'), forPrint)}
          ${renderElem(getElementById('contact_number_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 5. Row: Equipment (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; position: relative;">
          ${renderLabel(getElementById('equipment_label'), forPrint)}
          ${renderElem(getElementById('equipment_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 6. Row: Model & Serial No (All 4 components separately movable) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 6px; margin-bottom: 12px; position: relative; flex-wrap: wrap;">
          ${renderLabel(getElementById('model_label'), forPrint)}
          ${renderElem(getElementById('model_dots'), 'flex: 1.2;', '', forPrint)}
          ${renderElem(getElementById('serial_label'), 'margin: 0 4px;', '', forPrint)}
          ${renderElem(getElementById('serial_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 7. Row: Observation (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 35px; position: relative;">
          ${renderLabel(getElementById('observation_label'), forPrint)}
          ${renderElem(getElementById('observation_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 8. Received Officer Block (Title, Line & Subtitle each separately movable) -->
        <div class="esr-row-strip" style="display: flex; flex-direction: column; align-items: flex-end; width: 100%; margin-bottom: 35px; position: relative;">
          <div style="text-align: center; min-width: 250px; display: flex; flex-direction: column; align-items: center;">
            ${renderElem(getElementById('officer_title'), 'margin-bottom: 24px;', '', forPrint)}
            ${renderElem(getElementById('officer_line'), 'letter-spacing: 1.5px; margin-bottom: 4px;', '', forPrint)}
            ${renderElem(getElementById('officer_sub'), '', '', forPrint)}
          </div>
        </div>

        <!-- 9. Row: Service Report (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; position: relative;">
          ${renderLabel(getElementById('service_report_label'), forPrint)}
          ${renderElem(getElementById('service_report_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 10. Row: Spares Used (Separately movable label & two lines) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; position: relative;">
          ${renderLabel(getElementById('spares_used_label'), forPrint)}
          ${renderElem(getElementById('spares_used_dots_1'), 'flex: 1;', '', forPrint)}
        </div>
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; position: relative;">
          <div style="min-width: 175px;"></div>
          ${renderElem(getElementById('spares_used_dots_2'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 11. Row: Serviced By (Separately movable label & dots line) -->
        <div class="esr-row-strip" style="display: flex; align-items: baseline; gap: 8px; margin-bottom: 35px; position: relative;">
          ${renderLabel(getElementById('serviced_by_label'), forPrint)}
          ${renderElem(getElementById('serviced_by_dots'), 'flex: 1;', '', forPrint)}
        </div>

        <!-- 12. Working Condition Statement -->
        <div style="margin-bottom: 35px;">
          ${renderElem(getElementById('condition_statement'), 'display: block;', '', forPrint)}
        </div>

        <!-- 13. Footer Block (Date on Left, Customer Signature on Right) -->
        <div class="esr-row-strip" style="display: flex; justify-content: space-between; align-items: flex-end; width: 100%; margin-top: 15px; position: relative;">
          <div style="display: flex; align-items: baseline; gap: 6px;">
            ${renderElem(getElementById('date_label'), '', '', forPrint)}
            ${renderElem(getElementById('date_dots'), 'letter-spacing: 1.5px;', '', forPrint)}
          </div>
          <div style="text-align: center; min-width: 260px; display: flex; flex-direction: column; align-items: center;">
            ${renderElem(getElementById('customer_sig_line'), 'letter-spacing: 1.5px; margin-bottom: 5px;', '', forPrint)}
            ${renderElem(getElementById('customer_sig_label'), '', '', forPrint)}
          </div>
        </div>

        <!-- 14. Custom Elements Added by User -->
        ${(reportConfig.customElements || []).map(elem => renderElem(elem, 'margin-bottom: 10px; display: block;', '', forPrint)).join('')}

      </div>
    `;
  }

  // Render Contextual Ribbon (Matches Canva & Customize Invoice Bar)
  function renderRibbonHtml() {
    const activeElem = selectedElemId ? getElementById(selectedElemId) : null;

    if (!activeElem) {
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 1rem; color: #94a3b8; font-size: 0.8rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="background: rgba(37,99,235,0.2); color: #60a5fa; font-weight: 700; padding: 2px 8px; border-radius: 4px; font-size: 0.72rem;">EDIT MODE</span>
            <span>Click any text line or block on the report to customize font, size, color, casing, and drag positions.</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <button id="esr-add-text-btn" class="canva-ribbon-btn" style="${getBtnStyle(false)}" title="Add Custom Text Box">
              Add Text Box
            </button>
          </div>
        </div>
      `;
    }

    const currentFamily = activeElem.fontFamily || reportConfig.fontFamily || 'Arial, sans-serif';
    const currentSize = activeElem.fontSize || 13;
    const currentColor = activeElem.color || '#000000';
    const isBold = !!activeElem.bold;
    const isItalic = !!activeElem.italic;
    const isUnderline = !!activeElem.underline;
    const isStrike = !!activeElem.strike;
    const textTransform = activeElem.textTransform || 'none';
    const currentAlign = activeElem.align || 'left';
    const currentX = activeElem.offsetX || 0;
    const currentY = activeElem.offsetY || 0;

    return `
      <!-- Active Text Pill -->
      <div style="display: flex; align-items: center; gap: 5px; background: rgba(37,99,235,0.25); border: 1px solid #3b82f6; padding: 3px 8px; border-radius: 6px; white-space: nowrap;">
        <span style="font-size: 0.7rem; font-weight: 800; color: #60a5fa;">TEXT:</span>
        <span style="font-size: 0.75rem; font-weight: 700; color: #ffffff; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${activeElem.name || activeElem.id}</span>
      </div>

      <div style="width: 1px; height: 22px; background: #334155;"></div>

      <!-- 1. Font Family Dropdown -->
      <select id="esr-ctx-font-family" style="background: #1e293b; color: #ffffff; border: 1px solid #475569; border-radius: 6px; padding: 4px 8px; font-size: 0.74rem; font-weight: 700; cursor: pointer;">
        ${FONT_FAMILIES.map(f => `
          <option value="${f.value}" ${currentFamily.includes(f.name.split(' ')[0]) ? 'selected' : ''}>${f.name}</option>
        `).join('')}
      </select>

      <!-- 2. Font Size Stepper -->
      <div style="display: flex; align-items: center; background: #1e293b; border: 1px solid #475569; border-radius: 6px; padding: 1px 4px; gap: 2px;" title="Font Size (px)">
        <span style="font-size: 0.68rem; color: #94a3b8; font-weight: 700;">Size:</span>
        <button id="esr-ctx-size-dec" style="background: none; border: none; color: #cbd5e1; font-weight: 800; font-size: 0.9rem; width: 18px; height: 24px; cursor: pointer;">-</button>
        <input type="number" id="esr-ctx-size-input" value="${currentSize}" min="8" max="72" style="width: 38px; background: none; border: none; color: #ffffff; font-size: 0.8rem; font-weight: 800; text-align: center;" />
        <button id="esr-ctx-size-inc" style="background: none; border: none; color: #cbd5e1; font-weight: 800; font-size: 0.9rem; width: 18px; height: 24px; cursor: pointer;">+</button>
      </div>

      <!-- 3. Font Color Picker -->
      <div style="display: flex; align-items: center; gap: 4px; background: #1e293b; border: 1px solid #475569; border-radius: 6px; padding: 2px 6px;" title="Text Color">
        <input type="color" id="esr-ctx-color" value="${rgbToHex(currentColor)}" style="width: 22px; height: 22px; border: none; border-radius: 4px; cursor: pointer; padding: 0; background: none;" />
        <span style="font-size: 0.7rem; font-family: monospace; color: #cbd5e1;">${rgbToHex(currentColor)}</span>
      </div>

      <div style="width: 1px; height: 22px; background: #334155;"></div>

      <!-- 4. Typography Buttons: Bold, Italic, Underline, Strikethrough -->
      <button id="esr-ctx-bold" class="canva-ribbon-btn" style="${getBtnStyle(isBold)}" title="Bold (B)">
        <b>B</b>
      </button>
      <button id="esr-ctx-italic" class="canva-ribbon-btn" style="${getBtnStyle(isItalic)}" title="Italic (I)">
        <i>I</i>
      </button>
      <button id="esr-ctx-underline" class="canva-ribbon-btn" style="${getBtnStyle(isUnderline)}" title="Underline (U)">
        <u>U</u>
      </button>
      <button id="esr-ctx-strike" class="canva-ribbon-btn" style="${getBtnStyle(isStrike)}" title="Strikethrough (S)">
        <s>S</s>
      </button>

      <!-- 5. aA Casing Formatter -->
      <button id="esr-ctx-case" class="canva-ribbon-btn" style="${getBtnStyle(textTransform !== 'none')}" title="Toggle Case: UPPERCASE / Capitalize / lowercase">
        <span style="font-weight: 800; font-size: 0.75rem;">aA</span>
        <span style="font-size: 0.62rem; color: #94a3b8; margin-left: 2px;">${textTransform === 'uppercase' ? 'UP' : textTransform === 'capitalize' ? 'Cap' : textTransform === 'lowercase' ? 'low' : 'Normal'}</span>
      </button>

      <div style="width: 1px; height: 22px; background: #334155;"></div>

      <!-- 6. Alignment -->
      <div style="display: flex; align-items: center; background: #1e293b; border: 1px solid #475569; border-radius: 6px; overflow: hidden;">
        <button id="esr-ctx-align-left" style="${getAlignBtnStyle(currentAlign === 'left')}" title="Align Left">⫷</button>
        <button id="esr-ctx-align-center" style="${getAlignBtnStyle(currentAlign === 'center')}" title="Align Center">≡</button>
        <button id="esr-ctx-align-right" style="${getAlignBtnStyle(currentAlign === 'right')}" title="Align Right">⫸</button>
      </div>

      <!-- 7. Move / Nudge Controls -->
      <div style="display: flex; align-items: center; gap: 2px; background: #1e293b; border: 1px solid #475569; border-radius: 6px; padding: 2px 5px;" title="Nudge Move (Hold Shift for 10px)">
        <span style="font-size: 0.68rem; color: #94a3b8; font-weight: 700;">Move:</span>
        <button class="esr-nudge-btn" data-dir="left" style="${getNudgeStyle()}" title="Move Left (←)">←</button>
        <button class="esr-nudge-btn" data-dir="up" style="${getNudgeStyle()}" title="Move Up (↑)">↑</button>
        <button class="esr-nudge-btn" data-dir="down" style="${getNudgeStyle()}" title="Move Down (↓)">↓</button>
        <button class="esr-nudge-btn" data-dir="right" style="${getNudgeStyle()}" title="Move Right (→)">→</button>
        <span id="esr-nudge-coords" style="font-size: 0.65rem; color: #cbd5e1; margin-left: 3px; font-family: monospace;">(${currentX}, ${currentY})</span>
        <button id="esr-ctx-reset-pos" style="background: none; border: none; color: #94a3b8; font-size: 0.7rem; cursor: pointer; margin-left: 2px;" title="Reset Position to (0, 0)">↺</button>
      </div>

      <div style="width: 1px; height: 22px; background: #334155;"></div>

      ${activeElem.id.startsWith('custom_') ? `
        <button id="esr-ctx-delete-elem" style="background: #ef4444; color: #ffffff; border: none; padding: 3px 8px; border-radius: 5px; font-size: 0.72rem; font-weight: 700; cursor: pointer;" title="Delete Custom Element">
          Delete
        </button>
      ` : ''}

      <button id="esr-ctx-deselect" style="background: none; border: none; color: #94a3b8; font-size: 1rem; cursor: pointer; padding: 2px 6px;" title="Deselect Element">Close</button>
    `;
  }

  function getBtnStyle(isActive) {
    return `background: ${isActive ? '#2563eb' : '#1e293b'}; color: ${isActive ? '#ffffff' : '#cbd5e1'}; border: 1px solid ${isActive ? '#3b82f6' : '#475569'}; border-radius: 6px; padding: 3px 8px; font-size: 0.74rem; cursor: pointer; font-weight: 700; min-height: 28px; display: inline-flex; align-items: center; justify-content: center;`;
  }

  function getAlignBtnStyle(isActive) {
    return `background: ${isActive ? '#2563eb' : 'none'}; color: ${isActive ? '#ffffff' : '#cbd5e1'}; border: none; padding: 3px 8px; font-size: 0.75rem; cursor: pointer; font-weight: 700;`;
  }

  function getNudgeStyle() {
    return `background: #334155; border: none; color: #ffffff; padding: 1px 5px; border-radius: 3px; font-size: 0.75rem; cursor: pointer; font-weight: 800;`;
  }

  // Render Full Page Layout
  container.innerHTML = `
    <div class="esr-view-wrapper erp-fade-in" style="display: flex; flex-direction: column; min-height: calc(100vh - 65px); background: var(--bg-main, #0f172a);">
      
      <!-- Top Action Bar -->
      <div style="background: var(--card-bg, #1e293b); border-bottom: 1px solid var(--card-border, #334155); padding: 0.75rem 1.5rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; z-index: 80;">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <div style="width: 38px; height: 38px; border-radius: 8px; background: rgba(37,99,235,0.15); color: #3b82f6; display: flex; align-items: center; justify-content: center;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
            </svg>
          </div>
          <div>
            <h2 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main, #ffffff); margin: 0; display: flex; align-items: center; gap: 0.5rem;">
              <span>Equipment Service Report</span>
              <span style="font-size: 0.65rem; background: rgba(16,185,129,0.2); color: #10b981; padding: 2px 6px; border-radius: 4px; font-weight: 700;">A4 READY</span>
            </h2>
            <p style="font-size: 0.75rem; color: var(--text-muted, #94a3b8); margin: 0.15rem 0 0 0;">
              Full customizable report sheet • Edit text, fonts, colors, drag positions & print
            </p>
          </div>
        </div>

        <!-- Action Buttons in Top Right Corner -->
        <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
          
          <!-- Zoom Fit / 100% Toggle -->
          <button id="esr-zoom-btn" class="erp-btn" style="background: rgba(255,255,255,0.08); color: var(--text-main, #ffffff); border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; padding: 0.45rem 0.75rem; font-size: 0.78rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.35rem;" title="Toggle Zoom Fit to Screen">
            <span>${isFitMode ? '100% Size' : 'Fit Screen'}</span>
          </button>

          <!-- PREMIUM PEN BUTTON (Edit Layout Toggle) -->
          <button id="esr-toggle-edit-btn" class="erp-btn" style="background: ${isEditMode ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)'}; color: #ffffff; border: none; border-radius: 6px; padding: 0.45rem 0.95rem; font-size: 0.8rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 0.45rem; box-shadow: 0 3px 10px rgba(37,99,235,0.3); transition: all 0.15s ease;" title="Customize layout, edit text, drag positions & change fonts">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            <span id="esr-edit-btn-text">${isEditMode ? 'Finish Editing' : 'Edit Layout'}</span>
          </button>

          <!-- PRINT / EXPORT BUTTON -->
          <button id="esr-print-btn" class="erp-btn" style="background: #0f172a; color: #ffffff; border: 1px solid #475569; border-radius: 6px; padding: 0.45rem 0.95rem; font-size: 0.8rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 0.45rem; transition: all 0.15s ease;" title="Print clean A4 Document">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"></polyline>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
              <rect x="6" y="14" width="12" height="8"></rect>
            </svg>
            <span>Print Report</span>
          </button>

          <!-- SAVE LAYOUT BUTTON -->
          <button id="esr-save-btn" class="erp-btn" style="background: #10b981; color: #ffffff; border: none; border-radius: 6px; padding: 0.45rem 0.95rem; font-size: 0.8rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 0.45rem; box-shadow: 0 3px 10px rgba(16,185,129,0.3); transition: all 0.15s ease;" title="Save all custom texts, fonts and positions">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
              <polyline points="17 21 17 13 7 13 7 21"></polyline>
              <polyline points="7 3 7 8 15 8"></polyline>
            </svg>
            <span>Save</span>
          </button>

          <!-- RESET DEFAULT BUTTON -->
          <button id="esr-reset-btn" class="erp-btn" style="background: transparent; color: #94a3b8; border: 1px solid #475569; border-radius: 6px; padding: 0.45rem 0.65rem; font-size: 0.78rem; font-weight: 600; cursor: pointer;" title="Reset to original template layout">
            ↺ Reset
          </button>

        </div>
      </div>

      <!-- TOP DYNAMIC CONTEXTUAL EDITING RIBBON -->
      <div id="esr-ribbon-bar" style="min-height: 48px; background: #0f172a; border-bottom: 1px solid #1e293b; display: ${isEditMode ? 'flex' : 'none'}; align-items: center; padding: 0.35rem 1.25rem; overflow-x: auto; gap: 0.65rem; z-index: 75; box-shadow: 0 2px 8px rgba(0,0,0,0.25); flex-shrink: 0;">
        ${renderRibbonHtml()}
      </div>

      <!-- CANVAS BACKDROP & A4 SHEET WRAPPER -->
      <div id="esr-canvas-backdrop" style="flex: 1; overflow: auto; padding: 2rem 1rem; display: flex; justify-content: center; align-items: flex-start; background: #334155; -webkit-overflow-scrolling: touch;">
        <div id="esr-zoom-container" style="transition: transform 0.2s ease, margin 0.2s ease; transform-origin: top center;">
          ${renderDocumentHtml(false)}
        </div>
      </div>

    </div>

    <!-- Inline Styles for Interactive Editing & Bounding Boxes -->
    <style>
      .esr-row-strip {
        display: flex !important;
        align-items: baseline !important;
        gap: 8px !important;
        position: relative !important;
        width: 100% !important;
      }
      .esr-field-label {
        min-width: 175px !important;
        width: 175px !important;
        display: inline-flex !important;
        justify-content: space-between !important;
        align-items: baseline !important;
        flex-shrink: 0 !important;
        white-space: nowrap !important;
        flex-wrap: nowrap !important;
      }
      .esr-dots-elem,
      [data-elem-id$="_dots"],
      [data-elem-id*="_dots_"],
      [data-elem-id$="_line"] {
        overflow: hidden !important;
        white-space: nowrap !important;
        text-overflow: clip !important;
      }
      .esr-dots-elem .esr-editable-content,
      [data-elem-id$="_dots"] .esr-editable-content,
      [data-elem-id*="_dots_"] .esr-editable-content,
      [data-elem-id$="_line"] .esr-editable-content {
        overflow: hidden !important;
        white-space: nowrap !important;
        word-break: keep-all !important;
        text-overflow: clip !important;
        display: block !important;
        width: 100% !important;
      }
      .esr-editable-content {
        cursor: text;
        white-space: pre-wrap !important;
        word-break: break-word !important;
        display: inline-block;
        min-width: 14px;
        transition: background 0.12s ease;
      }
      .esr-editable-content:hover {
        background: rgba(59, 130, 246, 0.05);
        outline: 1px dashed rgba(59, 130, 246, 0.35);
        border-radius: 2px;
      }
      .esr-editable-content:focus {
        background: #ffffff;
        box-shadow: 0 0 0 2px #2563eb;
        border-radius: 2px;
        outline: none;
      }
      .esr-elem-wrapper {
        position: relative;
        display: inline-block;
        transition: background 0.12s ease;
      }
      .esr-elem-wrapper .esr-drag-handle {
        position: absolute;
        top: -18px;
        right: -4px;
        width: 18px;
        height: 18px;
        background: #2563eb;
        color: #ffffff;
        border-radius: 4px;
        display: none;
        align-items: center;
        justify-content: center;
        cursor: grab;
        font-size: 11px;
        font-weight: bold;
        z-index: 50;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        user-select: none;
        transition: transform 0.1s ease, background 0.1s ease;
      }
      .esr-sheet.edit-mode-active .esr-elem-wrapper.hoverable {
        cursor: text;
        transition: background 0.12s ease;
      }
      .esr-sheet.edit-mode-active .esr-elem-wrapper.hoverable:hover {
        background: rgba(59, 130, 246, 0.06);
        outline: 1px dashed rgba(59, 130, 246, 0.5);
        border-radius: 3px;
      }
      .esr-sheet.edit-mode-active .esr-elem-wrapper.selected {
        outline: 2px solid #2563eb !important;
        background: rgba(59, 130, 246, 0.08) !important;
        border-radius: 3px;
        z-index: 25;
      }
      .esr-sheet.edit-mode-active .esr-elem-wrapper.selected .esr-drag-handle,
      .esr-sheet.edit-mode-active .esr-elem-wrapper:hover .esr-drag-handle {
        display: flex !important;
      }
      .esr-drag-handle:hover {
        background: #1d4ed8;
        transform: scale(1.15);
      }
      .esr-drag-handle:active {
        cursor: grabbing;
      }
      .esr-sheet.edit-mode-active .esr-editable-content:focus {
        background: #ffffff;
        box-shadow: 0 0 0 2px #2563eb;
        border-radius: 2px;
      }
      @media print {
        body * {
          visibility: hidden !important;
        }
        #esr-printable-sheet, #esr-printable-sheet * {
          visibility: visible !important;
        }
        #esr-printable-sheet {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 10mm 15mm !important;
          box-shadow: none !important;
        }
        .esr-drag-handle {
          display: none !important;
        }
      }
    </style>
  `;

  // DOM Elements
  const zoomBtn = container.querySelector('#esr-zoom-btn');
  const toggleEditBtn = container.querySelector('#esr-toggle-edit-btn');
  const editBtnText = container.querySelector('#esr-edit-btn-text');
  const printBtn = container.querySelector('#esr-print-btn');
  const saveBtn = container.querySelector('#esr-save-btn');
  const resetBtn = container.querySelector('#esr-reset-btn');
  const ribbonBar = container.querySelector('#esr-ribbon-bar');
  const zoomContainer = container.querySelector('#esr-zoom-container');

  function updateZoom() {
    if (!zoomContainer) return;
    if (isFitMode) {
      const availWidth = window.innerWidth <= 768 ? window.innerWidth - 30 : window.innerWidth - 320;
      const targetWidth = 794;
      const scale = Math.min(1, Math.max(0.4, availWidth / targetWidth));
      zoomContainer.style.transform = `scale(${scale})`;
      const approxHeight = 1123;
      zoomContainer.style.marginBottom = `-${Math.round((1 - scale) * approxHeight)}px`;
      if (zoomBtn) zoomBtn.innerHTML = '<span>100% Size</span>';
    } else {
      zoomContainer.style.transform = 'none';
      zoomContainer.style.marginBottom = '0';
      if (zoomBtn) zoomBtn.innerHTML = '<span>Fit Screen</span>';
    }
  }

  const handleWindowResize = () => {
    if (!container.isConnected) {
      window.removeEventListener('resize', handleWindowResize);
      return;
    }
    updateZoom();
  };
  updateZoom();
  window.addEventListener('resize', handleWindowResize);

  if (zoomBtn) {
    zoomBtn.onclick = () => {
      isFitMode = !isFitMode;
      updateZoom();
    };
  }

  // Refresh Ribbon UI
  function refreshRibbon() {
    if (!ribbonBar) return;
    ribbonBar.style.display = isEditMode ? 'flex' : 'none';
    ribbonBar.innerHTML = renderRibbonHtml();
    attachRibbonEvents();
  }

  // Toggle Edit Mode
  function setEditMode(active) {
    syncLiveDomToConfig();
    isEditMode = active;
    editBtnText.textContent = isEditMode ? 'Finish Editing' : 'Edit Layout';
    toggleEditBtn.style.background = isEditMode ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)';
    
    const sheet = container.querySelector('#esr-printable-sheet');
    if (sheet) {
      if (isEditMode) {
        sheet.classList.add('edit-mode-active');
      } else {
        sheet.classList.remove('edit-mode-active');
        selectedElemId = null;
        sheet.querySelectorAll('.esr-elem-wrapper').forEach(w => w.classList.remove('selected'));
      }

      sheet.querySelectorAll('.esr-editable-content').forEach(content => {
        content.setAttribute('contenteditable', 'true');
      });

      sheet.querySelectorAll('.esr-drag-handle').forEach(handle => {
        handle.style.display = isEditMode ? 'flex' : 'none';
      });

      sheet.querySelectorAll('.esr-elem-wrapper').forEach(w => {
        if (isEditMode) {
          w.classList.add('hoverable');
        } else {
          w.classList.remove('hoverable');
        }
      });
    }

    refreshRibbon();
    if (!isEditMode) {
      saveConfig(true);
    }
  }

  if (toggleEditBtn) {
    toggleEditBtn.onclick = (e) => {
      e.stopPropagation();
      setEditMode(!isEditMode);
    };
  }

  // Print Document - WYSIWYG printing directly from live on-screen edited document
  if (printBtn) {
    printBtn.onclick = () => {
      // 1. Sync live DOM text into reportConfig and save
      syncLiveDomToConfig();
      saveConfig(true);

      // 2. Clone the live sheet directly from the screen for 100% WYSIWYG fidelity
      const liveSheet = container.querySelector('#esr-printable-sheet');
      let printHtml = '';

      if (liveSheet) {
        const clone = liveSheet.cloneNode(true);
        clone.classList.remove('edit-mode-active');
        clone.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
        clone.querySelectorAll('.hoverable').forEach(el => el.classList.remove('hoverable'));
        clone.querySelectorAll('.esr-drag-handle').forEach(el => el.remove());
        clone.querySelectorAll('[contenteditable]').forEach(el => {
          el.removeAttribute('contenteditable');
          el.style.outline = 'none';
          el.style.background = 'transparent';
          el.style.boxShadow = 'none';
        });
        clone.querySelectorAll('.esr-elem-wrapper').forEach(el => {
          el.classList.remove('selected', 'hoverable');
          el.style.outline = 'none';
          el.style.background = 'transparent';
        });
        clone.querySelectorAll('[data-elem-id$="_dots"], [data-elem-id*="_dots_"], [data-elem-id$="_line"]').forEach(el => {
          el.style.overflow = 'hidden';
          el.style.whiteSpace = 'nowrap';
          el.style.textOverflow = 'clip';
          const cnt = el.querySelector('.esr-editable-content');
          if (cnt) {
            cnt.style.overflow = 'hidden';
            cnt.style.whiteSpace = 'nowrap';
            cnt.style.wordBreak = 'keep-all';
            cnt.style.textOverflow = 'clip';
            cnt.style.display = 'block';
            cnt.style.width = '100%';
          }
        });
        clone.style.width = '100%';
        clone.style.maxWidth = '100%';
        clone.style.minHeight = 'auto';
        clone.style.height = 'auto';
        clone.style.padding = '0';
        clone.style.boxShadow = 'none';
        clone.style.border = 'none';
        clone.style.margin = '0 auto';
        clone.style.transform = 'none';
        printHtml = clone.outerHTML;
      } else {
        printHtml = renderDocumentHtml(true);
      }

      const printStyles = `
        @page {
          size: A4 portrait;
          margin: 8mm 12mm;
        }
        * {
          box-sizing: border-box !important;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          color: #000000 !important;
          font-family: ${reportConfig.fontFamily || 'Arial, sans-serif'};
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .esr-sheet {
          width: 100% !important;
          max-width: 100% !important;
          min-height: auto !important;
          height: auto !important;
          box-shadow: none !important;
          border: none !important;
          padding: 0 !important;
          margin: 0 auto !important;
          background: #ffffff !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .esr-row-strip {
          display: flex !important;
          align-items: baseline !important;
          gap: 8px !important;
          position: relative !important;
          width: 100% !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .esr-field-label {
          min-width: 175px !important;
          width: 175px !important;
          display: inline-flex !important;
          justify-content: space-between !important;
          align-items: baseline !important;
          flex-shrink: 0 !important;
          white-space: nowrap !important;
          flex-wrap: nowrap !important;
        }
        .esr-elem-wrapper {
          position: relative !important;
          display: inline-block !important;
          outline: none !important;
          background: transparent !important;
        }
        .esr-editable-content {
          white-space: pre-wrap !important;
          word-break: break-word !important;
          display: inline-block !important;
          outline: none !important;
          border: none !important;
          background: transparent !important;
        }
        .esr-dots-elem,
        [data-elem-id$="_dots"],
        [data-elem-id*="_dots_"],
        [data-elem-id$="_line"] {
          overflow: hidden !important;
          white-space: nowrap !important;
          text-overflow: clip !important;
        }
        .esr-dots-elem .esr-editable-content,
        [data-elem-id$="_dots"] .esr-editable-content,
        [data-elem-id*="_dots_"] .esr-editable-content,
        [data-elem-id$="_line"] .esr-editable-content {
          overflow: hidden !important;
          white-space: nowrap !important;
          word-break: keep-all !important;
          text-overflow: clip !important;
          display: block !important;
          width: 100% !important;
        }
        .esr-drag-handle {
          display: none !important;
        }
      `;
      printHtmlDocument('Tech Tribe Solution - Equipment Service Report', printHtml, printStyles);
    };
  }

  // Save Config
  if (saveBtn) {
    saveBtn.onclick = () => {
      syncLiveDomToConfig();
      saveConfig(false);
    };
  }

  // Reset Default
  if (resetBtn) {
    resetBtn.onclick = () => {
      if (confirm('Reset Equipment Service Report to default template?')) {
        reportConfig = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        selectedElemId = null;
        saveConfig(true);
        zoomContainer.innerHTML = renderDocumentHtml(false);
        attachDocumentEvents();
        refreshRibbon();
        showToast('Template reset to default', 'info');
      }
    };
  }

  // Key listener reference for keyboard nudge cleanup
  let onKeyNudgeHandler = null;

  // Attach Document Interactive Events
  function attachDocumentEvents() {
    const sheet = container.querySelector('#esr-printable-sheet');
    if (!sheet) return;

    // Deselect when clicking blank canvas space
    sheet.onclick = (e) => {
      if (!isEditMode) return;
      if (!e.target.closest('.esr-elem-wrapper')) {
        selectedElemId = null;
        sheet.querySelectorAll('.esr-elem-wrapper').forEach(w => w.classList.remove('selected'));
        refreshRibbon();
      }
    };

    // Handle Element Selection without destroying DOM
    sheet.querySelectorAll('.esr-elem-wrapper').forEach(wrapper => {
      wrapper.addEventListener('click', (e) => {
        if (!isEditMode) return;
        const elemId = wrapper.getAttribute('data-elem-id');
        if (selectedElemId !== elemId) {
          selectedElemId = elemId;
          sheet.querySelectorAll('.esr-elem-wrapper').forEach(w => w.classList.remove('selected'));
          wrapper.classList.add('selected');
          refreshRibbon();
        }
      });

      // Inline Content Editing Sync without closing or reloading
      wrapper.querySelectorAll('.esr-editable-content').forEach(contentNode => {
        contentNode.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const sel = window.getSelection();
            if (!sel.rangeCount) return;
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const br = document.createElement('br');
            range.insertNode(br);

            // Move caret right after the inserted <br>
            const newRange = document.createRange();
            newRange.setStartAfter(br);
            newRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(newRange);

            // Trigger input event to update model and auto-save
            contentNode.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });

        contentNode.addEventListener('input', () => {
          const elemId = wrapper.getAttribute('data-elem-id');
          const elem = getElementById(elemId);
          if (elem) {
            elem.text = contentNode.innerHTML;
            saveConfig(true); // Silent save to localStorage only
          }
        });

        contentNode.addEventListener('blur', () => {
          saveConfig(true);
        });
      });

      // Free Mouse Dragging using Handle
      const handle = wrapper.querySelector('.esr-drag-handle');
      if (handle) {
        handle.addEventListener('mousedown', (e) => {
          if (!isEditMode) return;
          e.preventDefault();
          e.stopPropagation();

          const elemId = wrapper.getAttribute('data-elem-id');
          const elem = getElementById(elemId);
          if (!elem) return;

          isDragging = true;
          selectedElemId = elemId;
          sheet.querySelectorAll('.esr-elem-wrapper').forEach(w => w.classList.remove('selected'));
          wrapper.classList.add('selected');
          refreshRibbon();

          dragStartX = e.clientX;
          dragStartY = e.clientY;
          initialOffsetX = elem.offsetX || 0;
          initialOffsetY = elem.offsetY || 0;

          const onMouseMove = (moveEvent) => {
            if (!isDragging) return;
            const dx = Math.round(moveEvent.clientX - dragStartX);
            const dy = Math.round(moveEvent.clientY - dragStartY);
            elem.offsetX = initialOffsetX + dx;
            elem.offsetY = initialOffsetY + dy;
            wrapper.style.transform = `translate(${elem.offsetX}px, ${elem.offsetY}px)`;
            const coordsSpan = ribbonBar.querySelector('#esr-nudge-coords');
            if (coordsSpan) coordsSpan.textContent = `(${elem.offsetX}, ${elem.offsetY})`;
          };

          const onMouseUp = () => {
            if (isDragging) {
              isDragging = false;
              window.removeEventListener('mousemove', onMouseMove);
              window.removeEventListener('mouseup', onMouseUp);
              saveConfig(true);
            }
          };

          window.addEventListener('mousemove', onMouseMove);
          window.addEventListener('mouseup', onMouseUp);
        });
      }
    });

    // Keyboard Arrow Keys Nudge
    if (onKeyNudgeHandler) {
      window.removeEventListener('keydown', onKeyNudgeHandler);
    }
    onKeyNudgeHandler = (e) => {
      if (!isEditMode || !selectedElemId) return;
      if (document.activeElement && document.activeElement.isContentEditable) return;
      const activeElem = getElementById(selectedElemId);
      if (!activeElem) return;

      const step = e.shiftKey ? 10 : 1;
      let handled = false;
      if (e.key === 'ArrowLeft') { activeElem.offsetX = (activeElem.offsetX || 0) - step; handled = true; }
      else if (e.key === 'ArrowRight') { activeElem.offsetX = (activeElem.offsetX || 0) + step; handled = true; }
      else if (e.key === 'ArrowUp') { activeElem.offsetY = (activeElem.offsetY || 0) - step; handled = true; }
      else if (e.key === 'ArrowDown') { activeElem.offsetY = (activeElem.offsetY || 0) + step; handled = true; }

      if (handled) {
        e.preventDefault();
        updateElementStylesInDom(activeElem);
        const coordsSpan = ribbonBar.querySelector('#esr-nudge-coords');
        if (coordsSpan) coordsSpan.textContent = `(${activeElem.offsetX || 0}, ${activeElem.offsetY || 0})`;
      }
    };
    window.addEventListener('keydown', onKeyNudgeHandler);
  }

  // Attach Ribbon Controls Events
  function attachRibbonEvents() {
    const activeElem = selectedElemId ? getElementById(selectedElemId) : null;

    // Add Custom Text Box Button
    const addTextBtn = ribbonBar.querySelector('#esr-add-text-btn');
    if (addTextBtn) {
      addTextBtn.onclick = () => {
        const newId = `custom_text_${Date.now()}`;
        if (!Array.isArray(reportConfig.customElements)) {
          reportConfig.customElements = [];
        }
        reportConfig.customElements.push({
          id: newId,
          name: 'Custom Note / Field',
          type: 'text',
          text: 'Double click to edit custom text',
          fontSize: 13,
          fontFamily: reportConfig.fontFamily || 'Arial, sans-serif',
          color: '#000000',
          bold: false,
          italic: false,
          underline: false,
          strike: false,
          textTransform: 'none',
          align: 'left',
          offsetX: 0,
          offsetY: 0,
          marginBottom: 10
        });
        selectedElemId = newId;
        saveConfig(true);
        zoomContainer.innerHTML = renderDocumentHtml(false);
        attachDocumentEvents();
        refreshRibbon();
        showToast('New text box added', 'info');
      };
    }

    if (!activeElem) return;

    // 1. Font Family
    const fontSelect = ribbonBar.querySelector('#esr-ctx-font-family');
    if (fontSelect) {
      fontSelect.onchange = (e) => {
        activeElem.fontFamily = e.target.value;
        updateElementStylesInDom(activeElem);
      };
    }

    // 2. Font Size
    const sizeDec = ribbonBar.querySelector('#esr-ctx-size-dec');
    const sizeInc = ribbonBar.querySelector('#esr-ctx-size-inc');
    const sizeInput = ribbonBar.querySelector('#esr-ctx-size-input');

    if (sizeDec) {
      sizeDec.onclick = () => {
        activeElem.fontSize = Math.max(8, (activeElem.fontSize || 13) - 1);
        if (sizeInput) sizeInput.value = activeElem.fontSize;
        updateElementStylesInDom(activeElem);
      };
    }

    if (sizeInc) {
      sizeInc.onclick = () => {
        activeElem.fontSize = Math.min(72, (activeElem.fontSize || 13) + 1);
        if (sizeInput) sizeInput.value = activeElem.fontSize;
        updateElementStylesInDom(activeElem);
      };
    }

    if (sizeInput) {
      sizeInput.onchange = (e) => {
        const val = parseInt(e.target.value, 10);
        if (!isNaN(val) && val >= 8 && val <= 72) {
          activeElem.fontSize = val;
          updateElementStylesInDom(activeElem);
        }
      };
    }

    // 3. Color Picker
    const colorPicker = ribbonBar.querySelector('#esr-ctx-color');
    if (colorPicker) {
      colorPicker.oninput = (e) => {
        activeElem.color = e.target.value;
        updateElementStylesInDom(activeElem);
      };
      colorPicker.onchange = (e) => {
        activeElem.color = e.target.value;
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    // 4. Bold / Italic / Underline / Strike
    const boldBtn = ribbonBar.querySelector('#esr-ctx-bold');
    if (boldBtn) {
      boldBtn.onclick = () => {
        activeElem.bold = !activeElem.bold;
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    const italicBtn = ribbonBar.querySelector('#esr-ctx-italic');
    if (italicBtn) {
      italicBtn.onclick = () => {
        activeElem.italic = !activeElem.italic;
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    const underlineBtn = ribbonBar.querySelector('#esr-ctx-underline');
    if (underlineBtn) {
      underlineBtn.onclick = () => {
        activeElem.underline = !activeElem.underline;
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    const strikeBtn = ribbonBar.querySelector('#esr-ctx-strike');
    if (strikeBtn) {
      strikeBtn.onclick = () => {
        activeElem.strike = !activeElem.strike;
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    // 5. Casing
    const caseBtn = ribbonBar.querySelector('#esr-ctx-case');
    if (caseBtn) {
      caseBtn.onclick = () => {
        const order = ['none', 'uppercase', 'capitalize', 'lowercase'];
        const cur = activeElem.textTransform || 'none';
        const nextIndex = (order.indexOf(cur) + 1) % order.length;
        activeElem.textTransform = order[nextIndex];
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    // 6. Alignments
    const alignLeft = ribbonBar.querySelector('#esr-ctx-align-left');
    const alignCenter = ribbonBar.querySelector('#esr-ctx-align-center');
    const alignRight = ribbonBar.querySelector('#esr-ctx-align-right');

    if (alignLeft) {
      alignLeft.onclick = () => {
        activeElem.align = 'left';
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }
    if (alignCenter) {
      alignCenter.onclick = () => {
        activeElem.align = 'center';
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }
    if (alignRight) {
      alignRight.onclick = () => {
        activeElem.align = 'right';
        updateElementStylesInDom(activeElem);
        refreshRibbon();
      };
    }

    // 7. Nudge Controls
    ribbonBar.querySelectorAll('.esr-nudge-btn').forEach(btn => {
      btn.onclick = (e) => {
        const dir = btn.getAttribute('data-dir');
        const step = e.shiftKey ? 10 : 2;
        if (dir === 'left') activeElem.offsetX = (activeElem.offsetX || 0) - step;
        if (dir === 'right') activeElem.offsetX = (activeElem.offsetX || 0) + step;
        if (dir === 'up') activeElem.offsetY = (activeElem.offsetY || 0) - step;
        if (dir === 'down') activeElem.offsetY = (activeElem.offsetY || 0) + step;
        updateElementStylesInDom(activeElem);
        const coordsSpan = ribbonBar.querySelector('#esr-nudge-coords');
        if (coordsSpan) coordsSpan.textContent = `(${activeElem.offsetX || 0}, ${activeElem.offsetY || 0})`;
      };
    });

    const resetPosBtn = ribbonBar.querySelector('#esr-ctx-reset-pos');
    if (resetPosBtn) {
      resetPosBtn.onclick = () => {
        activeElem.offsetX = 0;
        activeElem.offsetY = 0;
        updateElementStylesInDom(activeElem);
        const coordsSpan = ribbonBar.querySelector('#esr-nudge-coords');
        if (coordsSpan) coordsSpan.textContent = `(0, 0)`;
      };
    }

    // Delete Custom Element
    const deleteElemBtn = ribbonBar.querySelector('#esr-ctx-delete-elem');
    if (deleteElemBtn) {
      deleteElemBtn.onclick = () => {
        reportConfig.customElements = (reportConfig.customElements || []).filter(e => e.id !== activeElem.id);
        selectedElemId = null;
        saveConfig(true);
        zoomContainer.innerHTML = renderDocumentHtml(false);
        attachDocumentEvents();
        refreshRibbon();
        showToast('Element deleted', 'info');
      };
    }

    // Deselect
    const deselectBtn = ribbonBar.querySelector('#esr-ctx-deselect');
    if (deselectBtn) {
      deselectBtn.onclick = () => {
        selectedElemId = null;
        const sheet = container.querySelector('#esr-printable-sheet');
        if (sheet) {
          sheet.querySelectorAll('.esr-elem-wrapper').forEach(w => w.classList.remove('selected'));
        }
        refreshRibbon();
      };
    }
  }

  // Initial Attach
  attachDocumentEvents();
  attachRibbonEvents();
}
