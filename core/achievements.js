// core/achievements.js
// Unified Course Tracking, Achievements, Badges & Verifiable Certificate Engine
import { configManager } from './config.js';
import { contentDB } from './db.js';
import { escapeHtml, sanitizeUrl } from '../utils/sanitize.js';

export const DEFAULT_ACHIEVEMENTS = [
  {
    id: 'ach_first_lesson',
    title: 'First Step',
    description: 'Complete your very first course lesson.',
    icon: '🌱',
    imageUrl: '',
    ruleType: 'first_lesson',
    threshold: 1,
    courseId: '',
    tier: 'bronze',
    xp: 50,
    color: '#d97706',
    enabled: true
  },
  {
    id: 'ach_module_master',
    title: 'Module Finisher',
    description: 'Complete every lesson inside a course module.',
    icon: '📘',
    imageUrl: '',
    ruleType: 'module_completed',
    threshold: 1,
    courseId: '',
    tier: 'silver',
    xp: 100,
    color: '#475569',
    enabled: true
  },
  {
    id: 'ach_dedicated_learner',
    title: 'Dedicated Learner',
    description: 'Complete 5 lessons across the platform.',
    icon: '🔥',
    imageUrl: '',
    ruleType: 'lessons_completed_count',
    threshold: 5,
    courseId: '',
    tier: 'silver',
    xp: 150,
    color: '#ea580c',
    enabled: true
  },
  {
    id: 'ach_quiz_ace',
    title: 'Quiz Ace',
    description: 'Achieve 90% or higher on any interactive course assessment.',
    icon: '🎯',
    imageUrl: '',
    ruleType: 'quiz_score_threshold',
    threshold: 90,
    courseId: '',
    tier: 'gold',
    xp: 150,
    color: '#ca8a04',
    enabled: true
  },
  {
    id: 'ach_course_graduate',
    title: 'Course Graduate',
    description: 'Complete 100% of any structured course.',
    icon: '🎓',
    imageUrl: '',
    ruleType: 'course_completed',
    threshold: 1,
    courseId: '',
    tier: 'gold',
    xp: 250,
    color: '#2563eb',
    enabled: true
  },
  {
    id: 'ach_master_scholar',
    title: 'Master Scholar',
    description: 'Complete 3 full courses across the academy.',
    icon: '👑',
    imageUrl: '',
    ruleType: 'courses_completed_count',
    threshold: 3,
    courseId: '',
    tier: 'platinum',
    xp: 500,
    color: '#7c3aed',
    enabled: true
  }
];

export const DEFAULT_CERTIFICATE_CONFIG = {
  enabled: true,
  certificateTitle: 'Certificate of Completion',
  subtitle: 'THIS RECOGNIZES THAT',
  bodyTemplate: 'Has successfully completed all curriculum requirements for',
  issuerName: 'Foundation Academy',
  signatoryName: 'Program Director',
  signatoryTitle: 'Lead Instructor & Principal',
  signatureUrl: '',
  accentColor: '#1e3a8a',
  sealText: 'VERIFIED',
  idPrefix: 'FND',
  minQuizScore: 0
};

export const TIER_STYLES = {
  bronze: { bg: '#fff7ed', border: '#fdba74', text: '#9a3412', label: 'Bronze' },
  silver: { bg: '#f8fafc', border: '#cbd5e1', text: '#334155', label: 'Silver' },
  gold: { bg: '#fefce8', border: '#fde047', text: '#854d0e', label: 'Gold' },
  platinum: { bg: '#f5f3ff', border: '#c4b5fd', text: '#5b21b6', label: 'Platinum' }
};

export function getLmsConfig() {
  const cfg = configManager.current || {};
  const lms = cfg.lmsConfig || {};
  const biz = cfg.businessProfile || {};
  const author = cfg.authorProfile || {};

  const achievements = Array.isArray(lms.achievements) && lms.achievements.length > 0
    ? lms.achievements
    : DEFAULT_ACHIEVEMENTS.map((a) => ({ ...a }));

  const certificateDefaults = {
    ...DEFAULT_CERTIFICATE_CONFIG,
    issuerName: biz.dba || biz.legalName || cfg.siteTitle || DEFAULT_CERTIFICATE_CONFIG.issuerName,
    signatoryName: author.name || DEFAULT_CERTIFICATE_CONFIG.signatoryName,
    signatoryTitle: author.role || DEFAULT_CERTIFICATE_CONFIG.signatoryTitle,
    signatureUrl: author.signatureUrl || '',
    ...(lms.certificateDefaults || {})
  };

  return { achievements, certificateDefaults };
}

export function getCourseBadgeConfig(course) {
  const cfg = course?.badgeConfig || {};
  return {
    enabled: cfg.enabled !== false,
    title: cfg.title || `${course?.title || 'Course'} Graduate`,
    description: cfg.description || `Awarded for completing 100% of ${course?.title || 'this course'}.`,
    icon: cfg.icon || '🏆',
    imageUrl: cfg.imageUrl || '',
    color: cfg.color || '#2563eb',
    tier: cfg.tier || 'gold',
    xp: Number.isFinite(Number(cfg.xp)) ? Number(cfg.xp) : 250
  };
}

export function getCourseCertificateConfig(course) {
  const { certificateDefaults } = getLmsConfig();
  const cfg = course?.certificateConfig || {};
  return {
    ...certificateDefaults,
    ...Object.fromEntries(Object.entries(cfg).filter(([, v]) => v !== undefined && v !== null && v !== '')),
    enabled: cfg.enabled !== false && certificateDefaults.enabled !== false,
    minQuizScore: Number.isFinite(Number(cfg.minQuizScore)) ? Number(cfg.minQuizScore) : (certificateDefaults.minQuizScore || 0)
  };
}

export function getCourseLessonsFlat(course) {
  const flat = [];
  (course?.modules || []).forEach((mod) => {
    (mod.lessons || []).forEach((lesson) => {
      flat.push({ ...lesson, moduleId: mod.id, moduleTitle: mod.title });
    });
  });
  return flat;
}

export function computeCourseStats(course, progress) {
  const allLessons = getCourseLessonsFlat(course);
  const completedSet = new Set(progress?.completedLessons || []);
  const validLessonIds = new Set(allLessons.map((l) => l.id));
  const completedCount = [...completedSet].filter((id) => validLessonIds.has(id)).length;
  const totalLessons = allLessons.length;
  const percentage = totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0;

  let completedModules = 0;
  (course?.modules || []).forEach((mod) => {
    const lessons = mod.lessons || [];
    if (lessons.length > 0 && lessons.every((l) => completedSet.has(l.id))) {
      completedModules += 1;
    }
  });

  let highestQuizScore = 0;
  let totalScore = 0;
  let quizCount = 0;
  if (progress?.h5pScores && typeof progress.h5pScores === 'object') {
    Object.values(progress.h5pScores).forEach((rec) => {
      const pct = Number(rec?.percentage);
      if (Number.isFinite(pct)) {
        highestQuizScore = Math.max(highestQuizScore, pct);
        totalScore += pct;
        quizCount += 1;
      }
    });
  }
  const averageQuizScore = quizCount > 0 ? Math.round(totalScore / quizCount) : null;

  return {
    totalLessons,
    completedCount,
    percentage,
    completedModules,
    isCompleted: totalLessons > 0 && completedCount >= totalLessons,
    highestQuizScore,
    averageQuizScore,
    quizCount
  };
}

export function generateCredentialId(prefix = 'FND', userId = '', courseId = '') {
  const cleanPrefix = String(prefix || 'FND').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12) || 'FND';
  const year = new Date().getFullYear();
  const seed = `${userId}:${courseId}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
  return `${cleanPrefix}-${year}-${code}`;
}

export function describeAchievementRule(ach) {
  const threshold = Number(ach.threshold || 1);
  switch (ach.ruleType) {
    case 'first_lesson':
      return 'Complete your first lesson';
    case 'lessons_completed_count':
      return `Complete ${threshold} lesson${threshold === 1 ? '' : 's'}`;
    case 'module_completed':
      return `Complete ${threshold} full module${threshold === 1 ? '' : 's'}`;
    case 'quiz_score_threshold':
      return `Score ${threshold}%+ on a quiz`;
    case 'course_completed':
      return ach.courseId ? 'Complete the linked course (100%)' : 'Complete any course (100%)';
    case 'courses_completed_count':
      return `Complete ${threshold} full course${threshold === 1 ? '' : 's'}`;
    case 'manual_award':
      return 'Awarded by an administrator';
    default:
      return ach.description || 'Complete milestone';
  }
}

/**
 * Evaluates all configured global achievements, per-course completion badge, and course certificate
 * for an authenticated user after a lesson or quiz update. Persists newly earned rewards idempotently.
 */
export async function evaluateAndAwardProgress(user, course, currentProgress) {
  if (!user || !user.uid || !course) {
    return { newlyUnlockedAchievements: [], newlyIssuedCertificate: null, achievements: [], certificates: [] };
  }

  const { achievements: configuredRules } = getLmsConfig();
  const [existingAchievements, existingCertificates, allProgressList, allCourses] = await Promise.all([
    contentDB.getUserAchievements(user.uid),
    contentDB.getUserCertificates(user.uid),
    contentDB.getUserAllProgress(user.uid),
    contentDB.getContentByType('education', 50)
  ]);

  const earnedMap = new Map((existingAchievements || []).map((a) => [a.id, a]));
  const certMap = new Map((existingCertificates || []).map((c) => [c.courseId || c.id, c]));

  // Merge currentProgress into allProgressList snapshot so evaluation sees the latest write immediately
  const progressByCourse = new Map();
  (allProgressList || []).forEach((p) => {
    if (p?.courseId) progressByCourse.set(p.courseId, p);
  });
  progressByCourse.set(course.id, { ...currentProgress, courseId: course.id, userId: user.uid });

  const courseById = new Map((allCourses || []).map((c) => [c.id, c]));
  courseById.set(course.id, course);

  let totalLessonsCompleted = 0;
  let totalModulesCompleted = 0;
  let totalCoursesCompleted = 0;
  let highestQuizAcrossAll = 0;
  const completedCourseIds = new Set();

  for (const [cid, prog] of progressByCourse.entries()) {
    const c = courseById.get(cid);
    if (c) {
      const stats = computeCourseStats(c, prog);
      totalLessonsCompleted += stats.completedCount;
      totalModulesCompleted += stats.completedModules;
      highestQuizAcrossAll = Math.max(highestQuizAcrossAll, stats.highestQuizScore);
      if (stats.isCompleted) {
        totalCoursesCompleted += 1;
        completedCourseIds.add(cid);
      }
    } else {
      totalLessonsCompleted += (prog.completedLessons || []).length;
    }
  }

  const currentStats = computeCourseStats(course, currentProgress);
  const newlyUnlockedAchievements = [];
  const nowIso = new Date().toISOString();

  // 1. Evaluate global / admin-configured achievement rules
  for (const rule of configuredRules) {
    if (!rule || rule.enabled === false || earnedMap.has(rule.id)) continue;
    if (rule.ruleType === 'manual_award') continue;

    // If scoped to a specific course, only evaluate against that course
    if (rule.courseId && rule.courseId !== course.id && !completedCourseIds.has(rule.courseId)) {
      continue;
    }

    const threshold = Number(rule.threshold || 1);
    let satisfied = false;

    if (rule.ruleType === 'first_lesson') {
      satisfied = totalLessonsCompleted >= 1;
    } else if (rule.ruleType === 'lessons_completed_count') {
      satisfied = rule.courseId
        ? (rule.courseId === course.id && currentStats.completedCount >= threshold)
        : totalLessonsCompleted >= threshold;
    } else if (rule.ruleType === 'module_completed') {
      satisfied = rule.courseId
        ? (rule.courseId === course.id && currentStats.completedModules >= threshold)
        : totalModulesCompleted >= threshold;
    } else if (rule.ruleType === 'quiz_score_threshold') {
      satisfied = rule.courseId
        ? (rule.courseId === course.id && currentStats.highestQuizScore >= threshold)
        : highestQuizAcrossAll >= threshold;
    } else if (rule.ruleType === 'course_completed') {
      satisfied = rule.courseId
        ? completedCourseIds.has(rule.courseId)
        : totalCoursesCompleted >= 1;
    } else if (rule.ruleType === 'courses_completed_count') {
      satisfied = totalCoursesCompleted >= threshold;
    }

    if (satisfied) {
      const record = {
        id: rule.id,
        userId: user.uid,
        title: rule.title,
        description: rule.description || describeAchievementRule(rule),
        icon: rule.icon || '🏅',
        imageUrl: rule.imageUrl || '',
        tier: rule.tier || 'bronze',
        xp: Number(rule.xp || 50),
        color: rule.color || '#2563eb',
        ruleType: rule.ruleType,
        courseId: rule.courseId || course.id,
        courseTitle: course.title || '',
        unlockedAt: nowIso
      };
      await contentDB.saveUserAchievement(user.uid, record);
      earnedMap.set(record.id, record);
      newlyUnlockedAchievements.push(record);
    }
  }

  // 2. Evaluate Course-Specific Completion Badge
  const courseBadge = getCourseBadgeConfig(course);
  const courseBadgeId = `course_badge_${course.id}`;
  if (currentStats.isCompleted && courseBadge.enabled && !earnedMap.has(courseBadgeId)) {
    const badgeRecord = {
      id: courseBadgeId,
      userId: user.uid,
      title: courseBadge.title,
      description: courseBadge.description,
      icon: courseBadge.icon,
      imageUrl: courseBadge.imageUrl,
      tier: courseBadge.tier,
      xp: courseBadge.xp,
      color: courseBadge.color,
      ruleType: 'course_badge',
      courseId: course.id,
      courseTitle: course.title || '',
      unlockedAt: nowIso
    };
    await contentDB.saveUserAchievement(user.uid, badgeRecord);
    earnedMap.set(badgeRecord.id, badgeRecord);
    newlyUnlockedAchievements.push(badgeRecord);
  }

  // 3. Evaluate & Issue Verifiable Course Completion Certificate
  let newlyIssuedCertificate = null;
  const certConfig = getCourseCertificateConfig(course);
  const meetsQuizMin =
    !certConfig.minQuizScore ||
    currentStats.quizCount === 0 ||
    (currentStats.averageQuizScore !== null && currentStats.averageQuizScore >= certConfig.minQuizScore);

  if (currentStats.isCompleted && certConfig.enabled && meetsQuizMin && !certMap.has(course.id)) {
    const credentialId = generateCredentialId(certConfig.idPrefix, user.uid, course.id);
    const certRecord = {
      id: `cert_${course.id}`,
      credentialId,
      userId: user.uid,
      recipientName: user.displayName || user.name || user.email || 'Certified Learner',
      recipientEmail: user.email || '',
      courseId: course.id,
      courseTitle: course.title || 'Certified Course',
      certificateTitle: certConfig.certificateTitle,
      subtitle: certConfig.subtitle,
      bodyTemplate: certConfig.bodyTemplate,
      issuerName: certConfig.issuerName,
      signatoryName: certConfig.signatoryName,
      signatoryTitle: certConfig.signatoryTitle,
      signatureUrl: certConfig.signatureUrl || '',
      accentColor: certConfig.accentColor || '#1e3a8a',
      sealText: certConfig.sealText || 'VERIFIED',
      averageQuizScore: currentStats.averageQuizScore,
      totalLessons: currentStats.totalLessons,
      issuedAt: nowIso
    };
    await contentDB.saveUserCertificate(user.uid, certRecord);
    certMap.set(course.id, certRecord);
    newlyIssuedCertificate = certRecord;
  }

  return {
    newlyUnlockedAchievements,
    newlyIssuedCertificate,
    achievements: [...earnedMap.values()],
    certificates: [...certMap.values()]
  };
}

/**
 * Generates a high-resolution, XSS-safe vector SVG Certificate suitable for preview, download, and PDF printing.
 */
export function renderCertificateSvg(cert = {}) {
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(String(cert.accentColor || '').trim())
    ? cert.accentColor.trim()
    : '#1e3a8a';
  const issuer = escapeHtml(cert.issuerName || 'Foundation Academy');
  const title = escapeHtml(cert.certificateTitle || 'Certificate of Completion');
  const subtitle = escapeHtml(cert.subtitle || 'THIS RECOGNIZES THAT');
  const recipient = escapeHtml(cert.recipientName || 'Distinguished Learner');
  const bodyText = escapeHtml(cert.bodyTemplate || 'Has successfully completed all curriculum requirements for');
  const courseTitle = escapeHtml(cert.courseTitle || 'Foundation Masterclass');
  const signatoryName = escapeHtml(cert.signatoryName || 'Program Director');
  const signatoryTitle = escapeHtml(cert.signatoryTitle || 'Lead Instructor');
  const sealText = escapeHtml((cert.sealText || 'VERIFIED').toUpperCase().slice(0, 12));
  const credentialId = escapeHtml(cert.credentialId || 'FND-2026-SAMPLE');
  const issuedDate = escapeHtml(
    cert.issuedAt
      ? new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const scoreLine =
    cert.averageQuizScore !== null && cert.averageQuizScore !== undefined
      ? `Assessment Average: ${escapeHtml(String(cert.averageQuizScore))}%`
      : `${escapeHtml(String(cert.totalLessons || 'All'))} Curriculum Modules Completed`;

  const safeSigUrl = cert.signatureUrl ? sanitizeUrl(cert.signatureUrl, '') : '';
  const sigImageMarkup = safeSigUrl
    ? `<image href="${escapeHtml(safeSigUrl)}" x="210" y="615" width="180" height="55" preserveAspectRatio="xMidYMid meet" />`
    : `<text x="300" y="660" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="30" fill="${accent}">${signatoryName}</text>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850" role="img" aria-label="${title} for ${recipient}">
  <defs>
    <linearGradient id="certBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#f8fafc"/>
    </linearGradient>
    <linearGradient id="sealGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>

  <!-- Canvas & Double Ornamental Frame -->
  <rect x="0" y="0" width="1200" height="850" fill="url(#certBg)"/>
  <rect x="28" y="28" width="1144" height="794" fill="none" stroke="${accent}" stroke-width="6"/>
  <rect x="44" y="44" width="1112" height="762" fill="none" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.45"/>

  <!-- Corner Accents -->
  <path d="M44 104 L44 44 L104 44" fill="none" stroke="${accent}" stroke-width="8"/>
  <path d="M1096 44 L1156 44 L1156 104" fill="none" stroke="${accent}" stroke-width="8"/>
  <path d="M44 746 L44 806 L104 806" fill="none" stroke="${accent}" stroke-width="8"/>
  <path d="M1096 806 L1156 806 L1156 746" fill="none" stroke="${accent}" stroke-width="8"/>

  <!-- Issuer Header -->
  <text x="600" y="120" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="800" letter-spacing="6" fill="${accent}">${issuer.toUpperCase()}</text>
  <line x1="470" y1="140" x2="730" y2="140" stroke="${accent}" stroke-width="2" stroke-opacity="0.4"/>

  <!-- Certificate Heading -->
  <text x="600" y="220" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="700" fill="#0f172a">${title}</text>
  <text x="600" y="275" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" letter-spacing="4" fill="#64748b">${subtitle}</text>

  <!-- Recipient Name -->
  <text x="600" y="365" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="54" font-weight="700" fill="${accent}">${recipient}</text>
  <line x1="280" y1="390" x2="920" y2="390" stroke="#cbd5e1" stroke-width="2"/>

  <!-- Course Description & Title -->
  <text x="600" y="445" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" fill="#475569">${bodyText}</text>
  <text x="600" y="505" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="700" fill="#0f172a">${courseTitle}</text>
  <text x="600" y="548" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="17" font-weight="600" fill="#64748b">${scoreLine}</text>

  <!-- Left: Signatory Block -->
  ${sigImageMarkup}
  <line x1="160" y1="678" x2="440" y2="678" stroke="#334155" stroke-width="2"/>
  <text x="300" y="708" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#0f172a">${signatoryName}</text>
  <text x="300" y="732" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" fill="#64748b">${signatoryTitle}</text>

  <!-- Center: Embossed Seal -->
  <circle cx="600" cy="676" r="62" fill="url(#sealGrad)"/>
  <circle cx="600" cy="676" r="52" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 4" stroke-opacity="0.85"/>
  <text x="600" y="672" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="800" letter-spacing="2" fill="#ffffff">${sealText}</text>
  <text x="600" y="694" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" fill="#e2e8f0">CREDENTIAL</text>

  <!-- Right: Date & Credential ID -->
  <text x="900" y="660" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="22" font-weight="700" fill="#0f172a">${issuedDate}</text>
  <line x1="760" y1="678" x2="1040" y2="678" stroke="#334155" stroke-width="2"/>
  <text x="900" y="708" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="700" fill="#0f172a">Date of Issuance</text>
  <text x="900" y="732" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" fill="#64748b">ID: ${credentialId}</text>
</svg>`;
}

export function downloadCertificateSvg(cert) {
  if (typeof document === 'undefined') return;
  const svg = renderCertificateSvg(cert);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = String(cert.credentialId || cert.courseId || 'certificate').replace(/[^a-zA-Z0-9_-]/g, '-');
  a.href = url;
  a.download = `${slug}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printCertificatePdf(cert) {
  if (typeof window === 'undefined') return;
  const svg = renderCertificateSvg(cert);
  const win = window.open('', '_blank', 'width=1100,height=800');
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>${escapeHtml(cert.certificateTitle || 'Certificate')} - ${escapeHtml(cert.recipientName || '')}</title><style>@page{size:landscape;margin:0;}body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f1f5f9;}svg{max-width:100vw;max-height:100vh;width:100%;height:auto;box-shadow:0 12px 30px rgba(0,0,0,0.18);}@media print{body{background:#fff;}svg{box-shadow:none;}}</style></head><body>${svg}<script>window.onload=function(){window.print();};</script></body></html>`);
  win.document.close();
}

export function openCertificateModal(cert) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('foundation-certificate-preview-modal');
  if (existing) existing.remove();

  const svg = renderCertificateSvg(cert);
  const modal = document.createElement('div');
  modal.id = 'foundation-certificate-preview-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:10050;display:flex;align-items:center;justify-content:center;padding:1.5rem;box-sizing:border-box;';

  modal.innerHTML = `
    <div style="background:#ffffff;border-radius:12px;max-width:960px;width:100%;max-height:94vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:1rem 1.25rem;background:#0f172a;color:#ffffff;">
        <div>
          <strong style="font-size:1rem;">🏆 ${escapeHtml(cert.certificateTitle || 'Certificate')}</strong>
          <span style="font-size:0.78rem;color:#94a3b8;margin-left:0.75rem;">ID: ${escapeHtml(cert.credentialId || 'PREVIEW')}</span>
        </div>
        <button type="button" id="btn-close-cert-modal" style="background:transparent;border:none;color:#ffffff;font-size:1.5rem;cursor:pointer;line-height:1;">&times;</button>
      </div>
      <div style="padding:1.25rem;overflow:auto;background:#e2e8f0;display:flex;justify-content:center;">
        <div style="width:100%;max-width:880px;background:#ffffff;box-shadow:0 8px 24px rgba(0,0,0,0.15);line-height:0;">
          ${svg.replace(/width="1200" height="850"/, 'style="width:100%;height:auto;display:block;"')}
        </div>
      </div>
      <div style="padding:1rem 1.25rem;background:#f8fafc;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;gap:0.75rem;flex-wrap:wrap;">
        <button type="button" id="btn-modal-download-svg" style="padding:8px 16px;background:#2563eb;color:#ffffff;border:none;border-radius:6px;font-weight:700;cursor:pointer;font-size:0.85rem;">⬇ Download SVG</button>
        <button type="button" id="btn-modal-print-pdf" style="padding:8px 16px;background:#0f766e;color:#ffffff;border:none;border-radius:6px;font-weight:700;cursor:pointer;font-size:0.85rem;">🖨 Print / Save PDF</button>
        <button type="button" id="btn-modal-done-cert" style="padding:8px 16px;background:#e2e8f0;color:#1e293b;border:none;border-radius:6px;font-weight:700;cursor:pointer;font-size:0.85rem;">Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  const close = () => modal.remove();
  modal.querySelector('#btn-close-cert-modal')?.addEventListener('click', close);
  modal.querySelector('#btn-modal-done-cert')?.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  modal.querySelector('#btn-modal-download-svg')?.addEventListener('click', () => downloadCertificateSvg(cert));
  modal.querySelector('#btn-modal-print-pdf')?.addEventListener('click', () => printCertificatePdf(cert));
}
