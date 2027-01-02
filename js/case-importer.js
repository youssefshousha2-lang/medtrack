/* ==========================================================================
   MEDTRACK – Automatic Word (.docx) & PDF (.pdf) Clinical Case Importer
   - 100% Client-Side: Works on MEDTRACK.exe, iPhone Safari, Android & Web
   - Pure-JS ZIP + XML extractor for .docx (offline, English & Arabic UTF-8)
   - Mozilla pdf.js + offline FlateDecode fallback for .pdf
   - Smart Medical Parser auto-detects Specialty, Patient, Diagnosis & 5 Sections
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const SPECIALTY_KEYWORDS = [
    { cat: 'Obs & Gyn', keys: ['gravida', 'para', 'lmp', 'edd', 'gestational', 'antenatal', 'preeclampsia', 'eclampsia', 'placenta', 'caesarean', 'cesarean', 'c-section', 'vaginal bleeding', 'menorrhagia', 'amenorrhea', 'ovarian', 'uterine', 'fibroid', 'obstetric', 'gynecolog', 'ectopic', 'postpartum', 'fetal', 'labor', 'labour', 'pregnant', 'pregnancy'] },
    { cat: 'Orthopedics', keys: ['fracture', 'dislocation', 'orthopedic', 'orthopaedic', 'femur', 'tibia', 'humerus', 'radius', 'ulna', 'patella', 'clavicle', 'osteomyelitis', 'osteoarthritis', 'meniscus', 'acl', 'orif', 'cast', 'splint', 'malunion', 'nonunion', 'scoliosis', 'clubfoot', 'hip replacement', 'knee pain', 'joint line'] },
    { cat: 'Neurology & Neurosurgery', keys: ['stroke', 'hemiplegia', 'hemiparesis', 'seizure', 'epilepsy', 'glasgow', 'gcs', 'cranial nerve', 'ataxia', 'neuropathy', 'meningitis', 'subdural', 'epidural', 'intracerebral', 'subarachnoid', 'hydrocephalus', 'brain tumor', 'glioma', 'spinal cord', 'myasthenia', 'guillain', 'parkinson', 'multiple sclerosis', 'headache', 'babinski', 'upper motor neuron', 'lower motor neuron'] },
    { cat: 'ENT', keys: ['otitis', 'csom', 'tympanic', 'tympanoplasty', 'mastoid', 'tonsillitis', 'tonsillectomy', 'adenoid', 'epistaxis', 'sinusitis', 'rhinitis', 'nasal septum', 'deviated septum', 'hoarseness', 'larynx', 'vocal cord', 'vertigo', 'tinnitus', 'audiometry', 'ear discharge', 'otalgia', 'hearing loss', 'pharyngitis'] },
    { cat: 'Ophthalmology', keys: ['visual acuity', 'glaucoma', 'cataract', 'retina', 'retinal', 'cornea', 'corneal', 'conjunctivitis', 'uveitis', 'strabismus', 'squint', 'ptosis', 'fundus', 'fundoscopy', 'intraocular pressure', 'iop', 'slit lamp', 'diabetic retinopathy', 'macular', 'optic disc', 'papilledema'] },
    { cat: 'Urology', keys: ['hematuria', 'haematuria', 'dysuria', 'renal stone', 'nephrolithiasis', 'urolithiasis', 'ureteric', 'hydronephrosis', 'bph', 'prostate', 'prostatic', 'psa', 'bladder', 'varicocele', 'hydrocele', 'testicular', 'scrotal', 'pyelonephritis', 'urinary retention', 'luts', 'foley'] },
    { cat: 'Rheumatology', keys: ['rheumatoid', 'lupus', 'sle', 'ana', 'anti-dsdna', 'anti-ccp', 'vasculitis', 'scleroderma', 'ankylosing', 'spondyloarthritis', 'gout', 'uric acid', 'polyarthritis', 'morning stiffness', 'raynaud', 'malar rash', 'dmard', 'methotrexate', 'behcet', 'sjogren', 'dermatomyositis'] },
    { cat: 'Psychiatry', keys: ['schizophrenia', 'hallucination', 'delusion', 'bipolar', 'mania', 'manic', 'major depressive', 'depression', 'suicidal', 'anxiety', 'ocd', 'ptsd', 'mental status exam', 'mse', 'psychosis', 'antipsychotic', 'ssri', 'mood', 'affect', 'insight', 'judgment', 'substance use'] },
    { cat: 'Pediatrics', keys: ['pediatric', 'paediatric', 'neonate', 'newborn', 'infant', 'apgar', 'birth weight', 'vaccination', 'immunization', 'milestones', 'breastfeeding', 'febrile convulsion', 'bronchiolitis', 'croup', 'kawasaki', 'intussusception', 'pyloric stenosis', 'months old', 'year old child', 'growth chart'] },
    { cat: 'Surgery', keys: ['appendicitis', 'appendectomy', 'cholecystitis', 'cholecystectomy', 'gallstone', 'hernia', 'inguinal', 'laparotomy', 'laparoscopic', 'intestinal obstruction', 'bowel obstruction', 'peritonitis', 'thyroidectomy', 'goiter', 'breast lump', 'mastectomy', 'abscess', 'ulcer', 'varicose vein', 'hemorrhoid', 'fissure', 'fistula', 'diabetic foot', 'gangrene', 'lipoma', 'acute abdomen', 'murphy'] },
    { cat: 'Forensic Medicine', keys: ['forensic', 'medicolegal', 'postmortem', 'autopsy', 'rigor mortis', 'livor mortis', 'algor mortis', 'asphyxia', 'hanging', 'strangulation', 'firearm', 'gunshot', 'stab wound', 'contusion', 'abrasion', 'laceration', 'sexual assault', 'death certificate'] },
    { cat: 'Occupational & Toxicology', keys: ['poisoning', 'toxicity', 'overdose', 'antidote', 'naloxone', 'atropine', 'pralidoxime', 'organophosphate', 'pesticide', 'aluminum phosphide', 'carbon monoxide', 'cohb', 'ethanol', 'methanol', 'corrosive', 'opioid', 'cocaine', 'cannabis', 'snake bite', 'scorpion'] },
    { cat: 'Internal Medicine', keys: ['hypertension', 'diabetes', 'diabetic', 'heart failure', 'myocardial', 'stemi', 'nstemi', 'angina', 'atrial fibrillation', 'pneumonia', 'copd', 'asthma', 'tuberculosis', 'cirrhosis', 'hepatitis', 'ascites', 'jaundice', 'acute kidney injury', 'ckd', 'nephrotic', 'anemia', 'leukemia', 'dka', 'thyrotoxicosis', 'hypothyroidism', 'addison', 'cushing', 'chest pain', 'dyspnea', 'palpitation', 'edema', 'ecg', 'echo'] },
  ];

  // ---- 1. Pure-JS Zero-Dependency .docx (ZIP + XML) Extractor ----
  async function inflateRawBytes(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser does not support built-in DecompressionStream for .docx files.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  }

  function findZipCentralEntries(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    // Locate End of Central Directory (PK\x05\x06) scanning backwards
    let eocdOffset = -1;
    const minOff = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOff; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) throw new Error('Invalid .docx archive (ZIP directory not found).');

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    const entries = {};
    let ptr = cdOffset;
    const decoder = new TextDecoder('utf-8');

    for (let i = 0; i < totalEntries && ptr + 46 <= bytes.length; i++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const uncompSize = view.getUint32(ptr + 24, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOff = view.getUint32(ptr + 42, true);
      const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      const normName = name.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
      entries[normName] = { name: normName, method, compSize, uncompSize, localHeaderOff };
      ptr += 46 + nameLen + extraLen + commentLen;
    }
    return entries;
  }

  async function readZipEntryText(bytes, entry) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const off = entry.localHeaderOff;
    if (view.getUint32(off, true) !== 0x04034b50) {
      throw new Error('Corrupt local ZIP header in .docx file.');
    }
    const localNameLen = view.getUint16(off + 26, true);
    const localExtraLen = view.getUint16(off + 28, true);
    const dataStart = off + 30 + localNameLen + localExtraLen;
    const slice = bytes.subarray(dataStart, dataStart + entry.compSize);

    let raw;
    if (entry.method === 0) raw = slice;
    else if (entry.method === 8) raw = await inflateRawBytes(slice);
    else throw new Error(`Unsupported .docx compression method (${entry.method}).`);

    return new TextDecoder('utf-8').decode(raw);
  }

  function extractTextFromWordXml(xmlStr) {
    const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
    const lines = [];

    function extractParagraph(pNode) {
      const chunks = [];
      const walk = (node) => {
        if (!node) return;
        const name = node.localName || '';
        if (name === 't') {
          chunks.push(node.textContent || '');
          return;
        }
        if (name === 'tab') {
          chunks.push('  ');
          return;
        }
        if (name === 'br' || name === 'cr') {
          chunks.push('\n');
          return;
        }
        for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
      };
      walk(pNode);
      return chunks.join('').replace(/[ \t]+/g, ' ').trim();
    }

    const body = doc.getElementsByTagNameNS('*', 'body')[0] || doc.documentElement;
    if (!body) return '';

    const visitBlockContainer = (container) => {
      for (let child = container.firstChild; child; child = child.nextSibling) {
        const ln = child.localName || '';
        if (ln === 'p') {
          const txt = extractParagraph(child);
          if (txt) lines.push(txt);
        } else if (ln === 'tbl') {
          const rows = child.getElementsByTagNameNS('*', 'tr');
          for (let r = 0; r < rows.length; r++) {
            const cells = [];
            const tcs = rows[r].getElementsByTagNameNS('*', 'tc');
            for (let c = 0; c < tcs.length; c++) {
              const ps = tcs[c].getElementsByTagNameNS('*', 'p');
              const cTexts = [];
              for (let p = 0; p < ps.length; p++) {
                const t = extractParagraph(ps[p]);
                if (t) cTexts.push(t);
              }
              if (cTexts.length) cells.push(cTexts.join(' '));
            }
            if (cells.length) lines.push(cells.join(': '));
          }
        } else if (ln === 'sdt' || ln === 'sdtContent') {
          visitBlockContainer(child);
        }
      }
    };
    visitBlockContainer(body);
    return lines.join('\n').trim();
  }

  async function extractDocxText(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const entries = findZipCentralEntries(bytes);
    const docEntry = entries['word/document.xml']
      || Object.keys(entries).map((k) => entries[k]).find((e) => /(?:^|\/)document\.xml$/.test(e.name));
    if (!docEntry) throw new Error('word/document.xml not found — please upload a valid .docx Word document.');
    const xmlStr = await readZipEntryText(bytes, docEntry);
    return extractTextFromWordXml(xmlStr);
  }

  // ---- 2. PDF Text Extractor (pdf.js + Offline FlateDecode Fallback) ----
  let pdfJsPromise = null;
  function loadPdfJs() {
    if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.async = true;
      script.onload = () => {
        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(global.pdfjsLib);
        } else {
          reject(new Error('pdf.js failed to initialize'));
        }
      };
      script.onerror = () => reject(new Error('Offline or pdf.js CDN unreachable'));
      document.head.appendChild(script);
    });
    return pdfJsPromise;
  }

  async function extractPdfTextOfflineFallback(arrayBuffer) {
    // Lightweight offline fallback for uncompressed or FlateDecode PDF streams
    const bytes = new Uint8Array(arrayBuffer);
    const latin = new TextDecoder('latin1').decode(bytes);
    const chunks = [];

    const extractOperators = (content) => {
      const out = [];
      const tjRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
      let m;
      while ((m = tjRegex.exec(content)) !== null) {
        if (m[1]) {
          out.push(m[1].replace(/\\n/g, '\n').replace(/\\r/g, '').replace(/\\([()\\])/g, '$1'));
        } else if (m[2]) {
          const inner = m[2].match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) || [];
          out.push(inner.map((s) => s.slice(1, -1).replace(/\\([()\\])/g, '$1')).join(''));
        }
      }
      return out.join(' ').replace(/\s+/g, ' ').trim();
    };

    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let sm;
    while ((sm = streamRegex.exec(latin)) !== null) {
      const rawStr = sm[1];
      const headerSlice = latin.slice(Math.max(0, sm.index - 220), sm.index);
      if (/\/FlateDecode/.test(headerSlice) && typeof DecompressionStream !== 'undefined') {
        try {
          const buf = new Uint8Array(rawStr.length);
          for (let i = 0; i < rawStr.length; i++) buf[i] = rawStr.charCodeAt(i) & 0xff;
          const ds = new DecompressionStream('deflate');
          const w = ds.writable.getWriter();
          w.write(buf);
          w.close();
          const inflated = await new Response(ds.readable).arrayBuffer();
          const txt = extractOperators(new TextDecoder('latin1').decode(inflated));
          if (txt.length > 3) chunks.push(txt);
        } catch (_) {}
      } else {
        const txt = extractOperators(rawStr);
        if (txt.length > 3) chunks.push(txt);
      }
    }
    return chunks.join('\n').trim();
  }

  async function extractPdfText(arrayBuffer) {
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) }).promise;
      const pages = [];
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const tc = await page.getTextContent();
        let lastY = null;
        let line = [];
        const pageLines = [];
        for (const item of tc.items) {
          const str = item.str || '';
          const y = item.transform ? Math.round(item.transform[5]) : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            if (line.length) pageLines.push(line.join(' ').replace(/\s+/g, ' ').trim());
            line = [];
          }
          if (str.trim()) line.push(str);
          if (y !== null) lastY = y;
        }
        if (line.length) pageLines.push(line.join(' ').replace(/\s+/g, ' ').trim());
        if (pageLines.length) pages.push(pageLines.join('\n'));
      }
      return pages.join('\n\n').trim();
    } catch (_) {
      return extractPdfTextOfflineFallback(arrayBuffer);
    }
  }

  async function extractTextFromFile(file) {
    const name = (file && file.name) || '';
    const lower = name.toLowerCase();
    const buf = await file.arrayBuffer();

    if (lower.endsWith('.docx')) {
      return extractDocxText(buf);
    }
    if (lower.endsWith('.pdf')) {
      return extractPdfText(buf);
    }
    if (lower.endsWith('.txt') || lower.endsWith('.md')) {
      return new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, '').trim();
    }
    if (lower.endsWith('.doc')) {
      throw new Error('Legacy .doc binary format detected — please Save As .docx or .pdf in Word and upload again.');
    }
    throw new Error('Unsupported file format. Please upload a .docx (Word), .pdf, or .txt clinical case file.');
  }

  // ---- 3. Smart Clinical Case Section & Specialty Auto-Parser ----
  function detectSpecialty(text, fileName) {
    const hay = `${fileName || ''} ${text || ''}`.toLowerCase();
    let bestCat = 'Internal Medicine';
    let bestScore = 0;

    for (const group of SPECIALTY_KEYWORDS) {
      let score = 0;
      for (const kw of group.keys) {
        if (hay.includes(kw)) {
          score += kw.length > 8 ? 3 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestCat = group.cat;
      }
    }
    return bestCat;
  }

  function detectCaseType(text, fileName) {
    const hay = `${fileName || ''} ${text.slice(0, 600)}`.toLowerCase();
    if (/\bsoap\b/.test(hay)) return 'SOAP Note';
    if (/\bshort\s+case\b/.test(hay)) return 'Short Case';
    if (/\blong\s+case\b/.test(hay) || text.length > 1800) return 'Long Case';
    return 'Ward Case';
  }

  function cleanSnippet(str, maxLen = 780) {
    const s = String(str || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1).trimEnd() + '…';
  }

  function parseClinicalCaseText(rawText, fileName = '') {
    const text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    const category = detectSpecialty(text, fileName);
    const caseType = detectCaseType(text, fileName);

    // Bucket lines into the 5 clinical sections by detecting standard medical headings
    const buckets = {
      personal: [],
      cc: [],
      present: [],
      exam: [],
      investigations: [],
      reasoning: [],
      learning: [],
    };

    const headingRules = [
      { key: 'personal',       re: /^(?:\d+[\.\)\-]\s*)?(?:personal\s+history|patient\s+(?:profile|data|info|demographics|details)|demographics|biographical|identification|التاريخ\s+الشخصي|بيانات\s+المريض)/i },
      { key: 'cc',             re: /^(?:\d+[\.\)\-]\s*)?(?:chief\s+complaint|presenting\s+complaint|complaint|c\/o|reason\s+for\s+(?:admission|visit)|الشكوى\s+الرئيسية)/i },
      { key: 'present',        re: /^(?:\d+[\.\)\-]\s*)?(?:history\s+of\s+present\s+illness|present\s+history|hpi|history\s+analysis|symptom\s+analysis|past\s+(?:medical|surgical)\s+history|systemic\s+review|family\s+history|drug\s+history|obstetric\s+history|menstrual\s+history|subjective|التاريخ\s+المرضي)/i },
      { key: 'exam',           re: /^(?:\d+[\.\)\-]\s*)?(?:physical\s+exam(?:ination)?|clinical\s+exam(?:ination)?|general\s+exam(?:ination)?|local\s+exam(?:ination)?|systemic\s+exam(?:ination)?|examination|vital\s+signs|vitals|o\/e|objective|neurological\s+exam|abdominal\s+exam|chest\s+exam|الفحص\s+(?:الإكلينيكي|السريري|العام|الموضعي))/i },
      { key: 'investigations', re: /^(?:\d+[\.\)\-]\s*)?(?:investigations?|laboratory|labs?|lab\s+results?|imaging|radiology|workup|diagnostic\s+(?:tests|workup)|blood\s+tests?|cbc|ecg|ultrasound|ct\s+scan|mri|الفحوصات|التحاليل|الأشعة)/i },
      { key: 'reasoning',      re: /^(?:\d+[\.\)\-]\s*)?(?:provisional\s+diagnosis|final\s+diagnosis|diagnosis|differential\s+diagnosis|ddx|clinical\s+reasoning|assessment|management|treatment|plan|therapy|surgical\s+management|prognosis|follow[\s-]?up|discussion|التشخيص|العلاج|خطة\s+العلاج)/i },
      { key: 'learning',       re: /^(?:\d+[\.\)\-]\s*)?(?:key\s+learning\s+points?|learning\s+points?|clinical\s+pearl|take[\s-]?home|reflection|key\s+takeaway|النقاط\s+التعليمية)/i },
    ];

    let curKey = 'personal';
    for (const line of lines) {
      let matchedHeading = null;
      const colonIdx = line.indexOf(':');
      const hasShortLabel = colonIdx > 0 && colonIdx <= 44;
      const headingLead = hasShortLabel ? line.slice(0, colonIdx).trim() : line;
      if (line.length < 95 || hasShortLabel) {
        for (const r of headingRules) {
          if (r.re.test(headingLead)) {
            matchedHeading = r.key;
            break;
          }
        }
      }
      if (matchedHeading) {
        curKey = matchedHeading;
        // Keep content when the heading line has inline text after colon (e.g. "Management: IV Furosemide...")
        if (hasShortLabel && colonIdx < line.length - 2) {
          const rest = line.slice(colonIdx + 1).trim();
          if (curKey === 'learning' || curKey === 'cc') {
            buckets[curKey].push(rest);
          } else {
            buckets[curKey].push(line);
          }
        }
      } else {
        buckets[curKey].push(line);
      }
    }

    // Extract Patient Name, Age, Sex & Provisional Diagnosis for crisp clinical title
    const topBlock = lines.slice(0, 22).join('\n');
    const nameMatch = topBlock.match(/(?:patient\s*name|name)\s*[:\-–]\s*([^\n,;]{2,45})/i);
    const ageMatch = topBlock.match(/(?:age)\s*[:\-–]?\s*(\d{1,3})\s*(?:y|yr|year|years|m|month|months)?/i)
      || topBlock.match(/\b(\d{1,2})\s*[- ]?(?:year|yr|y\.?o\.?)[- ]?old\b/i);
    const sexMatch = topBlock.match(/(?:sex|gender)\s*[:\-–]\s*(male|female|m\b|f\b)/i)
      || topBlock.match(/\b(male|female|man|woman|boy|girl|pregnant)\b/i);

    let patientName = nameMatch ? nameMatch[1].replace(/\b(age|sex|gender)\b.*$/i, '').trim() : '';
    const ageStr = ageMatch ? ageMatch[1] : '';
    let sexChar = '';
    if (sexMatch) {
      const s = sexMatch[1].toLowerCase();
      sexChar = (s.startsWith('f') || s === 'woman' || s === 'girl' || s === 'pregnant') ? 'F' : 'M';
    }

    const diagMatch = text.match(/(?:provisional\s+diagnosis|final\s+diagnosis|working\s+diagnosis|diagnosis|impression)\s*[:\-–]\s*([^\n]{3,90})/i);
    let diagnosis = diagMatch ? diagMatch[1].replace(/^[\d\.\-\*\s]+/, '').trim() : '';
    if (!diagnosis) {
      // Fallback: derive clean title from filename
      diagnosis = String(fileName || 'Clinical Case')
        .replace(/\.(docx|pdf|txt|md)$/i, '')
        .replace(/[_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const demoTag = ageStr ? `(${ageStr}${sexChar})` : (sexChar ? `(${sexChar})` : '');
    let title = diagnosis;
    if (patientName && !diagnosis.toLowerCase().includes(patientName.toLowerCase())) {
      title = `${patientName}${demoTag ? ' ' + demoTag : ''} — ${diagnosis}`;
    } else if (demoTag && !title.includes(demoTag)) {
      title = `${title} ${demoTag}`;
    }

    // Build clean 5-section fields with graceful fallbacks
    const patientSummary = cleanSnippet(
      buckets.personal.join('\n') || lines.slice(0, Math.min(5, lines.length)).join('\n'),
      620
    );
    const chiefComplaint = cleanSnippet(
      buckets.cc.join(' ').replace(/^(?:chief\s+complaint|presenting\s+complaint|c\/o)\s*[:\-–]?\s*/i, ''),
      260
    );
    const historyNotes = cleanSnippet(
      buckets.present.join('\n') || (buckets.cc.length ? '' : lines.slice(Math.min(4, lines.length), Math.min(14, lines.length)).join('\n')),
      780
    );
    const examFindings = cleanSnippet(buckets.exam.join('\n'), 720);
    const investigations = cleanSnippet(
      buckets.investigations.join('\n') || 'Review full case sheet for laboratory & imaging workup.',
      720
    );
    const reasoning = cleanSnippet(
      buckets.reasoning.join('\n') || (diagnosis ? `Provisional Diagnosis: ${diagnosis}` : 'See full case sheet for clinical assessment & management.'),
      780
    );

    let learningPoints = cleanSnippet(buckets.learning.join(' '), 320);
    if (!learningPoints) {
      const ccLead = chiefComplaint ? `presenting with ${chiefComplaint.slice(0, 95).replace(/\.+$/, '')}` : `in ${category}`;
      learningPoints = `Key clinical pattern: correlate ${diagnosis} (${ccLead}) with targeted physical findings, confirmatory investigations, and stepwise evidence-based management.`;
    }

    return {
      title: cleanSnippet(title, 130),
      category,
      caseType,
      setting: `${category} Ward`,
      date: MedTrack.Utils.toISODate(),
      patientSummary,
      chiefComplaint: chiefComplaint || `Clinical evaluation for ${diagnosis}`,
      historyNotes,
      examFindings,
      investigations,
      reasoning,
      learningPoints,
      sourceFile: fileName || '',
      fullText: text,
    };
  }

  MedTrack.CaseImporter = {
    extractTextFromFile,
    parseClinicalCaseText,
    CATEGORIES: SPECIALTY_KEYWORDS.map((g) => g.cat),
  };
})(window);
