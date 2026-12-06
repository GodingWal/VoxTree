import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  familyChildren,
  familyInvitations,
  familyVoices,
  invites,
  users,
} from "@/lib/db/schema";
import { toSnakeRows } from "@/lib/db/to-snake";
import { getCurrentUserId } from "@/lib/auth/session";
import Link from "next/link";
import { Section, CloneFullCard } from "@/components/twilight-ui";
import { VoxMark } from "@/components/voxtree-logo";
import { BookOpen, Clock, Users, Mail, Clock4 } from "lucide-react";
import { InviteMemberButton } from "./invite-button";
import { InviteGrandmaButton } from "./invite-grandma-button";
import { isSimulationEnabled } from "@/lib/features";

export default async function FamilyPage() {
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/login");
  }

  // 1. Fetch user profile to check subscription plan and bedtime settings
  // (RLS: users row is self-only, id = uid)
  const [profileRow] = await db
    .select({
      plan: users.plan,
      name: users.name,
      bedtimeTime: users.bedtimeTime,
      bedtimeAutodim: users.bedtimeAutodim,
      defaultBackgroundAudio: users.defaultBackgroundAudio,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const profile = profileRow
    ? {
        plan: profileRow.plan,
        bedtime_time: profileRow.bedtimeTime,
        bedtime_autodim: profileRow.bedtimeAutodim,
        default_background_audio: profileRow.defaultBackgroundAudio,
      }
    : null;

  const userPlan = profile?.plan || "free";
  const isPremium = userPlan === "premium";

  // Plan visual description
  let planTitle = "Free Plan · $0/mo";
  let planSubtitle = "Basic limits apply";
  if (userPlan === "premium") {
    planTitle = "Premium Plan · $22.99/mo";
    planSubtitle = "Renews next billing cycle";
  } else if (userPlan === "pilot") {
    planTitle = "Pilot Plan · $29.99/mo";
    planSubtitle = "Founding-family pilot — renews next billing cycle";
  } else if (userPlan === "family") {
    planTitle = "Family Plan · $12.99/mo";
    planSubtitle = "Renews next billing cycle";
  }

  // Fetch children list from database
  let childrenList: any[] = [];
  try {
    const data = await db
      .select()
      .from(familyChildren)
      .where(eq(familyChildren.userId, userId))
      .orderBy(asc(familyChildren.name));
    childrenList = toSnakeRows(data);
  } catch (e) {
    if (!isSimulationEnabled()) throw e;
    console.warn("Could not query family_children table in development simulation.", e);
  }

  // Fallback to default mock readers if none exist
  if (childrenList.length === 0 && isSimulationEnabled()) {
    childrenList = [
      { id: "mock-1", name: "Yusuf", age: 5 },
      { id: "mock-2", name: "Aisha", age: 7 }
    ];
  }

  const childrenCountLabel = `${childrenList.length} little reader${childrenList.length === 1 ? "" : "s"}`;
  const childrenNamesLabel = childrenList.map(c => `${c.name} (${c.age})`).join(" • ");

  // Fetch bedtime settings from user profile
  const bedtimeTime = profile?.bedtime_time || "21:00";
  const bedtimeAutodim = profile?.bedtime_autodim !== false;
  const defaultBackgroundAudio = profile?.default_background_audio || "soft_rain";

  // Format bedtime display (e.g. 21:00 -> 9:00 pm)
  const formatTime = (t: string) => {
    try {
      const [h, m] = t.split(":");
      const hours = parseInt(h);
      const ampm = hours >= 12 ? "pm" : "am";
      const displayHours = hours % 12 || 12;
      return `${displayHours}:${m} ${ampm}`;
    } catch {
      return "9:00 pm";
    }
  };

  const bedtimeLabel = formatTime(bedtimeTime) + " weekdays";
  const autodimLabel = bedtimeAutodim ? `Auto-dim app at ${formatTime(bedtimeTime)}` : "Auto-dim disabled";

  const backgroundAudioLabels: Record<string, string> = {
    none: "No sound by default",
    white_noise: "White noise by default",
    soft_rain: "Soft rain by default",
    ocean_waves: "Ocean waves by default",
    forest_night: "Forest night by default"
  };
  const backgroundAudioLabel = backgroundAudioLabels[defaultBackgroundAudio] || "Soft rain by default";

  // 2. Fetch voices (RLS owner policy: user_id = uid)
  const voices = await db
    .select()
    .from(familyVoices)
    .where(eq(familyVoices.userId, userId))
    .orderBy(desc(familyVoices.createdAt));

  // 3. Fetch family invitations (RLS owner policy: user_id = uid)
  let invitations: any[] = [];
  try {
    const data = await db
      .select()
      .from(familyInvitations)
      .where(eq(familyInvitations.userId, userId))
      .orderBy(desc(familyInvitations.createdAt));
    invitations = toSnakeRows(data);
  } catch (e) {
    console.warn("Could not query family_invitations table.", e);
  }

  // 3b. Fetch grandparent invites (viral loop)
  // (RLS owner policy: inviter_id = uid)
  let grandparentInvites: any[] = [];
  try {
    const data = await db
      .select()
      .from(invites)
      .where(eq(invites.inviterId, userId))
      .orderBy(desc(invites.createdAt))
      .limit(10);
    grandparentInvites = toSnakeRows(data);
  } catch (e) {
    console.warn("Could not query invites table.", e);
  }

  // Map voices to Twilight format
  const clones = voices.map((v, i) => {
    const colors = ["#E8856C", "#F4B860", "#7FC4A4", "#C58FB8"];
    return {
      id: v.id,
      name: v.name,
      relation: "Relative", // Mock or retrieve from DB
      recorded: v.createdAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      status: v.status || "processing",
      lastUsed: "—",
      stories: 0,
      color: colors[i % colors.length],
      avatar_url: v.avatarUrl,
      // model_3d_url never existed as a column; it was always null.
      model_3d_url: null as string | null,
    };
  });

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "48px 32px 24px" }}>
      <div className="fadeUp" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40, gap: 24 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--lamp)", marginBottom: 12 }}>
            Your Family
          </div>
          <h1 className="serif" style={{ fontSize: "clamp(40px, 5vw, 64px)", margin: 0, letterSpacing: "-0.02em", color: "var(--paper)" }}>
            The Family Tree
          </h1>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <InviteGrandmaButton />
          <InviteMemberButton isPremium={isPremium} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 24, marginBottom: 48 }}>
        <div style={{ background: "var(--ink-1)", border: "1px solid var(--ink-3)", borderRadius: 20, padding: 24 }}>
          <Users style={{ color: "var(--rose)", marginBottom: 16 }} />
          <h3 style={{ fontSize: 24, fontWeight: "bold", color: "var(--paper)", margin: 0 }}>{clones.length}</h3>
          <p style={{ fontSize: 14, color: "var(--paper-dim)", margin: 0, marginTop: 4 }}>Family Members</p>
        </div>
        <div style={{ background: "var(--ink-1)", border: "1px solid var(--ink-3)", borderRadius: 20, padding: 24 }}>
          <BookOpen style={{ color: "var(--lamp)", marginBottom: 16 }} />
          <h3 style={{ fontSize: 24, fontWeight: "bold", color: "var(--paper)", margin: 0 }}>0</h3>
          <p style={{ fontSize: 14, color: "var(--paper-dim)", margin: 0, marginTop: 4 }}>Stories Shared</p>
        </div>
        <div style={{ background: "var(--ink-1)", border: "1px solid var(--ink-3)", borderRadius: 20, padding: 24 }}>
          <Clock style={{ color: "var(--moss)", marginBottom: 16 }} />
          <h3 style={{ fontSize: 24, fontWeight: "bold", color: "var(--paper)", margin: 0 }}>0 min</h3>
          <p style={{ fontSize: 14, color: "var(--paper-dim)", margin: 0, marginTop: 4 }}>Time Listened Together</p>
        </div>
      </div>

      {/* Family-tree diagram */}
      <div style={{
        position: "relative",
        background: "var(--ink-1)", border: "1px solid var(--ink-3)",
        borderRadius: 28, padding: "48px 48px 56px",
        overflow: "hidden",
        marginBottom: 40,
      }}>
        {/* connecting lines svg */}
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <path d="M50 22 L50 50 L15 50 L15 75 M50 50 L38 50 L38 75 M50 50 L62 50 L62 75 M50 50 L85 50 L85 75"
                stroke="rgba(244,236,219,0.12)" strokeWidth="0.2" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* root */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 64 }}>
          <div style={{
            padding: "14px 24px",
            background: "var(--ink-2)",
            border: "1px solid rgba(244,184,96,0.35)",
            borderRadius: 99,
            display: "flex", alignItems: "center", gap: 12,
          }}>
            <VoxMark size={28} color="var(--lamp)" />
            <div>
              <div className="serif" style={{ fontSize: 22, lineHeight: 1, color: "var(--paper)" }}>The Family</div>
              <div className="mono" style={{ fontSize: 10, color: "var(--paper-mute)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 4 }}>
                {clones.length} members
              </div>
            </div>
          </div>
        </div>

        {clones.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 20 }}>
            {clones.map(v => <CloneFullCard key={v.id} clone={v} />)}
          </div>
        ) : (
          <div style={{ textAlign: "center", color: "var(--paper-dim)", marginTop: 40 }}>
            No family members added yet. <Link href="/onboarding" style={{ color: "var(--lamp)" }}>Add your first family member →</Link>
          </div>
        )}
      </div>

      {/* Sent Invitations */}
      {invitations.length > 0 && (
        <div style={{
          background: "var(--ink-1)",
          border: "1px solid var(--ink-3)",
          borderRadius: 28,
          padding: "32px 40px",
          marginBottom: 40,
        }}
        className="fadeUp"
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
            <Mail style={{ color: "var(--lamp)" }} size={20} />
            <h2 className="serif" style={{ fontSize: 24, color: "var(--paper)", margin: 0 }}>Pending Invitations</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {invitations.map((inv) => (
              <div
                key={inv.id}
                style={{
                  background: "var(--ink-2)",
                  border: "1px solid var(--ink-3)",
                  borderRadius: 16,
                  padding: "16px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ overflow: "hidden" }}>
                  <div style={{ color: "var(--paper)", fontSize: 14, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {inv.email}
                  </div>
                  <div className="mono" style={{ fontSize: 10, color: "var(--paper-mute)", textTransform: "uppercase", letterSpacing: "0.05em", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                    <Clock4 size={10} />
                    Sent {new Date(inv.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </div>
                </div>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: 99,
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    background: "rgba(244, 184, 96, 0.12)",
                    color: "var(--lamp-soft)",
                    border: "1px solid rgba(244, 184, 96, 0.2)",
                  }}
                >
                  {inv.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* Grandparent invites (viral loop) */}
      {grandparentInvites.length > 0 && (
        <div
          style={{
            background: "var(--ink-1)",
            border: "1px solid var(--ink-3)",
            borderRadius: 28,
            padding: "32px 40px",
            marginBottom: 40,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <Mail style={{ color: "var(--lamp)" }} size={20} />
            <h2 className="serif" style={{ fontSize: 24, color: "var(--paper)", margin: 0 }}>
              Grandparent Invites
            </h2>
            <span
              style={{
                marginLeft: 8,
                fontSize: 11,
                padding: "3px 8px",
                borderRadius: 99,
                background: "rgba(127,196,164,0.15)",
                color: "var(--moss)",
                fontWeight: 700,
              }}
            >
              VIRAL LOOP
            </span>
          </div>
          <p style={{ color: "var(--paper-dim)", fontSize: 13, marginBottom: 16 }}>
            Share links for grandparents to record — they will generate a 30-sec sample story automatically.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {grandparentInvites.map((inv: any) => (
              <div
                key={inv.id}
                style={{
                  background: "var(--ink-2)",
                  border: "1px solid var(--ink-3)",
                  borderRadius: 16,
                  padding: "16px 20px",
                }}
              >
                <div style={{ color: "var(--paper)", fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {inv.email || inv.phone || inv.token.slice(0, 8) + "…"} · {inv.role}
                </div>
                <div className="mono" style={{ fontSize: 10, color: "var(--paper-mute)", marginTop: 6, display: "flex", gap: 6, alignItems: "center" }}>
                  <Clock4 size={10} /> {inv.status} · expires {new Date(inv.expires_at).toLocaleDateString()}
                </div>
                {inv.status === "pending" && (
                  <a href={"/invite/" + inv.token} style={{ display: "inline-block", marginTop: 8, fontSize: 12, color: "var(--lamp)", fontWeight: 600 }}>
                    Open invite link →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Family Settings Section */}
      <div className="fadeUp" style={{ marginTop: 80, marginBottom: 32 }}>
        <h2 className="serif" style={{ fontSize: "clamp(32px, 4vw, 48px)", margin: 0, letterSpacing: "-0.02em", color: "var(--paper)" }}>
          Family <span className="serif-italic" style={{ color: "var(--lamp)" }}>settings</span>
        </h2>
        <p style={{ color: "var(--paper-dim)", fontSize: 16, marginTop: 12 }}>
          Children, consent, and the small things that make bedtime quieter.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20, marginBottom: 80 }}>
        <SettingsCard eyebrow="CHILDREN" title={childrenCountLabel} subtitle={childrenNamesLabel} href="/dashboard/family/children" />
        <SettingsCard eyebrow="CONSENT" title="All voices verified" subtitle="Re-confirmed Mar 30" href="/consent" />
        <SettingsCard eyebrow="PLAN" title={planTitle} subtitle={planSubtitle} href="/pricing" />
        <SettingsCard eyebrow="BEDTIME" title={bedtimeLabel} subtitle={autodimLabel} href="/dashboard/family/bedtime" />
        <SettingsCard eyebrow="BACKGROUND" title={backgroundAudioLabel} subtitle="Ambient sound during readings" href="/dashboard/family/bedtime" />
        <SettingsCard eyebrow="PRIVACY" title="Voices stay yours" subtitle="Review parental disclaimers" href="/privacy" />
      </div>

      <Section eyebrow="Recent Activity" title={<>Shared <span className="serif-italic">Moments</span></>}>
        <div style={{
          background: "var(--ink-1)", border: "1px solid var(--ink-3)",
          borderRadius: 20, overflow: "hidden",
        }}>
          <div style={{ padding: "32px", textAlign: "center", color: "var(--paper-mute)" }}>
            No activity yet. Listen to a story to create a moment.
          </div>
        </div>
      </Section>
    </div>
  );
}

function SettingsCard({ eyebrow, title, subtitle, href }: { eyebrow: string, title: string, subtitle: string, href?: string }) {
  const cardContent = (
    <div style={{
      background: "var(--ink-2)",
      border: "1px solid var(--ink-3)",
      borderRadius: 16,
      padding: "24px 32px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      transition: "background 0.2s ease, border-color 0.2s ease",
      cursor: "pointer",
      height: "100%",
    }}
    className="hover:bg-ink-3/50 hover:border-lamp/30 group"
    >
      <div className="mono" style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--paper-mute)", marginBottom: 12 }}>
        {eyebrow}
      </div>
      <div className="serif" style={{ fontSize: 24, color: "var(--paper)", letterSpacing: "-0.01em", marginBottom: 6 }}>
        {title}
      </div>
      <div style={{ fontSize: 14, color: "var(--paper-dim)" }}>
        {subtitle}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} style={{ textDecoration: "none" }}>
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
