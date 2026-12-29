/* ==========================================================================
   MEDTRACK – Spaced Repetition Engine (Flashcards SM-2 & Topic Revisions)
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const REVISION_STEPS = [1, 3, 7, 14, 30, 60, 90];

  function computeNextCardReview(card, rating) {
    const { toISODate, addDays } = MedTrack.Utils;
    const today = toISODate();
    let ease = Number(card.easeFactor || 2.5);
    let interval = Number(card.interval || 0);
    let reps = Number(card.repetitions || 0);
    let lapses = Number(card.lapses || 0);

    if (rating === 'hard') {
      ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
      reps = 0;
      lapses += 1;
      interval = 1;
    } else if (rating === 'medium') {
      ease = Math.max(1.3, Number((ease - 0.02).toFixed(2)));
      reps += 1;
      if (reps === 1) interval = 1;
      else if (reps === 2) interval = 3;
      else interval = Math.max(3, Math.round(interval * ease * 0.85));
    } else if (rating === 'easy') {
      ease = Math.min(3.2, Number((ease + 0.15).toFixed(2)));
      reps += 1;
      if (reps === 1) interval = 4;
      else if (reps === 2) interval = 7;
      else interval = Math.max(6, Math.round(interval * ease * 1.25));
    }

    return {
      easeFactor: ease,
      interval,
      repetitions: reps,
      lapses,
      lastRating: rating,
      lastReviewedAt: new Date().toISOString(),
      nextReviewDate: addDays(today, interval),
      totalReviews: Number(card.totalReviews || 0) + 1,
      correctReviews: Number(card.correctReviews || 0) + (rating === 'hard' ? 0 : 1),
    };
  }

  function previewCardIntervals(card) {
    return {
      hard: computeNextCardReview(card, 'hard').interval,
      medium: computeNextCardReview(card, 'medium').interval,
      easy: computeNextCardReview(card, 'easy').interval,
    };
  }

  function getCardMastery(card) {
    if (!card.totalReviews) return 'new';
    if (card.lastRating === 'hard' || (card.lapses >= 2 && (card.easeFactor || 2.5) < 2.0)) {
      return 'difficult';
    }
    if ((card.repetitions || 0) >= 3 && (card.interval || 0) >= 14) {
      return 'mastered';
    }
    return 'learning';
  }

  function isCardDue(card, refDate) {
    const today = refDate || MedTrack.Utils.toISODate();
    if (!card.nextReviewDate) return true;
    return card.nextReviewDate <= today;
  }

  function computeNextTopicRevision(topic, rating = 'moderate') {
    const { toISODate, addDays } = MedTrack.Utils;
    const today = toISODate();
    const count = Number(topic.revisionCount || 0) + 1;
    let stepIdx = Math.min(count - 1, REVISION_STEPS.length - 1);

    if (rating === 'struggled') {
      stepIdx = 0; // review again tomorrow
    } else if (rating === 'confident') {
      stepIdx = Math.min(stepIdx + 1, REVISION_STEPS.length - 1);
    }

    const days = REVISION_STEPS[stepIdx];
    const nextDate = addDays(today, days);
    const confidence =
      rating === 'struggled' ? Math.max(1, Math.min(2, topic.confidence || 2)) :
      rating === 'confident' ? Math.min(5, Math.max(4, (topic.confidence || 3) + 1)) :
      Math.max(3, topic.confidence || 3);

    const history = Array.isArray(topic.revisionHistory) ? topic.revisionHistory.slice() : [];
    history.unshift({
      date: today,
      rating,
      nextScheduled: nextDate,
      intervalDays: days,
    });

    return {
      revisionCount: count,
      lastRevisedDate: today,
      nextRevisionDate: nextDate,
      confidence,
      revisionHistory: history.slice(0, 30),
    };
  }

  function evaluateTopicRevisionStatus(topic, metrics) {
    const { toISODate, daysBetween } = MedTrack.Utils;
    const today = toISODate();
    const reasons = [];
    let urgency = 0;

    const quizStats = metrics.topicQuizStats[topic.id];
    const cardStats = metrics.topicCardStats[topic.id];

    if (topic.nextRevisionDate) {
      const diff = daysBetween(today, topic.nextRevisionDate);
      if (diff < 0) {
        urgency += 45 + Math.min(25, Math.abs(diff) * 4);
        reasons.push(`Overdue by ${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'}`);
      } else if (diff === 0) {
        urgency += 35;
        reasons.push('Scheduled for revision today');
      } else if (diff <= 3) {
        urgency += 15;
        reasons.push(`Due in ${diff} day${diff === 1 ? '' : 's'}`);
      }
    }

    if (quizStats && quizStats.attempts >= 1 && quizStats.accuracy < 75) {
      urgency += quizStats.accuracy < 55 ? 40 : 25;
      reasons.push(`Quiz accuracy ${quizStats.accuracy}%`);
    }

    if ((topic.confidence || 3) <= 2) {
      urgency += 28;
      reasons.push(`Low confidence (${topic.confidence}/5)`);
    }

    if (cardStats && cardStats.difficult > 0) {
      urgency += Math.min(24, cardStats.difficult * 8);
      reasons.push(`${cardStats.difficult} difficult flashcard${cardStats.difficult > 1 ? 's' : ''}`);
    }

    if (topic.status === 'completed' && !topic.revisionCount && !topic.nextRevisionDate) {
      urgency += 20;
      reasons.push('Completed but never revised');
    }

    const isWeak =
      (quizStats && quizStats.accuracy < 70) ||
      (topic.confidence || 3) <= 2 ||
      (cardStats && cardStats.difficult >= 2);

    const needsRevision =
      urgency >= 25 ||
      (topic.nextRevisionDate && topic.nextRevisionDate <= today);

    return {
      urgency,
      isWeak,
      needsRevision,
      reasons,
      quizAccuracy: quizStats ? quizStats.accuracy : null,
      difficultCards: cardStats ? cardStats.difficult : 0,
    };
  }

  MedTrack.SRS = {
    REVISION_STEPS,
    computeNextCardReview,
    previewCardIntervals,
    getCardMastery,
    isCardDue,
    computeNextTopicRevision,
    evaluateTopicRevisionStatus,
  };
})(window);
