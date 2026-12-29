/* ==========================================================================
   MEDTRACK – Realistic Clinical-Year Medical Student Demo Data
   All dates are dynamically anchored to today so dashboards, calendars,
   revisions, and due flashcards are immediately relevant on any date.
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  function svgDataUrl(svgString) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString.trim());
  }

  // Educational Schematic ECG Strip (Anterior STEMI pattern in V2-V4)
  const SCHEMATIC_ECG_URL = svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 230" width="680" height="230">
      <rect width="680" height="230" fill="#FFF7F7"/>
      <defs>
        <pattern id="smallGrid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#FECACA" stroke-width="0.6"/>
        </pattern>
        <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#smallGrid)"/>
          <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#FCA5A5" stroke-width="1.2"/>
        </pattern>
      </defs>
      <rect width="680" height="230" fill="url(#grid)"/>
      <text x="16" y="24" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#7F1D1D">Lead V3 (Educational Schematic • 25 mm/s • 10 mm/mV)</text>
      <path d="M 20 140 L 65 140 Q 73 128 82 140 L 96 140 L 101 148 L 108 65 L 116 96 C 128 84 148 84 162 118 Q 170 142 182 140 L 245 140 Q 253 128 262 140 L 276 140 L 281 148 L 288 65 L 296 96 C 308 84 328 84 342 118 Q 350 142 362 140 L 425 140 Q 433 128 442 140 L 456 140 L 461 148 L 468 65 L 476 96 C 488 84 508 84 522 118 Q 530 142 542 140 L 645 140"
            fill="none" stroke="#111827" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="20" y1="140" x2="650" y2="140" stroke="#0D9488" stroke-width="1" stroke-dasharray="4 4" opacity="0.7"/>
      <text x="530" y="212" font-family="Arial, sans-serif" font-size="11" fill="#475569">Isoelectric baseline (dashed)</text>
    </svg>
  `);

  // Educational Schematic Visual Field Defect (Bitemporal Hemianopia)
  const SCHEMATIC_VF_URL = svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 260" width="600" height="260">
      <rect width="600" height="260" fill="#F8FAFC"/>
      <text x="300" y="28" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F2544">Automated Perimetry Schematic (Patient's View)</text>
      <!-- Left Eye (OS): Temporal half is left side -->
      <g transform="translate(175, 140)">
        <circle r="80" fill="#FFFFFF" stroke="#0F2544" stroke-width="2"/>
        <path d="M 0 -80 A 80 80 0 0 0 0 80 Z" fill="#1E293B" opacity="0.88"/>
        <line x1="-80" y1="0" x2="80" y2="0" stroke="#94A3B8" stroke-width="1"/>
        <line x1="0" y1="-80" x2="0" y2="80" stroke="#94A3B8" stroke-width="1"/>
        <text x="0" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#334155">Left Eye (OS)</text>
        <text x="-40" y="5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#E2E8F0">Temporal</text>
        <text x="40" y="5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">Nasal</text>
      </g>
      <!-- Right Eye (OD): Temporal half is right side -->
      <g transform="translate(425, 140)">
        <circle r="80" fill="#FFFFFF" stroke="#0F2544" stroke-width="2"/>
        <path d="M 0 -80 A 80 80 0 0 1 0 80 Z" fill="#1E293B" opacity="0.88"/>
        <line x1="-80" y1="0" x2="80" y2="0" stroke="#94A3B8" stroke-width="1"/>
        <line x1="0" y1="-80" x2="0" y2="80" stroke="#94A3B8" stroke-width="1"/>
        <text x="0" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#334155">Right Eye (OD)</text>
        <text x="-40" y="5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">Nasal</text>
        <text x="40" y="5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#E2E8F0">Temporal</text>
      </g>
    </svg>
  `);

  function buildDemoData() {
    const { toISODate, addDays } = MedTrack.Utils;
    const today = toISODate();

    const subjects = [
      { id: 'sub_med',   name: 'Internal Medicine', code: 'MED',  color: '#0D9488', rotation: 'Cardiology & Inpatient Ward', createdAt: addDays(today, -40) },
      { id: 'sub_surg',  name: 'General Surgery',   code: 'SURG', color: '#1F4478', rotation: 'Acute Care Surgery',         createdAt: addDays(today, -38) },
      { id: 'sub_oph',   name: 'Ophthalmology',     code: 'OPH',  color: '#0284C7', rotation: 'Outpatient Eye Clinic',       createdAt: addDays(today, -35) },
      { id: 'sub_ent',   name: 'ENT',               code: 'ENT',  color: '#7C3AED', rotation: 'Otolaryngology Elective',     createdAt: addDays(today, -30) },
      { id: 'sub_rheum', name: 'Rheumatology',      code: 'RHEU', color: '#D97706', rotation: 'Autoimmune Consults',         createdAt: addDays(today, -28) },
      { id: 'sub_neuro', name: 'Neurology',         code: 'NEUR', color: '#E11D48', rotation: 'Stroke & Neuro ICU',          createdAt: addDays(today, -25) },
    ];

    const topics = [
      { id: 'top_acs',     subjectId: 'sub_med',   title: 'Acute Coronary Syndrome',      status: 'completed',   confidence: 4, revisionCount: 3, lastRevisedDate: addDays(today, -4),  nextRevisionDate: addDays(today, 3),  revisionHistory: [{ date: addDays(today, -14), rating: 'moderate', intervalDays: 3 }, { date: addDays(today, -11), rating: 'confident', intervalDays: 7 }, { date: addDays(today, -4), rating: 'confident', intervalDays: 7 }] },
      { id: 'top_hf',      subjectId: 'sub_med',   title: 'Heart Failure Management',     status: 'in_progress', confidence: 3, revisionCount: 1, lastRevisedDate: addDays(today, -5),  nextRevisionDate: today,              revisionHistory: [{ date: addDays(today, -5), rating: 'moderate', intervalDays: 5 }] },
      { id: 'top_dka',     subjectId: 'sub_med',   title: 'DKA & Hyperosmolar States',    status: 'completed',   confidence: 5, revisionCount: 2, lastRevisedDate: addDays(today, -6),  nextRevisionDate: addDays(today, 8),  revisionHistory: [{ date: addDays(today, -13), rating: 'confident', intervalDays: 7 }, { date: addDays(today, -6), rating: 'confident', intervalDays: 14 }] },
      { id: 'top_abdomen', subjectId: 'sub_surg',  title: 'Acute Abdomen & Appendicitis', status: 'completed',   confidence: 4, revisionCount: 2, lastRevisedDate: addDays(today, -3),  nextRevisionDate: addDays(today, 4),  revisionHistory: [{ date: addDays(today, -10), rating: 'moderate', intervalDays: 7 }, { date: addDays(today, -3), rating: 'confident', intervalDays: 7 }] },
      { id: 'top_thyroid', subjectId: 'sub_surg',  title: 'Thyroid Nodules & Surgery',    status: 'in_progress', confidence: 2, revisionCount: 1, lastRevisedDate: addDays(today, -8),  nextRevisionDate: addDays(today, -1), revisionHistory: [{ date: addDays(today, -8), rating: 'struggled', intervalDays: 1 }] },
      { id: 'top_hernia',  subjectId: 'sub_surg',  title: 'Inguinal & Ventral Hernias',   status: 'not_started', confidence: 2, revisionCount: 0, lastRevisedDate: null,                nextRevisionDate: addDays(today, 5),  revisionHistory: [] },
      { id: 'top_glauc',   subjectId: 'sub_oph',   title: 'Glaucoma & Acute Red Eye',     status: 'completed',   confidence: 4, revisionCount: 2, lastRevisedDate: addDays(today, -2),  nextRevisionDate: addDays(today, 5),  revisionHistory: [{ date: addDays(today, -9), rating: 'moderate', intervalDays: 7 }, { date: addDays(today, -2), rating: 'confident', intervalDays: 7 }] },
      { id: 'top_vf',      subjectId: 'sub_oph',   title: 'Visual Pathways & Fundoscopy', status: 'in_progress', confidence: 2, revisionCount: 1, lastRevisedDate: addDays(today, -6),  nextRevisionDate: addDays(today, -2), revisionHistory: [{ date: addDays(today, -6), rating: 'struggled', intervalDays: 1 }] },
      { id: 'top_vertigo', subjectId: 'sub_ent',   title: 'Vertigo & Vestibular Disorders',status: 'in_progress',confidence: 3, revisionCount: 1, lastRevisedDate: addDays(today, -4),  nextRevisionDate: today,              revisionHistory: [{ date: addDays(today, -4), rating: 'moderate', intervalDays: 4 }] },
      { id: 'top_otitis',  subjectId: 'sub_ent',   title: 'Otitis Media & Epistaxis',     status: 'completed',   confidence: 4, revisionCount: 2, lastRevisedDate: addDays(today, -5),  nextRevisionDate: addDays(today, 9),  revisionHistory: [{ date: addDays(today, -12), rating: 'confident', intervalDays: 7 }, { date: addDays(today, -5), rating: 'confident', intervalDays: 14 }] },
      { id: 'top_sle',     subjectId: 'sub_rheum', title: 'Systemic Lupus Erythematosus', status: 'in_progress', confidence: 2, revisionCount: 1, lastRevisedDate: addDays(today, -7),  nextRevisionDate: addDays(today, -1), revisionHistory: [{ date: addDays(today, -7), rating: 'struggled', intervalDays: 1 }] },
      { id: 'top_ra',      subjectId: 'sub_rheum', title: 'Rheumatoid Arthritis & DMARDs',status: 'completed',   confidence: 4, revisionCount: 2, lastRevisedDate: addDays(today, -3),  nextRevisionDate: addDays(today, 11), revisionHistory: [{ date: addDays(today, -10), rating: 'moderate', intervalDays: 7 }, { date: addDays(today, -3), rating: 'confident', intervalDays: 14 }] },
      { id: 'top_stroke',  subjectId: 'sub_neuro', title: 'Acute Ischemic Stroke',        status: 'completed',   confidence: 4, revisionCount: 3, lastRevisedDate: addDays(today, -1),  nextRevisionDate: addDays(today, 6),  revisionHistory: [{ date: addDays(today, -12), rating: 'moderate', intervalDays: 4 }, { date: addDays(today, -8), rating: 'confident', intervalDays: 7 }, { date: addDays(today, -1), rating: 'confident', intervalDays: 7 }] },
      { id: 'top_seizure', subjectId: 'sub_neuro', title: 'Epilepsy & Status Epilepticus',status: 'not_started', confidence: 2, revisionCount: 0, lastRevisedDate: null,                nextRevisionDate: addDays(today, 2),  revisionHistory: [] },
    ];

    const tasks = [
      { id: 'tsk_1',  subjectId: 'sub_med',   topicId: 'top_hf',      title: 'Review GDMT four pillars for HFrEF (ARNI, BB, MRA, SGLT2i)', priority: 'High',   estimatedMinutes: 45, deadline: today,               status: 'in_progress', order: 1, notes: 'Focus on contraindications (hyperkalemia, hypotension, eGFR cutoffs).' },
      { id: 'tsk_2',  subjectId: 'sub_oph',   topicId: 'top_vf',      title: 'Map visual field lesions from optic nerve to occipital cortex', priority: 'High',   estimatedMinutes: 35, deadline: today,               status: 'not_started', order: 2, notes: 'Compare Meyer loop vs Baum loop and macular sparing.' },
      { id: 'tsk_3',  subjectId: 'sub_rheum', topicId: 'top_sle',     title: 'Memorize EULAR/ACR SLE classification criteria & autoantibodies', priority: 'High',   estimatedMinutes: 40, deadline: today,               status: 'not_started', order: 3, notes: 'Distinguish anti-dsDNA (renal activity) vs anti-Sm (high specificity).' },
      { id: 'tsk_4',  subjectId: 'sub_ent',   topicId: 'top_vertigo', title: 'Practice Dix-Hallpike & HINTS exam algorithm',                  priority: 'Medium', estimatedMinutes: 30, deadline: today,               status: 'completed',   order: 4, notes: 'Completed with OSCE partner; review central vs peripheral nystagmus.', completedAt: today },
      { id: 'tsk_5',  subjectId: 'sub_med',   topicId: 'top_acs',     title: 'Complete 15 ECG localization drills (anterior, inferior, posterior)', priority: 'High', estimatedMinutes: 50, deadline: addDays(today, -2), status: 'completed',   order: 5, notes: 'Scored 14/15; double-check V7-V9 posterior STEMI leads.', completedAt: addDays(today, -2) },
      { id: 'tsk_6',  subjectId: 'sub_surg',  topicId: 'top_abdomen', title: 'Summarize Alvarado score & surgical imaging pathways',          priority: 'Medium', estimatedMinutes: 35, deadline: addDays(today, -3), status: 'completed',   order: 6, notes: 'Ultrasound first in pregnancy and pediatrics.', completedAt: addDays(today, -3) },
      { id: 'tsk_7',  subjectId: 'sub_surg',  topicId: 'top_thyroid', title: 'Review TIRADS ultrasound risk stratification & FNA indications', priority: 'High',  estimatedMinutes: 45, deadline: addDays(today, 1),  status: 'in_progress', order: 7, notes: 'Check post-thyroidectomy complications (RLN injury, hypocalcemia).' },
      { id: 'tsk_8',  subjectId: 'sub_neuro', topicId: 'top_seizure', title: 'Learn Stepwise Status Epilepticus emergency protocol',          priority: 'High',   estimatedMinutes: 40, deadline: addDays(today, 2),  status: 'not_started', order: 8, notes: '0-5 min stabilization, 5-20 min benzos, 20-40 min fosphenytoin/levetiracetam.' },
      { id: 'tsk_9',  subjectId: 'sub_surg',  topicId: 'top_hernia',  title: 'Review Hasselbach triangle borders & direct vs indirect hernias',priority: 'Medium', estimatedMinutes: 30, deadline: addDays(today, 3),  status: 'not_started', order: 9, notes: 'Inferior epigastric vessels are the key landmark.' },
      { id: 'tsk_10', subjectId: 'sub_oph',   topicId: 'top_glauc',   title: 'Compare acute angle-closure vs open-angle glaucoma management', priority: 'Medium', estimatedMinutes: 30, deadline: addDays(today, -1), status: 'completed',   order: 10, notes: 'Acetazolamide + topical timolol/pilocarpine + laser iridotomy.', completedAt: addDays(today, -1) },
      { id: 'tsk_11', subjectId: 'sub_rheum', topicId: 'top_ra',      title: 'Review methotrexate toxicity & biologic screening checklist',   priority: 'Low',    estimatedMinutes: 25, deadline: addDays(today, -4), status: 'completed',   order: 11, notes: 'Always screen for latent TB and Hep B before TNF inhibitors.', completedAt: addDays(today, -4) },
      { id: 'tsk_12', subjectId: 'sub_neuro', topicId: 'top_stroke',  title: 'Practice NIHSS scoring on 2 simulated stroke cases',            priority: 'Medium', estimatedMinutes: 45, deadline: addDays(today, -1), status: 'completed',   order: 12, notes: 'Remember tPA window (4.5h) vs mechanical thrombectomy (up to 24h with perfusion mismatch).', completedAt: addDays(today, -1) },
      { id: 'tsk_13', subjectId: 'sub_med',   topicId: 'top_dka',     title: 'Work through DKA potassium replacement & anion gap closure rules',priority:'Medium', estimatedMinutes: 30, deadline: addDays(today, -5), status: 'completed',   order: 13, notes: 'Hold insulin if K+ < 3.3 mEq/L!', completedAt: addDays(today, -5) },
      { id: 'tsk_14', subjectId: 'sub_ent',   topicId: 'top_otitis',  title: 'Compare anterior vs posterior epistaxis anatomy & packing',     priority: 'Low',    estimatedMinutes: 25, deadline: addDays(today, 4),  status: 'completed',   order: 14, notes: 'Kiesselbach plexus (anterior) vs Woodruff plexus / sphenopalatine (posterior).', completedAt: addDays(today, -2) },
      { id: 'tsk_15', subjectId: 'sub_med',   topicId: 'top_hf',      title: 'Prepare case presentation for morning cardiology ward round',   priority: 'High',   estimatedMinutes: 30, deadline: addDays(today, 1),  status: 'not_started', order: 15, notes: 'Include daily weight trend, JVP, BNP, and renal function.' },
    ];

    const flashcards = [
      { id: 'fc_1',  subjectId: 'sub_med',   topicId: 'top_acs',     front: 'Which coronary artery is most commonly occluded in an anterior wall STEMI (ST elevation in V1–V4)?', back: 'Left Anterior Descending (LAD) coronary artery.\n\nClinical Pearl: Watch for anterior wall akinesia, cardiogenic shock, and ventricular septal rupture.', tags: ['ECG', 'Cardiology'], easeFactor: 2.65, interval: 18, repetitions: 4, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 6), lastReviewedAt: addDays(today, -12), totalReviews: 4, correctReviews: 4 },
      { id: 'fc_2',  subjectId: 'sub_med',   topicId: 'top_hf',      front: 'Which four medication classes form foundational Guideline-Directed Medical Therapy (GDMT) proven to reduce mortality in HFrEF?', back: '1. ARNI (sacubitril/valsartan) or ACEi/ARB\n2. Evidence-based Beta-Blocker (carvedilol, metoprolol succinate, bisoprolol)\n3. Mineralocorticoid Receptor Antagonist (spironolactone/eplerenone)\n4. SGLT2 inhibitor (dapagliflozin/empagliflozin)', tags: ['Pharmacology', 'HFrEF'], easeFactor: 2.3, interval: 3, repetitions: 2, lapses: 0, lastRating: 'medium', nextReviewDate: today, lastReviewedAt: addDays(today, -3), totalReviews: 2, correctReviews: 2 },
      { id: 'fc_3',  subjectId: 'sub_med',   topicId: 'top_dka',     front: 'In Diabetic Ketoacidosis (DKA), when must insulin infusion be delayed in favor of potassium repletion first?', back: 'When serum K+ is < 3.3 mEq/L.\n\nInsulin drives potassium intracellularly and can precipitate life-threatening hypokalemic arrhythmias.', tags: ['Endocrine', 'Emergency'], easeFactor: 2.8, interval: 21, repetitions: 4, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 10), lastReviewedAt: addDays(today, -11), totalReviews: 4, correctReviews: 4 },
      { id: 'fc_4',  subjectId: 'sub_surg',  topicId: 'top_abdomen', front: 'What is Charcot\'s triad vs Reynolds\' pentad in acute ascending cholangitis?', back: 'Charcot\'s triad: Fever, Right Upper Quadrant (RUQ) pain, Jaundice.\n\nReynolds\' pentad adds: Hypotension (shock) and Altered Mental Status — indicates urgent biliary decompression (ERCP).', tags: ['Hepatobiliary', 'Emergency'], easeFactor: 2.5, interval: 14, repetitions: 3, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 4), lastReviewedAt: addDays(today, -10), totalReviews: 3, correctReviews: 3 },
      { id: 'fc_5',  subjectId: 'sub_surg',  topicId: 'top_thyroid', front: 'Which nerve injury causes hoarseness after thyroidectomy, and what happens if injury is bilateral?', back: 'Recurrent Laryngeal Nerve (RLN).\n\n• Unilateral injury: hoarseness, weak cough.\n• Bilateral injury: vocal cords assume paramedian position -> inspiratory stridor & acute airway obstruction.', tags: ['Anatomy', 'Complications'], easeFactor: 1.7, interval: 1, repetitions: 0, lapses: 2, lastRating: 'hard', nextReviewDate: today, lastReviewedAt: addDays(today, -1), totalReviews: 4, correctReviews: 2 },
      { id: 'fc_6',  subjectId: 'sub_oph',   topicId: 'top_glauc',   front: 'Classic triad of Acute Angle-Closure Glaucoma presentation and immediate first-line medical therapy?', back: 'Presentation: Severe unilateral ocular pain + halos around lights/blurred vision + mid-dilated fixed pupil with stony-hard globe & corneal edema.\n\nImmediate therapy: IV/PO Acetazolamide, topical beta-blocker (timolol), alpha-agonist (brimonidine), and pilocarpine once IOP drops; definitive treatment is laser peripheral iridotomy.', tags: ['Eye Emergency'], easeFactor: 2.5, interval: 15, repetitions: 3, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 7), lastReviewedAt: addDays(today, -8), totalReviews: 3, correctReviews: 3 },
      { id: 'fc_7',  subjectId: 'sub_oph',   topicId: 'top_vf',      front: 'Where is the lesion in a patient presenting with bitemporal hemianopia?', back: 'Optic chiasm (compressing crossing nasal retinal fibers).\n\nCommon causes: Pituitary macroadenoma (often superior quadrants affected first) or craniopharyngioma (inferior quadrants first).', tags: ['Neuro-Ophthalmology'], easeFactor: 1.85, interval: 1, repetitions: 0, lapses: 2, lastRating: 'hard', nextReviewDate: today, lastReviewedAt: addDays(today, -2), totalReviews: 3, correctReviews: 1 },
      { id: 'fc_8',  subjectId: 'sub_oph',   topicId: 'top_vf',      front: 'What visual field defect occurs with a lesion of Meyer\'s loop in the temporal lobe?', back: 'Contralateral superior quadrantanopia ("Pie in the sky").\n\nContrast: Parietal lobe (Baum\'s loop) -> contralateral inferior quadrantanopia ("Pie on the floor").', tags: ['Visual Pathways'], easeFactor: 2.1, interval: 1, repetitions: 1, lapses: 1, lastRating: 'hard', nextReviewDate: today, lastReviewedAt: addDays(today, -1), totalReviews: 2, correctReviews: 1 },
      { id: 'fc_9',  subjectId: 'sub_ent',   topicId: 'top_vertigo', front: 'How do you differentiate BPPV from Vestibular Neuritis and Ménière\'s disease by episode duration and hearing loss?', back: '• BPPV: Seconds (<1 min), positional triggers, NO hearing loss.\n• Ménière\'s: Minutes to hours (20 min–12h), fluctuating sensorineural hearing loss, tinnitus, aural fullness.\n• Vestibular Neuritis: Days of continuous vertigo, post-viral, NO hearing loss (Labyrinthitis adds hearing loss).', tags: ['Vertigo', 'DDx'], easeFactor: 2.35, interval: 3, repetitions: 2, lapses: 0, lastRating: 'medium', nextReviewDate: today, lastReviewedAt: addDays(today, -3), totalReviews: 2, correctReviews: 2 },
      { id: 'fc_10', subjectId: 'sub_ent',   topicId: 'top_otitis',  front: 'What is the most common site of anterior epistaxis?', back: 'Kiesselbach\'s plexus (Little\'s area) on the anterior nasal septum.\n\nFirst-line management: Direct firm pressure over the cartilaginous nasal alae for 10–15 minutes with patient leaning forward.', tags: ['Epistaxis'], easeFactor: 2.7, interval: 16, repetitions: 3, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 9), lastReviewedAt: addDays(today, -7), totalReviews: 3, correctReviews: 3 },
      { id: 'fc_11', subjectId: 'sub_rheum', topicId: 'top_sle',     front: 'Which autoantibodies in SLE correlate with disease activity (especially lupus nephritis) vs high diagnostic specificity vs drug-induced lupus?', back: '• Anti-dsDNA: Correlates with disease activity & lupus nephritis (paired with low C3/C4).\n• Anti-Smith (anti-Sm): Highest specificity for SLE (does not track activity).\n• Anti-histone: Drug-induced lupus (hydralazine, procainamide, isoniazid).', tags: ['Autoantibodies'], easeFactor: 1.75, interval: 1, repetitions: 0, lapses: 2, lastRating: 'hard', nextReviewDate: today, lastReviewedAt: addDays(today, -1), totalReviews: 4, correctReviews: 2 },
      { id: 'fc_12', subjectId: 'sub_rheum', topicId: 'top_ra',      front: 'Which joints are classically SPARED in Rheumatoid Arthritis (helping distinguish it from Osteoarthritis)?', back: 'Distal Interphalangeal (DIP) joints and the first carpometacarpal (CMC) joint.\n\nRA favors symmetric MCP, PIP, and wrist joints with morning stiffness > 1 hour.', tags: ['Joint Exam'], easeFactor: 2.6, interval: 18, repetitions: 3, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 8), lastReviewedAt: addDays(today, -10), totalReviews: 3, correctReviews: 3 },
      { id: 'fc_13', subjectId: 'sub_neuro', topicId: 'top_stroke',  front: 'Before administering IV thrombolysis (alteplase/tenecteplase) for suspected acute ischemic stroke, what is the mandatory initial imaging test and blood pressure threshold?', back: 'Imaging: Non-contrast CT head (to exclude intracranial hemorrhage).\n\nBlood Pressure: Must be lowered to < 185/110 mmHg before thrombolysis and maintained < 180/105 mmHg for 24 hours after.', tags: ['Stroke', 'Emergency'], easeFactor: 2.55, interval: 14, repetitions: 3, lapses: 0, lastRating: 'easy', nextReviewDate: addDays(today, 5), lastReviewedAt: addDays(today, -9), totalReviews: 3, correctReviews: 3 },
      { id: 'fc_14', subjectId: 'sub_neuro', topicId: 'top_seizure', front: 'What is the first-line pharmacologic agent for terminating active generalized convulsive Status Epilepticus?', back: 'IV Benzodiazepine (Lorazepam IV, or IM Midazolam if no IV access).\n\nSecond-line if seizures persist >20 min: IV Levetiracetam, Fosphenytoin, or Valproate.', tags: ['Neuro Emergency'], easeFactor: 2.5, interval: 0, repetitions: 0, lapses: 0, lastRating: null, nextReviewDate: today, lastReviewedAt: null, totalReviews: 0, correctReviews: 0 },
    ];

    const questions = [
      {
        id: 'q_1',
        type: 'image',
        subjectId: 'sub_med',
        topicId: 'top_acs',
        difficulty: 'Medium',
        vignette: 'A 61-year-old male with hypertension and a 35-pack-year smoking history presents to the Emergency Department with 45 minutes of crushing substernal chest pain radiating to his left arm, accompanied by diaphoresis. BP 142/86 mmHg, HR 96/min, SpO2 97% on room air.',
        imageUrl: SCHEMATIC_ECG_URL,
        imageCaption: 'Educational schematic ECG tracing from precordial lead V3.',
        stem: 'Based on the clinical presentation and schematic lead V3 tracing above (with similar changes in V2–V4), what is the single most appropriate definitive reperfusion strategy if PCI-capable cath lab activation is available within 45 minutes?',
        options: [
          'Immediate primary percutaneous coronary intervention (PCI)',
          'Administer IV fibrinolysis and discharge if pain resolves',
          'Serial troponins every 6 hours and stress echocardiogram tomorrow',
          'Start oral metoprolol alone and observe on telemetry',
        ],
        correctIndices: [0],
        explanation: 'Convex ("tombstone") ST-segment elevation in precordial leads V2–V4 with ischemic chest pain indicates an Anterior STEMI. Primary PCI with a door-to-balloon time ≤ 90 minutes is the gold-standard reperfusion strategy alongside aspirin, P2Y12 inhibitor, and anticoagulation.',
      },
      {
        id: 'q_2',
        type: 'image',
        subjectId: 'sub_oph',
        topicId: 'top_vf',
        difficulty: 'Medium',
        vignette: 'A 44-year-old woman reports progressive headaches and bumping into doorframes over 6 months. She also notes secondary amenorrhea and galactorrhea.',
        imageUrl: SCHEMATIC_VF_URL,
        imageCaption: 'Educational schematic automated perimetry visual field plot.',
        stem: 'Which anatomical structure is compressed to produce the visual field defect shown above?',
        options: [
          'Right optic nerve anterior to the chiasm',
          'Optic chiasm',
          'Left optic tract',
          'Right Meyer\'s loop in the temporal lobe',
        ],
        correctIndices: [1],
        explanation: 'The perimetry shows classic bitemporal hemianopia (loss of both temporal hemifields), caused by compression of decussating nasal retinal fibers at the optic chiasm — classically due to a prolactin-secreting pituitary macroadenoma.',
      },
      {
        id: 'q_3',
        type: 'clinical_case',
        subjectId: 'sub_med',
        topicId: 'top_hf',
        difficulty: 'Hard',
        vignette: 'A 68-year-old man with ischemic cardiomyopathy (LVEF 28%, NYHA Class III) presents for outpatient follow-up. Current meds: lisinopril 20 mg daily, carvedilol 12.5 mg BID, furosemide 40 mg daily. Vitals: BP 122/74 mmHg, HR 64/min. Labs: Na+ 138, K+ 4.3 mEq/L, Cr 1.1 mg/dL (eGFR 68).',
        stem: 'Which addition to his regimen provides the greatest proven mortality benefit as part of foundational HFrEF therapy?',
        options: [
          'Digoxin 0.25 mg daily',
          'Spironolactone 25 mg daily (or SGLT2 inhibitor such as dapagliflozin)',
          'Amlodipine 10 mg daily',
          'Increase furosemide to 80 mg BID',
        ],
        correctIndices: [1],
        explanation: 'With normal potassium (<5.0 mEq/L) and preserved renal function (eGFR >30), adding an MRA (spironolactone/eplerenone) and an SGLT2 inhibitor completes the 4 pillars of GDMT that reduce all-cause mortality and HF hospitalizations. Loop diuretics relieve congestion but do not improve mortality.',
      },
      {
        id: 'q_4',
        type: 'sba',
        subjectId: 'sub_surg',
        topicId: 'top_abdomen',
        difficulty: 'Medium',
        vignette: '',
        stem: 'A 26-year-old woman who is 16 weeks pregnant presents with right-sided abdominal pain, nausea, low-grade fever (37.9°C), and leukocytosis. What is the single best initial imaging study to evaluate for acute appendicitis?',
        options: [
          'Abdominal CT with IV contrast',
          'Graded-compression abdominal ultrasound',
          'Diagnostic laparoscopy without imaging',
          'Upright abdominal X-ray',
        ],
        correctIndices: [1],
        explanation: 'Graded-compression ultrasound is the preferred initial imaging modality in pregnant patients and children to avoid ionizing radiation. If ultrasound is nondiagnostic, non-contrast MRI is the recommended next step.',
      },
      {
        id: 'q_5',
        type: 'mcq',
        subjectId: 'sub_rheum',
        topicId: 'top_sle',
        difficulty: 'Hard',
        vignette: 'Select ALL correct findings associated with active Lupus Nephritis flare in a patient with known SLE.',
        stem: 'Which laboratory findings are typically seen during an active SLE renal flare? (Select all that apply)',
        options: [
          'Elevated anti-dsDNA antibody titers',
          'Depressed serum complement levels (low C3 and C4)',
          'Red blood cell casts and dysmorphic RBCs on urinalysis',
          'Isolated elevated anti-CCP antibodies with normal complement',
        ],
        correctIndices: [0, 1, 2],
        explanation: 'Active lupus nephritis is an immune-complex–mediated glomerulonephritis characterized by rising anti-dsDNA titers, complement consumption (low C3/C4), and active urinary sediment (RBC casts, proteinuria). Anti-CCP is specific for Rheumatoid Arthritis.',
      },
      {
        id: 'q_6',
        type: 'true_false',
        subjectId: 'sub_surg',
        topicId: 'top_thyroid',
        difficulty: 'Easy',
        vignette: '',
        stem: 'True or False: Following total thyroidectomy, a patient developing perioral numbness, carpopedal spasm, and a positive Chvostek sign should be evaluated immediately for postoperative hypocalcemia due to parathyroid injury or ischemia.',
        options: ['True', 'False'],
        correctIndices: [0],
        explanation: 'True. Transient or permanent hypoparathyroidism is a classic complication of total thyroidectomy, causing symptomatic hypocalcemia (Chvostek/Trousseau signs, tetany, QT prolongation). Treat severe/symptomatic hypocalcemia with IV calcium gluconate.',
      },
      {
        id: 'q_7',
        type: 'clinical_case',
        subjectId: 'sub_neuro',
        topicId: 'top_stroke',
        difficulty: 'Medium',
        vignette: 'A 72-year-old woman with atrial fibrillation (stopped apixaban 1 week ago) arrives 90 minutes after sudden-onset right facial droop, right arm weakness (2/5), and expressive aphasia. BP 172/92 mmHg, glucose 112 mg/dL. Non-contrast head CT shows no hemorrhage and no early extensive hypodensity.',
        stem: 'Which cerebral artery territory is most likely occluded, and is she a candidate for IV thrombolysis?',
        options: [
          'Left Middle Cerebral Artery (MCA); Yes, initiate IV thrombolysis promptly',
          'Right Anterior Cerebral Artery (ACA); No, wait 24 hours',
          'Left Posterior Cerebral Artery (PCA); Yes, after MRI confirmation only',
          'Basilar artery; No, BP must be < 120/80 first',
        ],
        correctIndices: [0],
        explanation: 'Contralateral face and upper extremity weakness plus expressive (Broca) aphasia localizes to the dominant (left) MCA superior division. Within 4.5 hours of last known well, negative CT for hemorrhage, BP < 185/110, and normal glucose, she is an urgent candidate for IV thrombolysis.',
      },
      {
        id: 'q_8',
        type: 'sba',
        subjectId: 'sub_ent',
        topicId: 'top_vertigo',
        difficulty: 'Medium',
        vignette: '',
        stem: 'A 54-year-old teacher experiences brief (<30 second) episodes of spinning dizziness triggered specifically when rolling over in bed or looking up at high shelves. Hearing is normal. Dix-Hallpike testing elicits upbeat torsional nystagmus after a 3-second latency. What is the first-line treatment?',
        options: [
          'Oral meclizine long-term maintenance',
          'Epley canalith repositioning maneuver',
          'High-dose systemic corticosteroids',
          'Urgent MRI brain with gadolinium before any maneuver',
        ],
        correctIndices: [1],
        explanation: 'Classic posterior canal Benign Paroxysmal Positional Vertigo (BPPV) is diagnosed by the Dix-Hallpike maneuver and treated first-line with the Epley repositioning maneuver. Vestibular suppressants (meclizine) are avoided routinely as they impair central compensation.',
      },
      {
        id: 'q_9',
        type: 'mcq',
        subjectId: 'sub_oph',
        topicId: 'top_glauc',
        difficulty: 'Medium',
        vignette: '',
        stem: 'Which clinical features are characteristic of Acute Angle-Closure Glaucoma rather than simple viral conjunctivitis? (Select all that apply)',
        options: [
          'Fixed, mid-dilated pupil',
          'Severe deep ocular pain with nausea and vomiting',
          'Corneal haziness/edema and halos around lights',
          'Painless watery discharge with preauricular lymphadenopathy',
        ],
        correctIndices: [0, 1, 2],
        explanation: 'Acute angle-closure glaucoma is a sight-threatening emergency presenting with severe pain, nausea/vomiting, corneal edema (halos), ciliary flush, and a fixed mid-dilated pupil. Painless watery discharge with preauricular adenopathy suggests adenoviral conjunctivitis.',
      },
      {
        id: 'q_10',
        type: 'true_false',
        subjectId: 'sub_med',
        topicId: 'top_dka',
        difficulty: 'Easy',
        vignette: '',
        stem: 'True or False: In DKA management, once blood glucose falls below 200–250 mg/dL, IV insulin should be stopped immediately even if the anion gap remains elevated.',
        options: ['True', 'False'],
        correctIndices: [1],
        explanation: 'False. Stopping insulin prematurely causes rebound ketoacidosis. When glucose drops to ~200–250 mg/dL, add dextrose (D5) to IV fluids and continue insulin infusion until the anion gap closes and ketoacidosis resolves.',
      },
      {
        id: 'q_11',
        type: 'sba',
        subjectId: 'sub_rheum',
        topicId: 'top_ra',
        difficulty: 'Easy',
        vignette: '',
        stem: 'Before initiating a TNF-alpha inhibitor (such as adalimumab) for moderate-to-severe Rheumatoid Arthritis, screening for which latent infection is mandatory?',
        options: [
          'Latent Mycobacterium tuberculosis (IGRA or PPD) and Hepatitis B',
          'Helicobacter pylori stool antigen',
          'Group A Streptococcus throat culture',
          'Parvovirus B19 IgG',
        ],
        correctIndices: [0],
        explanation: 'TNF-alpha is critical for maintaining granuloma integrity. TNF inhibitors carry a high risk of reactivating latent tuberculosis and Hepatitis B; both must be screened before therapy.',
      },
      {
        id: 'q_12',
        type: 'sba',
        subjectId: 'sub_neuro',
        topicId: 'top_seizure',
        difficulty: 'Medium',
        vignette: '',
        stem: 'A patient has been having continuous generalized tonic-clonic seizure activity for 8 minutes. Airway is protected, oxygen is on, and bedside glucose is 105 mg/dL. IV access is established. What is the single best immediate pharmacologic step?',
        options: [
          'IV Lorazepam',
          'Oral Levetiracetam',
          'IV Phenobarbital infusion first-line',
          'Wait 10 more minutes to see if it self-terminates',
        ],
        correctIndices: [0],
        explanation: 'Seizure activity lasting ≥ 5 minutes defines Status Epilepticus. IV Lorazepam (or IM Midazolam without IV access) is the immediate first-line rescue agent.',
      },
    ];

    const quizSessions = [
      {
        id: 'qs_1',
        title: 'Cardiology & Medicine Drill',
        date: addDays(today, -9),
        mode: 'instant',
        timed: false,
        durationSeconds: 410,
        totalQuestions: 4,
        correctCount: 3,
        scorePct: 75,
        subjectIds: ['sub_med'],
        answers: [
          { questionId: 'q_1', subjectId: 'sub_med', topicId: 'top_acs', selected: [0], correct: true },
          { questionId: 'q_3', subjectId: 'sub_med', topicId: 'top_hf', selected: [0], correct: false },
          { questionId: 'q_10', subjectId: 'sub_med', topicId: 'top_dka', selected: [1], correct: true },
          { questionId: 'q_4', subjectId: 'sub_surg', topicId: 'top_abdomen', selected: [1], correct: true },
        ],
      },
      {
        id: 'qs_2',
        title: 'Ophthalmology & Rheum Check',
        date: addDays(today, -6),
        mode: 'exam',
        timed: true,
        durationSeconds: 520,
        totalQuestions: 4,
        correctCount: 2,
        scorePct: 50,
        subjectIds: ['sub_oph', 'sub_rheum'],
        answers: [
          { questionId: 'q_2', subjectId: 'sub_oph', topicId: 'top_vf', selected: [2], correct: false },
          { questionId: 'q_9', subjectId: 'sub_oph', topicId: 'top_glauc', selected: [0, 1, 2], correct: true },
          { questionId: 'q_5', subjectId: 'sub_rheum', topicId: 'top_sle', selected: [0], correct: false },
          { questionId: 'q_11', subjectId: 'sub_rheum', topicId: 'top_ra', selected: [0], correct: true },
        ],
      },
      {
        id: 'qs_3',
        title: 'Surgery & ENT Mixed Review',
        date: addDays(today, -3),
        mode: 'instant',
        timed: false,
        durationSeconds: 380,
        totalQuestions: 4,
        correctCount: 3,
        scorePct: 75,
        subjectIds: ['sub_surg', 'sub_ent'],
        answers: [
          { questionId: 'q_4', subjectId: 'sub_surg', topicId: 'top_abdomen', selected: [1], correct: true },
          { questionId: 'q_6', subjectId: 'sub_surg', topicId: 'top_thyroid', selected: [1], correct: false },
          { questionId: 'q_8', subjectId: 'sub_ent', topicId: 'top_vertigo', selected: [1], correct: true },
          { questionId: 'q_1', subjectId: 'sub_med', topicId: 'top_acs', selected: [0], correct: true },
        ],
      },
      {
        id: 'qs_4',
        title: 'Neurology & Acute Care Sprint',
        date: addDays(today, -1),
        mode: 'exam',
        timed: true,
        durationSeconds: 460,
        totalQuestions: 4,
        correctCount: 4,
        scorePct: 100,
        subjectIds: ['sub_neuro', 'sub_med'],
        answers: [
          { questionId: 'q_7', subjectId: 'sub_neuro', topicId: 'top_stroke', selected: [0], correct: true },
          { questionId: 'q_12', subjectId: 'sub_neuro', topicId: 'top_seizure', selected: [0], correct: true },
          { questionId: 'q_1', subjectId: 'sub_med', topicId: 'top_acs', selected: [0], correct: true },
          { questionId: 'q_10', subjectId: 'sub_med', topicId: 'top_dka', selected: [1], correct: true },
        ],
      },
    ];

    const clinicalCases = [
      {
        id: 'cc_1',
        date: addDays(today, -1),
        subjectId: 'sub_med',
        setting: 'Cardiology Ward',
        title: 'Decompensated HFrEF with Bilateral Pleural Effusions',
        patientSummary: '67M (anonymized), PMH CAD s/p LAD stent, HTN, T2DM',
        chiefComplaint: 'Progressive exertional dyspnea and 4 kg weight gain over 10 days',
        historyNotes: '3-pillow orthopnea, PND, ran out of furosemide 1 week ago. No chest pain or fever.',
        examFindings: 'JVP elevated to 11 cm H2O, bibasilar crackles, S3 gallop at apex, 2+ pitting pedal edema bilaterally.',
        investigations: 'BNP 1,840 pg/mL, CXR: cardiomegaly + Kerley B lines + small bilateral effusions, Cr 1.3 (baseline 1.1), K+ 4.2.',
        reasoning: 'Classic acute-on-chronic volume overload ("warm and wet" profile). Initiated IV furosemide 40 mg BID, strict I/O and daily weights, resumed GDMT and added dapagliflozin prior to discharge.',
        learningPoints: 'Always check JVP at 45° and correlate with hepatojugular reflux; monitor daily BMP during aggressive diuresis.',
      },
      {
        id: 'cc_2',
        date: addDays(today, -3),
        subjectId: 'sub_surg',
        setting: 'Emergency Surgery Consult',
        title: 'Early Acute Appendicitis in Young Adult',
        patientSummary: '23F (anonymized), no significant PMH, LMP 2 weeks ago',
        chiefComplaint: 'Periumbilical pain migrating to RLQ over 18 hours',
        historyNotes: 'Anorexia, 1 episode of non-bilious emesis, low-grade fever. Urine hCG negative.',
        examFindings: 'Maximal tenderness at McBurney point, mild guarding, positive Rovsing sign, negative Murphy sign.',
        investigations: 'WBC 13.4 with 82% neutrophils, CRP 48 mg/L, CT abdomen: dilated 10 mm appendix with periappendiceal fat stranding.',
        reasoning: 'High pretest probability (Alvarado 8/10) confirmed by CT. Started IV cefoxitin, NPO, IV crystalloids, consented for laparoscopic appendectomy.',
        learningPoints: 'Always obtain urine pregnancy test in women of reproductive age before imaging or surgery to exclude ectopic pregnancy.',
      },
      {
        id: 'cc_3',
        date: addDays(today, -5),
        subjectId: 'sub_neuro',
        setting: 'Stroke Unit',
        title: 'Left MCA Acute Ischemic Stroke – Thrombectomy Candidate',
        patientSummary: '71M (anonymized), paroxysmal AFib, HTN',
        chiefComplaint: 'Sudden right-sided hemiplegia and global aphasia (LKW 2h prior)',
        historyNotes: 'Witnessed onset at breakfast. NIHSS 16 on arrival.',
        examFindings: 'Left gaze preference, right lower facial droop, 1/5 RUE/RLE strength, dense aphasia.',
        investigations: 'Non-contrast CT: hyperdense left MCA sign, no hemorrhage; CTA: proximal M1 occlusion.',
        reasoning: 'Received IV tenecteplase and transferred immediately for mechanical thrombectomy with TICI 3 recanalization.',
        learningPoints: 'Gaze deviation looks TOWARD the injured hemisphere in destructive cortical stroke ("eyes look toward the lesion").',
      },
      {
        id: 'cc_4',
        date: addDays(today, -7),
        subjectId: 'sub_oph',
        setting: 'Eye Clinic',
        title: 'Anterior Uveitis Associated with Ankylosing Spondylitis',
        patientSummary: '31M (anonymized), chronic inflammatory low back pain',
        chiefComplaint: 'Painful red right eye and photophobia for 3 days',
        historyNotes: 'Recurrent similar episode 1 year ago; morning back stiffness > 45 min.',
        examFindings: 'Circumlimbal ciliary flush, slightly constricted pupil (miosis), slit lamp showed 2+ anterior chamber cells and flare.',
        investigations: 'IOP 14 mmHg, HLA-B27 positive.',
        reasoning: 'Acute non-granulomatous anterior uveitis. Started topical prednisolone acetate drops and cycloplegic (cyclopentolate) to prevent posterior synechiae; coordinated rheumatology follow-up.',
        learningPoints: 'Ciliary flush + photophobia + constricted pupil = Anterior Uveitis (contrast with dilated pupil in acute glaucoma).',
      },
    ];

    const clinicalSkills = [
      { id: 'sk_1',  category: 'History-Taking',       name: 'Focused Chest Pain History (SOCRATES & ACS Risk)', status: 'competent',     practiceCount: 6, lastPracticed: addDays(today, -1), notes: 'Attending praised structured red-flag exclusion.' },
      { id: 'sk_2',  category: 'History-Taking',       name: 'Acute Abdominal Pain & Surgical History',          status: 'competent',     practiceCount: 5, lastPracticed: addDays(today, -3), notes: 'Remember OB/GYN & urinary review every time.' },
      { id: 'sk_3',  category: 'History-Taking',       name: 'Neurological & Syncope vs Seizure History',        status: 'practiced',     practiceCount: 3, lastPracticed: addDays(today, -4), notes: 'Need smoother collateral witness questioning.' },
      { id: 'sk_4',  category: 'Physical Examination', name: 'Complete Cardiovascular & JVP Examination',        status: 'competent',     practiceCount: 8, lastPracticed: addDays(today, -1), notes: 'Confident with precordial auscultation maneuvers.' },
      { id: 'sk_5',  category: 'Physical Examination', name: 'Cranial Nerves II–XII Systematic Exam',            status: 'practiced',     practiceCount: 4, lastPracticed: addDays(today, -2), notes: 'Speed up fundoscopy & Weber/Rinne transitions.' },
      { id: 'sk_6',  category: 'Physical Examination', name: 'Abdominal Exam (Inspection, Palpation, Special Signs)', status: 'competent',  practiceCount: 6, lastPracticed: addDays(today, -3), notes: 'Consistent Murphy, Rovsing, psoas, and shifting dullness.' },
      { id: 'sk_7',  category: 'Physical Examination', name: 'Rheumatology GALS & Hand Joint Examination',       status: 'practiced',     practiceCount: 2, lastPracticed: addDays(today, -6), notes: 'Practice differentiating Heberden/Bouchard vs synovitis.' },
      { id: 'sk_8',  category: 'Physical Examination', name: 'Direct Ophthalmoscopy & Visual Acuity / Fields',   status: 'practiced',     practiceCount: 3, lastPracticed: addDays(today, -5), notes: 'Improved red reflex & optic disc margin visualization.' },
      { id: 'sk_9',  category: 'Physical Examination', name: 'Otoscopy & Tuning Fork (Rinne / Weber) Exam',      status: 'competent',     practiceCount: 5, lastPracticed: addDays(today, -2), notes: 'Clear tympanic membrane landmark identification.' },
      { id: 'sk_10', category: 'Procedural Skills',    name: 'Peripheral IV Cannulation & Venipuncture',         status: 'competent',     practiceCount: 11,lastPracticed: addDays(today, -2), notes: 'Clean aseptic technique.' },
      { id: 'sk_11', category: 'Procedural Skills',    name: '12-Lead ECG Acquisition & Lead Placement',         status: 'competent',     practiceCount: 7, lastPracticed: addDays(today, -4), notes: 'Verify V1/V2 4th ICS sternal border accuracy.' },
      { id: 'sk_12', category: 'Procedural Skills',    name: 'Arterial Blood Gas (Radial Artery) Sampling',      status: 'practiced',     practiceCount: 2, lastPracticed: addDays(today, -8), notes: 'Always perform modified Allen test first.' },
      { id: 'sk_13', category: 'Procedural Skills',    name: 'Simple Interrupted Suturing & Knot Tying',         status: 'not_practiced', practiceCount: 0, lastPracticed: null,               notes: 'Scheduled for surgery skills lab next week.' },
      { id: 'sk_14', category: 'Communication',        name: 'Breaking Bad News (SPIKES Protocol)',              status: 'practiced',     practiceCount: 2, lastPracticed: addDays(today, -5), notes: 'Allow longer silence after warning shot.' },
      { id: 'sk_15', category: 'Investigations',       name: 'Systematic Chest X-Ray (ABCDE) Interpretation',    status: 'competent',     practiceCount: 9, lastPracticed: addDays(today, -1), notes: 'Consistently identify effusions, pneumothorax, edema.' },
      { id: 'sk_16', category: 'Investigations',       name: 'Acid-Base & ABG Compensation Calculation',         status: 'not_practiced', practiceCount: 0, lastPracticed: null,               notes: 'Drill Winter\'s formula & delta-delta gap.' },
    ];

    const osceStations = [
      {
        id: 'osce_1',
        title: 'Acute Chest Pain History & ECG Interpretation',
        subjectId: 'sub_med',
        stationType: 'History & Data',
        durationMinutes: 8,
        completed: true,
        lastAttemptDate: addDays(today, -2),
        scorePct: 88,
        checklist: [
          { text: 'Wash hands, introduce self, confirm patient identity', done: true },
          { text: 'Take full SOCRATES pain history', done: true },
          { text: 'Screen red flags (dissection, PE, pneumothorax, STEMI)', done: true },
          { text: 'Assess cardiovascular risk factors & medications', done: true },
          { text: 'Interpret provided 12-lead ECG accurately', done: true },
          { text: 'Outline immediate MONA / primary PCI plan clearly', done: false },
        ],
        feedback: 'Strong rapport and crisp ECG read. Remember to state door-to-balloon target time explicitly during summary.',
      },
      {
        id: 'osce_2',
        title: 'Cranial Nerve Examination (CN II–XII)',
        subjectId: 'sub_neuro',
        stationType: 'Physical Examination',
        durationMinutes: 8,
        completed: true,
        lastAttemptDate: addDays(today, -4),
        scorePct: 80,
        checklist: [
          { text: 'Explain exam steps clearly & ensure patient comfort', done: true },
          { text: 'Test visual acuity, fields, and pupillary light reflexes (CN II/III)', done: true },
          { text: 'Assess extraocular movements in H-pattern (CN III/IV/VI)', done: true },
          { text: 'Test facial sensation & muscles of mastication (CN V)', done: true },
          { text: 'Test facial expression symmetry (CN VII) & hearing (CN VIII)', done: true },
          { text: 'Assess palate elevation, trapezius/SCM, tongue deviation (CN IX–XII)', done: false },
        ],
        feedback: 'Ran 30 seconds short at CN XI/XII. Practice smooth grouping of eye exams to save 90 seconds.',
      },
      {
        id: 'osce_3',
        title: 'Vertigo Counseling & Dix-Hallpike Demonstration',
        subjectId: 'sub_ent',
        stationType: 'Examination & Counseling',
        durationMinutes: 8,
        completed: true,
        lastAttemptDate: today,
        scorePct: 92,
        checklist: [
          { text: 'Differentiate true vertigo from presyncope/disequilibrium', done: true },
          { text: 'Screen central stroke red flags (HINTS / focal deficits)', done: true },
          { text: 'Explain and safely perform Dix-Hallpike positioning', done: true },
          { text: 'Explain benign nature of BPPV and Epley maneuver clearly', done: true },
          { text: 'Provide safety advice (driving, falls) and follow-up plan', done: true },
        ],
        feedback: 'Clear jargon-free explanation of otoconia displacement. Excellent patient reassurance.',
      },
      {
        id: 'osce_4',
        title: 'Joint Examination & Methotrexate Counseling',
        subjectId: 'sub_rheum',
        stationType: 'Counseling',
        durationMinutes: 8,
        completed: false,
        lastAttemptDate: null,
        scorePct: null,
        checklist: [
          { text: 'Explain weekly (NOT daily) dosing schedule clearly', done: false },
          { text: 'Prescribe folic acid supplementation on non-MTX days', done: false },
          { text: 'Discuss lab monitoring (CBC, LFTs, Cr) and alcohol limits', done: false },
          { text: 'Emphasize strict teratogenicity / contraception counseling', done: false },
          { text: 'Review infection red flags and live vaccine avoidance', done: false },
        ],
        feedback: '',
      },
    ];

    const clinicalLogs = [
      {
        id: 'clog_1',
        date: addDays(today, -1),
        logType: 'History-Taking',
        subjectId: 'sub_med',
        title: 'Orthopnea & Volume Status Interview Practice',
        findings: 'Practiced quantifying pillow count, nocturia, dietary sodium intake, and medication adherence barriers with a ward patient.',
        reasoning: 'Identifying non-adherence to loop diuretics avoided unnecessary escalation of inpatient vasodilators.',
      },
      {
        id: 'clog_2',
        date: addDays(today, -2),
        logType: 'Physical Examination',
        subjectId: 'sub_oph',
        title: 'Slit-Lamp & Pupillary RAPD Practice',
        findings: 'Practiced swinging flashlight test for Relative Afferent Pupillary Defect (Marcus Gunn pupil) on 4 clinic patients.',
        reasoning: 'RAPD indicates unilateral or asymmetric optic nerve / severe retinal pathology — never caused by isolated cataract.',
      },
      {
        id: 'clog_3',
        date: addDays(today, -4),
        logType: 'Investigations & Reasoning',
        subjectId: 'sub_rheum',
        title: 'Autoantibody Panel Interpretation Workshop',
        findings: 'Reviewed ANA patterns, anti-dsDNA, anti-Sm, anti-Ro/La, RF, anti-CCP, and ANCA (c-ANCA/PR3 vs p-ANCA/MPO).',
        reasoning: 'Never order ANA without pretest clinical suspicion — false positives occur in up to 15% of healthy individuals.',
      },
    ];

    const notes = [
      {
        id: 'note_1',
        subjectId: 'sub_med',
        topicId: 'top_hf',
        title: 'Heart Failure (HFrEF) – Four Pillars & Acute Decompensation',
        content: `# Heart Failure Clinical Summary

## Foundational GDMT (HFrEF: LVEF <= 40%)
- **ARNI** (Sacubitril/Valsartan) preferred over ACEi/ARB — requires 36-hour washout after ACEi to prevent angioedema.
- **Beta-Blockers**: Only **Carvedilol**, **Metoprolol succinate**, and **Bisoprolol** reduce mortality. Initiate once euvolemic.
- **MRA**: Spironolactone or Eplerenone — check K+ (<5.0) and eGFR (>30).
- **SGLT2 Inhibitors**: Dapagliflozin or Empagliflozin — mortality benefit even without diabetes!

> **Clinical Pearl**: Loop diuretics (furosemide, bumetanide, torsemide) improve congestion and symptoms rapidly, but do **not** reduce long-term mortality.

## Hemodynamic Profiles (Forrester)
1. **Warm & Wet** (most common): IV loop diuretics + vasodilators if hypertensive.
2. **Cold & Wet** (cardiogenic shock): Inotropes (dobutamine/milrinone) + careful diuresis/mechanical support.
3. **Cold & Dry**: Cautious gentle fluid challenge if low filling pressures.`,
        tags: ['Cardiology', 'High-Yield', 'Ward'],
        favorite: true,
        important: true,
        updatedAt: addDays(today, -1),
      },
      {
        id: 'note_2',
        subjectId: 'sub_oph',
        topicId: 'top_vf',
        title: 'Visual Pathway Lesions – Quick Localization Map',
        content: `# Visual Field Defect Localization

## Key Rules for Exams & OSCE
- **Pre-chiasmal (Optic Nerve)**: Ipsilateral monocular vision loss + **RAPD**.
- **Optic Chiasm**: **Bitemporal hemianopia** (pituitary adenoma affects superior first; craniopharyngioma affects inferior first).
- **Optic Tract**: Contralateral **incongruous** homonymous hemianopia.
- **Meyer's Loop (Temporal Lobe)**: Contralateral superior quadrantanopia (*"Pie in the sky"*).
- **Baum's Loop (Parietal Lobe)**: Contralateral inferior quadrantanopia (*"Pie on the floor"*).
- **Occipital Cortex (PCA Stroke)**: Contralateral congruous homonymous hemianopia with **macular sparing** (dual MCA/PCA blood supply).`,
        tags: ['Neuro-Ophth', 'OSCE'],
        favorite: true,
        important: false,
        updatedAt: addDays(today, -2),
      },
      {
        id: 'note_3',
        subjectId: 'sub_rheum',
        topicId: 'top_sle',
        title: 'SLE Autoantibodies & Nephritis Flare Checklist',
        content: `# Systemic Lupus Erythematosus (SLE)

## High-Yield Autoantibodies
- **ANA**: Highest sensitivity (>95%); mandatory entry criterion for EULAR/ACR classification.
- **Anti-dsDNA**: High specificity; **tracks disease activity** and lupus nephritis.
- **Anti-Smith (Anti-Sm)**: Highest specificity; does not fluctuate with flares.
- **Anti-Ro (SSA) / Anti-La (SSB)**: Neonatal lupus (congenital heart block) & subacute cutaneous lupus.
- **Anti-histone**: Classic for drug-induced lupus (Hydralazine, Procainamide, Isoniazid, Minocycline).

> **Flare Workup**: Always check CBC (cytopenias), CMP, Urinalysis with microscopy (RBC casts), Urine protein/creatinine ratio, C3/C4 (low), and anti-dsDNA (high).`,
        tags: ['Autoimmune', 'Labs'],
        favorite: false,
        important: true,
        updatedAt: addDays(today, -3),
      },
      {
        id: 'note_4',
        subjectId: 'sub_surg',
        topicId: 'top_thyroid',
        title: 'Post-Thyroidectomy Complications & Emergency Management',
        content: `# Post-Thyroidectomy Ward Monitoring

## Life-Threatening Immediate Complication
- **Expanding Neck Hematoma**: Presents with stridor, neck tightness, hypoxia. **Open surgical wound immediately at the bedside** to decompress the trachea before returning to OR!

## Nerve & Endocrine Complications
1. **Recurrent Laryngeal Nerve (RLN) injury**: Unilateral = hoarseness; Bilateral = acute airway obstruction / biphasic stridor.
2. **External Branch of Superior Laryngeal Nerve**: Loss of high-pitched vocal projection (cricothyroid muscle).
3. **Hypocalcemia** (24–72h post-op): Perioral paresthesia, Chvostek & Trousseau signs -> check ionized calcium & PTH.`,
        tags: ['Surgery', 'Post-Op'],
        favorite: false,
        important: true,
        updatedAt: addDays(today, -4),
      },
      {
        id: 'note_5',
        subjectId: 'sub_neuro',
        topicId: 'top_stroke',
        title: 'Acute Ischemic Stroke Code Protocol',
        content: `# Acute Stroke Emergency Workflow

## First 15 Minutes (Door-to-CT)
- Establish **Last Known Well (LKW)** time precisely.
- Fingerstick **blood glucose** immediately (rule out hypoglycemia stroke mimic).
- **Non-contrast CT head** to exclude intracranial hemorrhage.
- Calculate **NIHSS** score.

## Reperfusion Windows
- **IV Thrombolysis (Alteplase / Tenecteplase)**: Within **4.5 hours** of LKW; BP must be **< 185/110 mmHg** prior to infusion.
- **Mechanical Thrombectomy**: Large vessel occlusion (ICA/M1) on CTA up to **24 hours** if salvageable penumbra on perfusion imaging.`,
        tags: ['Stroke', 'Emergency'],
        favorite: true,
        important: false,
        updatedAt: addDays(today, -1),
      },
    ];

    const attachments = [
      {
        id: 'att_1',
        noteId: 'note_2',
        name: 'visual-field-bitemporal-schematic.svg',
        mimeType: 'image/svg+xml',
        size: 1620,
        dataUrl: SCHEMATIC_VF_URL,
        createdAt: addDays(today, -2),
      },
      {
        id: 'att_2',
        noteId: 'note_1',
        name: 'anterior-stemi-lead-v3-schematic.svg',
        mimeType: 'image/svg+xml',
        size: 1840,
        dataUrl: SCHEMATIC_ECG_URL,
        createdAt: addDays(today, -1),
      },
    ];

    // 14 days of realistic study logs -> establishes an active 8-day streak!
    const logPattern = [
      { offset: -13, mins: 135, subjectId: 'sub_med',   activity: 'ACS ECG drills & notes' },
      { offset: -12, mins: 110, subjectId: 'sub_surg',  activity: 'Acute abdomen study' },
      { offset: -11, mins: 165, subjectId: 'sub_oph',   activity: 'Glaucoma cases & flashcards' },
      { offset: -10, mins: 90,  subjectId: 'sub_rheum', activity: 'RA pathophysiology review' },
      { offset: -9,  mins: 150, subjectId: 'sub_med',   activity: 'Cardiology quiz & review' },
      { offset: -7,  mins: 120, subjectId: 'sub_rheum', activity: 'SLE autoantibodies' },
      { offset: -6,  mins: 180, subjectId: 'sub_oph',   activity: 'Visual pathways & quiz' },
      { offset: -5,  mins: 140, subjectId: 'sub_ent',   activity: 'ENT otitis & epistaxis' },
      { offset: -4,  mins: 195, subjectId: 'sub_neuro', activity: 'Cranial nerve OSCE prep' },
      { offset: -3,  mins: 160, subjectId: 'sub_surg',  activity: 'Surgery & ENT mixed quiz' },
      { offset: -2,  mins: 210, subjectId: 'sub_med',   activity: 'Chest pain OSCE & HFrEF' },
      { offset: -1,  mins: 175, subjectId: 'sub_neuro', activity: 'Stroke code sprint & cards' },
      { offset: 0,   mins: 95,  subjectId: 'sub_ent',   activity: 'Vertigo OSCE & flashcard review' },
    ];

    const studyLogs = logPattern.map((entry, idx) => ({
      id: `log_${idx + 1}`,
      date: addDays(today, entry.offset),
      minutes: entry.mins,
      subjectId: entry.subjectId,
      activity: entry.activity,
      createdAt: new Date().toISOString(),
    }));

    const settings = [
      {
        id: 'app_settings',
        studentName: 'Maya Lin',
        clinicalYear: 'MS4 – Clinical Clerkship',
        currentRotation: 'Internal Medicine & Cardiology',
        dailyGoalHours: 3.5,
        weeklyGoalHours: 24,
        theme: 'light',
        aiProvider: 'none',
        aiApiKey: '',
        aiModel: 'gemini-2.5-flash',
        seededDemo: true,
      },
    ];

    return {
      subjects,
      topics,
      tasks,
      flashcards,
      questions,
      quizSessions,
      clinicalCases,
      clinicalSkills,
      osceStations,
      clinicalLogs,
      notes,
      attachments,
      studyLogs,
      settings,
    };
  }

  async function seedIfEmpty() {
    const existingSubjects = await MedTrack.DB.getAll('subjects');
    const existingSettings = await MedTrack.DB.get('settings', 'app_settings');
    if (existingSubjects.length > 0 || existingSettings) {
      return false;
    }
    try {
      const res = await fetch('templates/template_fom_scu.json');
      if (res.ok) {
        const tpl = await res.json();
        if (tpl && tpl.stores) {
          await MedTrack.DB.importAll(tpl);
          return true;
        }
      }
    } catch (_) {}
    const demo = buildDemoData();
    for (const [store, items] of Object.entries(demo)) {
      await MedTrack.DB.bulkPut(store, items);
    }
    return true;
  }

  async function resetToDemo() {
    await MedTrack.DB.clearAll();
    const demo = buildDemoData();
    for (const [store, items] of Object.entries(demo)) {
      await MedTrack.DB.bulkPut(store, items);
    }
  }

  async function clearToBlank(keepProfile = true) {
    const currentSettings = keepProfile ? await MedTrack.DB.get('settings', 'app_settings') : null;
    await MedTrack.DB.clearAll();
    const baseSettings = Object.assign(
      {
        id: 'app_settings',
        studentName: 'Medical Student',
        clinicalYear: 'Clinical Year',
        currentRotation: 'General Rotation',
        dailyGoalHours: 3,
        weeklyGoalHours: 20,
        theme: 'light',
        aiProvider: 'none',
        aiApiKey: '',
        aiModel: 'gemini-2.5-flash',
        seededDemo: false,
      },
      currentSettings || {},
      { seededDemo: false }
    );
    await MedTrack.DB.put('settings', baseSettings);
  }

  MedTrack.Seed = {
    buildDemoData,
    seedIfEmpty,
    resetToDemo,
    clearToBlank,
    SCHEMATIC_ECG_URL,
    SCHEMATIC_VF_URL,
  };
})(window);
