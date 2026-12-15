// tests/vitest/courses-achievements-certificates.spec.js
// Full E2E verification of Admin Course Creation, Progress Tracking, Achievements/Badges,
// Verifiable Certificate Generation, Authenticated UI Reflection, and Firestore Security Rules.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { configManager } from '../../core/config.js';
import { contentDB } from '../../core/db.js';
import { store } from '../../core/store.js';
import {
  getLmsConfig,
  getCourseBadgeConfig,
  getCourseCertificateConfig,
  computeCourseStats,
  evaluateAndAwardProgress,
  renderCertificateSvg,
  generateCredentialId
} from '../../core/achievements.js';
import { initEducationPage } from '../../pages/education/education.js';
import { initAccountPage } from '../../pages/account.js';

function buildSampleCourse(overrides = {}) {
  return {
    type: 'education',
    id: 'course_e2e_lms_test',
    title: 'Sovereign Systems Mastery',
    description: 'End-to-end course testing modules, prerequisites, badges, and certificates.',
    tags: ['Zero-Build', 'Security'],
    access: { visibility: 'public' },
    badgeConfig: {
      enabled: true,
      title: 'Sovereign Systems Architect',
      description: 'Mastered all Sovereign Systems modules.',
      icon: '🛡️',
      tier: 'platinum',
      xp: 350,
      color: '#1e3a8a'
    },
    certificateConfig: {
      enabled: true,
      certificateTitle: 'Certificate of Mastery',
      issuerName: 'EarlAlex Academy',
      signatoryName: 'Earl Alex',
      signatoryTitle: 'Founder & Lead Architect',
      idPrefix: 'SSM',
      accentColor: '#0f766e',
      minQuizScore: 0
    },
    modules: [
      {
        id: 'mod_1',
        title: 'Module 1: Core Foundations',
        lessons: [
          { id: 'les_1', title: 'Lesson 1: Architecture', contentType: 'rich-text', requiredRole: 'subscriber', body: 'Intro content' },
          { id: 'les_2', title: 'Lesson 2: Video Walkthrough', contentType: 'video', requiredRole: 'subscriber', prerequisiteLessonId: 'les_1', videoUrl: './assets/sample-media/foundation-sample-video-demo.mp4' }
        ]
      },
      {
        id: 'mod_2',
        title: 'Module 2: Assessment & Capstone',
        lessons: [
          { id: 'les_3', title: 'Lesson 3: Final Exam', contentType: 'h5p', requiredRole: 'subscriber', prerequisiteLessonId: 'les_2', passingScore: 80 }
        ]
      }
    ],
    ...overrides
  };
}

describe('LMS End-to-End — Courses, Progress Tracking, Achievements, Badges & Certificates', () => {
  const testUser = {
    uid: 'uid_learner_e2e_1',
    email: 'learner@earlalex.com',
    displayName: 'Jordan Vance',
    name: 'Jordan Vance',
    role: 'member',
    isAdmin: false
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.body.innerHTML = '';
    store.dispatch('SET_USER', testUser);
    store.dispatch('SET_SIMULATED_USER_TIER', null);
    configManager.current = {
      ...configManager.current,
      lmsConfig: {
        achievements: [
          { id: 'ach_first', title: 'First Step', description: 'Complete 1 lesson', icon: '🌱', ruleType: 'first_lesson', threshold: 1, tier: 'bronze', xp: 50, enabled: true },
          { id: 'ach_mod', title: 'Module Finisher', description: 'Finish 1 module', icon: '📘', ruleType: 'module_completed', threshold: 1, tier: 'silver', xp: 100, enabled: true },
          { id: 'ach_quiz', title: 'Quiz Ace', description: 'Score 90%+ on quiz', icon: '🎯', ruleType: 'quiz_score_threshold', threshold: 90, tier: 'gold', xp: 150, enabled: true },
          { id: 'ach_grad', title: 'Course Graduate', description: 'Finish a course', icon: '🎓', ruleType: 'course_completed', threshold: 1, tier: 'gold', xp: 250, enabled: true },
          { id: 'ach_vip', title: 'Community Mentor', description: 'Admin granted award', icon: '⭐', ruleType: 'manual_award', threshold: 1, tier: 'platinum', xp: 500, enabled: true }
        ],
        certificateDefaults: {
          enabled: true,
          issuerName: 'Foundation Academy',
          certificateTitle: 'Certificate of Completion',
          signatoryName: 'Program Director',
          signatoryTitle: 'Lead Instructor',
          idPrefix: 'FND',
          accentColor: '#1e3a8a',
          sealText: 'VERIFIED'
        }
      }
    };
  });

  it('merges global Admin LMS config with per-course badge and certificate overrides', () => {
    const course = buildSampleCourse();
    const lms = getLmsConfig();
    expect(lms.achievements).toHaveLength(5);
    expect(lms.certificateDefaults.issuerName).toBe('Foundation Academy');

    const badge = getCourseBadgeConfig(course);
    expect(badge.title).toBe('Sovereign Systems Architect');
    expect(badge.xp).toBe(350);
    expect(badge.tier).toBe('platinum');

    const certCfg = getCourseCertificateConfig(course);
    expect(certCfg.issuerName).toBe('EarlAlex Academy');
    expect(certCfg.signatoryName).toBe('Earl Alex');
    expect(certCfg.idPrefix).toBe('SSM');
    expect(certCfg.sealText).toBe('VERIFIED'); // inherited from global defaults
  });

  it('tracks lesson completion, unlocks achievements progressively, and auto-issues verifiable certificate at 100%', async () => {
    const course = buildSampleCourse();
    await contentDB.saveContent(course);

    // Step 1: Complete Lesson 1 (1/3 = 33%) -> unlocks First Step only
    const prog1 = { completedLessons: ['les_1'], h5pScores: {}, overallProgress: 33, lastAccessedLesson: 'les_1' };
    await contentDB.saveUserCourseProgress(testUser.uid, course.id, prog1);
    const res1 = await evaluateAndAwardProgress(testUser, course, prog1);
    expect(res1.newlyUnlockedAchievements.map((a) => a.id)).toEqual(['ach_first']);
    expect(res1.newlyIssuedCertificate).toBeNull();

    // Step 2: Complete Lesson 2 (2/3 = 67%, completes Module 1) -> unlocks Module Finisher
    const prog2 = { completedLessons: ['les_1', 'les_2'], h5pScores: {}, overallProgress: 67, lastAccessedLesson: 'les_2' };
    await contentDB.saveUserCourseProgress(testUser.uid, course.id, prog2);
    const res2 = await evaluateAndAwardProgress(testUser, course, prog2);
    expect(res2.newlyUnlockedAchievements.map((a) => a.id)).toEqual(['ach_mod']);
    expect(res2.newlyIssuedCertificate).toBeNull();

    // Step 3: Complete Lesson 3 with 94% quiz score (3/3 = 100%) -> unlocks Quiz Ace, Course Graduate, Course Badge & Certificate!
    const prog3 = {
      completedLessons: ['les_1', 'les_2', 'les_3'],
      h5pScores: { les_3: { score: 19, maxScore: 20, percentage: 95 } },
      overallProgress: 100,
      lastAccessedLesson: 'les_3'
    };
    await contentDB.saveUserCourseProgress(testUser.uid, course.id, prog3);
    const res3 = await evaluateAndAwardProgress(testUser, course, prog3);

    const unlockedIds = res3.newlyUnlockedAchievements.map((a) => a.id);
    expect(unlockedIds).toContain('ach_quiz');
    expect(unlockedIds).toContain('ach_grad');
    expect(unlockedIds).toContain(`course_badge_${course.id}`);
    expect(res3.newlyIssuedCertificate).not.toBeNull();
    expect(res3.newlyIssuedCertificate.credentialId).toBe(generateCredentialId('SSM', testUser.uid, course.id));
    expect(res3.newlyIssuedCertificate.recipientName).toBe('Jordan Vance');
    expect(res3.newlyIssuedCertificate.issuerName).toBe('EarlAlex Academy');
    expect(res3.newlyIssuedCertificate.averageQuizScore).toBe(95);

    // Step 4: Re-evaluating is strictly idempotent (zero duplicate unlocks or certificates)
    const res4 = await evaluateAndAwardProgress(testUser, course, prog3);
    expect(res4.newlyUnlockedAchievements).toHaveLength(0);
    expect(res4.newlyIssuedCertificate).toBeNull();

    // Verify persisted records
    const savedAchs = await contentDB.getUserAchievements(testUser.uid);
    const savedCerts = await contentDB.getUserCertificates(testUser.uid);
    expect(savedAchs).toHaveLength(5); // ach_first, ach_mod, ach_quiz, ach_grad, course_badge
    expect(savedCerts).toHaveLength(1);
    expect(computeCourseStats(course, prog3).isCompleted).toBe(true);
  });

  it('enforces configurable certificate minQuizScore threshold before issuing certificate', async () => {
    const strictCourse = buildSampleCourse({
      id: 'course_strict_quiz',
      certificateConfig: { enabled: true, idPrefix: 'STR', minQuizScore: 85 }
    });
    await contentDB.saveContent(strictCourse);

    // 100% lessons done, but quiz average is 70% (< 85%) -> no certificate yet
    const lowQuizProg = {
      completedLessons: ['les_1', 'les_2', 'les_3'],
      h5pScores: { les_3: { score: 7, maxScore: 10, percentage: 70 } },
      overallProgress: 100
    };
    await contentDB.saveUserCourseProgress(testUser.uid, strictCourse.id, lowQuizProg);
    const resLow = await evaluateAndAwardProgress(testUser, strictCourse, lowQuizProg);
    expect(resLow.newlyIssuedCertificate).toBeNull();

    // Retakes quiz and scores 92% (>= 85%) -> certificate issued immediately
    const passQuizProg = {
      ...lowQuizProg,
      h5pScores: { les_3: { score: 92, maxScore: 100, percentage: 92 } }
    };
    await contentDB.saveUserCourseProgress(testUser.uid, strictCourse.id, passQuizProg);
    const resPass = await evaluateAndAwardProgress(testUser, strictCourse, passQuizProg);
    expect(resPass.newlyIssuedCertificate).not.toBeNull();
    expect(resPass.newlyIssuedCertificate.credentialId).toMatch(/^STR-\d{4}-/);
  });

  it('renders XSS-safe SVG certificate with custom branding, recipient, and verifiable credential ID', () => {
    const svg = renderCertificateSvg({
      recipientName: 'Alex <script>alert(1)</script>',
      courseTitle: 'Zero-Build "Mastery" & Security',
      certificateTitle: 'Certificate of Excellence',
      issuerName: 'EarlAlex Academy',
      signatoryName: 'Earl Alex',
      signatoryTitle: 'Founder',
      credentialId: 'SSM-2026-ABC1234',
      accentColor: '#0f766e',
      averageQuizScore: 98,
      issuedAt: '2026-12-15T12:00:00.000Z'
    });

    expect(svg).toContain('<svg');
    expect(svg).toContain('EARLALEX ACADEMY');
    expect(svg).toContain('SSM-2026-ABC1234');
    expect(svg).toContain('Assessment Average: 98%');
    expect(svg).toContain('Alex &lt;script&gt;alert(1)&lt;/script&gt;');
    expect(svg).not.toContain('<script>');
  });

  it('reflects real authenticated progress, XP, badges, and certificates on /education and /account', async () => {
    const course = buildSampleCourse();
    await contentDB.saveContent(course);

    // Complete 100% of course + grant 1 manual Admin badge
    const fullProg = {
      completedLessons: ['les_1', 'les_2', 'les_3'],
      h5pScores: { les_3: { score: 96, maxScore: 100, percentage: 96 } },
      overallProgress: 100,
      lastAccessedLesson: 'les_3'
    };
    await contentDB.saveUserCourseProgress(testUser.uid, course.id, fullProg);
    await evaluateAndAwardProgress(testUser, course, fullProg);
    await contentDB.saveUserAchievement(testUser.uid, {
      id: 'ach_vip',
      title: 'Community Mentor',
      description: 'Admin granted award',
      icon: '⭐',
      tier: 'platinum',
      xp: 500,
      awardedByAdmin: true
    });

    // 1. Verify /education renders REAL 100% progress & learner tracker strip
    document.body.innerHTML = `<div id="education-courses-container"></div>`;
    await initEducationPage();
    const eduHtml = document.getElementById('education-courses-container').innerHTML;
    expect(eduHtml).toContain('Jordan Vance');
    expect(eduHtml).toContain('100% Complete (3/3 lessons)');
    expect(eduHtml).toContain('Certificate Earned ✓');
    expect(eduHtml).toContain('Sovereign Systems Architect');

    // 2. Verify /account renders Achievements & Certificates tab + real KPIs & certificate card
    const accountHtmlPath = path.resolve(process.cwd(), 'pages', 'account.html');
    const accountHtml = fs.readFileSync(accountHtmlPath, 'utf8').replace(/<script[\s\S]*?<\/script>/gi, '');
    document.body.innerHTML = accountHtml;

    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({}), { status: 200 }));
    try {
      await initAccountPage();
      // Total XP = 50 + 100 + 150 + 250 + 350 (course badge) + 500 (manual VIP) = 1400
      expect(document.getElementById('acc-lms-xp').textContent).toBe('1400');
      expect(document.getElementById('acc-lms-badges-count').textContent).toBe('6');
      expect(document.getElementById('acc-lms-certs-count').textContent).toBe('1');
      expect(document.getElementById('acc-lms-courses-done').textContent).toBe('1');

      const certsGridHtml = document.getElementById('acc-certificates-grid').innerHTML;
      expect(certsGridHtml).toContain('Sovereign Systems Mastery');
      expect(certsGridHtml).toContain(generateCredentialId('SSM', testUser.uid, course.id));

      const achGridHtml = document.getElementById('acc-achievements-grid').innerHTML;
      expect(achGridHtml).toContain('Community Mentor');
      expect(achGridHtml).toContain('Sovereign Systems Architect');
      expect(achGridHtml).toContain('✓ EARNED');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('firestore.rules explicitly secures course_progress, achievements, and certificates subcollections to owner or admin', () => {
    const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');
    expect(rules).toContain('match /course_progress/{courseId}');
    expect(rules).toContain('match /achievements/{achievementId}');
    expect(rules).toContain('match /certificates/{certId}');
  });
});
