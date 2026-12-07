import type { Plan } from "@/types/database";

import { selfUser } from "./authz";
import { db } from "./db";
import { users } from "./db/schema";

export const TRIAL_CLIPS_LIMIT = 3;
export const TRIAL_CLIP_MAX_DURATION_SEC = 30;
export const TRIAL_LIMITS = {
  trialClips: TRIAL_CLIPS_LIMIT,
  maxDurationSec: TRIAL_CLIP_MAX_DURATION_SEC,
  watermark: true,
} as const;

export function isTrialClipAllowed(clipsUsed: number): boolean {
  return clipsUsed < TRIAL_CLIPS_LIMIT;
}

export function trialClipsRemaining(clipsUsed: number): number {
  return Math.max(0, TRIAL_CLIPS_LIMIT - clipsUsed);
}

// null means unlimited
export const PLAN_LIMITS = {
  free: {
    voice_slots: 1,
    videos: 2,
    stories: 4,
    trialClips: TRIAL_CLIPS_LIMIT,
    content_access: "basic" as const,
  },
  family: {
    voice_slots: 2,
    videos: null,
    stories: null,
    content_access: "all" as const,
  },
  // Pilot ($29.99/month, decided Oct 29, 2026): founding families get
  // Family-level entitlements — 2 voice slots and the full library —
  // for the pilot period. Every plan switch must have a pilot entry;
  // a missing one crashes checkLimit for pilot users (the reason pilot
  // checkout was held until this landed together with it).
  pilot: {
    voice_slots: 2,
    videos: null,
    stories: null,
    content_access: "all" as const,
  },
  premium: {
    voice_slots: null,
    videos: null,
    stories: null,
    content_access: "all" as const,
  },
} as const;

export const PLAN_LABELS: Record<Plan, string> = {
  free: "Free",
  family: "Family",
  premium: "Premium",
  pilot: "Pilot",
};

export function planLabel(plan: Plan | null | undefined): string {
  return PLAN_LABELS[(plan ?? "free") as Plan];
}

export type { Plan };
export type Action =
  | "add_voice"
  | "add_video"
  | "add_story"
  | "premium_content";

interface LimitCheckResult {
  allowed: boolean;
  reason?: string;
  upgradePrompt?: string;
}

/**
 * Check whether a user is allowed to perform a given action
 * based on their current plan and usage.
 */
export async function checkLimit(
  userId: string,
  action: Action
): Promise<LimitCheckResult> {
  let user: {
    plan: string;
    voiceSlotsUsed: number;
    videosUsed: number;
    storiesUsed: number;
  } | null = null;
  try {
    const [row] = await db
      .select({
        plan: users.plan,
        voiceSlotsUsed: users.voiceSlotsUsed,
        videosUsed: users.videosUsed,
        storiesUsed: users.storiesUsed,
      })
      .from(users)
      .where(selfUser(userId))
      .limit(1);
    user = row ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    return { allowed: false, reason: "User not found" };
  }

  const plan = user.plan as Plan;
  const limits = PLAN_LIMITS[plan];

  switch (action) {
    case "add_voice": {
      if (limits.voice_slots !== null && user.voiceSlotsUsed >= limits.voice_slots) {
        return {
          allowed: false,
          reason: `You've used all ${limits.voice_slots} voice profile${limits.voice_slots === 1 ? "" : "s"} on your ${planLabel(plan)} plan.`,
          upgradePrompt:
            plan === "free"
              ? "Upgrade to Family for 2 voice profiles, or Premium for unlimited."
              : plan === "family" || plan === "pilot"
                ? "Upgrade to Premium for unlimited voice profiles."
                : undefined,
        };
      }
      return { allowed: true };
    }

    case "add_video": {
      if (limits.videos !== null && user.videosUsed >= limits.videos) {
        return {
          allowed: false,
          reason: `You've reached the ${limits.videos}-video limit on the Free plan.`,
          upgradePrompt:
            "Upgrade to Family or Premium for unlimited videos.",
        };
      }
      return { allowed: true };
    }

    case "add_story": {
      if (limits.stories !== null && user.storiesUsed >= limits.stories) {
        return {
          allowed: false,
          reason: `You've reached the ${limits.stories}-story limit on the Free plan.`,
          upgradePrompt:
            "Upgrade to Family or Premium for unlimited stories.",
        };
      }
      return { allowed: true };
    }

    case "premium_content": {
      if (limits.content_access !== "all") {
        return {
          allowed: false,
          reason: "Premium content is available on Family and Premium plans.",
          upgradePrompt:
            "Upgrade to Family or Premium to access the full content library.",
        };
      }
      return { allowed: true };
    }

    default:
      return { allowed: false, reason: "Unknown action" };
  }
}
