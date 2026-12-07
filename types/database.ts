export type Plan = "free" | "family" | "premium" | "pilot";
export type VoiceStatus = "processing" | "ready" | "failed";
export type ClipStatus = "queued" | "processing" | "ready" | "failed";
export type ContentType = "video" | "story";
export type ContentMode = "tts" | "v2v";

export type SegmentType = "tts_normal" | "tts_expressive" | "v2v_singing";

export interface ContentSegment {
  id: string;
  start_time: number;
  end_time: number;
  type: SegmentType;
  text_script?: string;
  guide_audio_url?: string;
}

export interface User {
  id: string;
  name: string | null;
  plan: Plan;
  voice_slots_used: number;
  videos_used: number;
  stories_used: number;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface FamilyVoice {
  id: string;
  user_id: string;
  name: string;
  provider_voice_id: string | null;
  rvc_model_id: string | null;
  rvc_training_status: VoiceStatus | null;
  sample_audio_key: string | null;
  status: VoiceStatus;
  created_at: string;
  updated_at: string;
}

export interface ContentItem {
  id: string;
  title: string;
  content_type: ContentType;
  content_mode: ContentMode;
  segments?: ContentSegment[];
  series: string | null;
  episode_number: number | null;
  text_script: string | null;
  original_video_url: string;
  isolated_vocals_url: string | null;
  instrumental_url: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  age_range: string | null;
  tags: string[];
  is_premium: boolean;
  created_at: string;
}

export interface GeneratedClip {
  id: string;
  user_id: string;
  content_id: string;
  voice_id: string;
  output_audio_url: string | null;
  output_video_url: string | null;
  status: ClipStatus;
  cached: boolean;
  created_at: string;
  updated_at: string;
}
