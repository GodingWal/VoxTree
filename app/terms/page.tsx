import Link from "next/link";
import { TwilightShell } from "@/components/twilight-layout";
import { Section } from "@/components/twilight-ui";
import { ShieldCheck, UserCheck, CreditCard } from "lucide-react";

/**
 * Terms of Service — /terms
 *
 * TODO (legal): LEGAL REVIEW PENDING. This draft encodes the product
 * decisions locked Oct 29 – Nov 12, 2026 (pilot price $29.99/month;
 * adult-only, self-consenting clones; SeedVC voice conversion;
 * stylized Pixar-like visuals + real cloned voice; primary domain
 * vox-tree.com). It has NOT been reviewed by qualified counsel and
 * must be reviewed — including COPPA / biometric-privacy (e.g. BIPA)
 * applicability — before the pilot takes its first paid customer.
 * Do not treat this file as legal advice.
 */

export const metadata = {
  title: "Terms of Service | VoxTree",
  description:
    "The terms for the VoxTree founding-family pilot: $29.99/month, adult-only consenting clones, and your deletion and cancellation rights.",
};

const cardStyle: React.CSSProperties = {
  background: "var(--ink-2)",
  border: "1px solid var(--ink-3)",
  borderRadius: 20,
  padding: 32,
  color: "var(--paper-dim)",
  fontSize: 15,
  lineHeight: 1.7,
};

export default function TermsPage() {
  return (
    <TwilightShell>
      <div style={{ maxWidth: 960, margin: "64px auto 96px", padding: "0 24px" }}>
        {/* Page Header */}
        <div style={{ marginBottom: 56 }} className="fadeUp">
          <div
            className="mono"
            style={{
              fontSize: 11,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--lamp)",
              marginBottom: 12,
            }}
          >
            Terms of Service
          </div>
          <h1
            className="serif"
            style={{
              fontSize: "clamp(36px, 6vw, 64px)",
              margin: "0 0 16px 0",
              color: "var(--paper)",
              letterSpacing: "-0.02em",
            }}
          >
            Pilot <span className="serif-italic">Terms</span>
          </h1>
          <p style={{ color: "var(--paper-dim)", fontSize: 16, maxWidth: 640, lineHeight: 1.6 }}>
            These terms cover the VoxTree founding-family pilot. By creating an account or
            joining the pilot, you agree to them. Our{" "}
            <Link href="/privacy" style={{ color: "var(--lamp)", textDecoration: "none", fontWeight: 600 }}>
              Privacy Policy
            </Link>{" "}
            explains how we handle your family&apos;s data.
          </p>
          <p style={{ color: "var(--paper-mute)", fontSize: 13, marginTop: 12 }}>
            Last updated: November 12, 2026 · vox-tree.com
          </p>
        </div>

        {/* Pillars Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 20,
            marginBottom: 64,
          }}
          className="fadeUp"
        >
          <PillarCard
            icon={<UserCheck size={28} />}
            title="Adults Clone Themselves"
            desc="The person featured is always a self-consenting adult, 18 or older. Children are never cloned."
          />
          <PillarCard
            icon={<CreditCard size={28} />}
            title="$29.99/Month Pilot"
            desc="One monthly pilot price. Cancel anytime — no pilot-year lock-in and no surprise charges."
          />
          <PillarCard
            icon={<ShieldCheck size={28} />}
            title="You Can Delete Everything"
            desc="Revoke consent or delete your account and your voice and likeness data is deleted, not just hidden."
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 56 }} className="fadeUp">
          <Section eyebrow="THE PILOT" title={<>What the <span className="serif-italic">Pilot</span> Is</>}>
            <div style={cardStyle}>
              <ul style={{ paddingLeft: 20, display: "flex", flexDirection: "column", gap: 12, margin: 0 }}>
                <li>
                  VoxTree is in a limited founding-family pilot. Features, lesson content,
                  and availability may change as we learn from pilot families, and pilot
                  spots are limited.
                </li>
                <li>
                  VoxTree turns a consenting adult&apos;s own voice and likeness into a
                  stylized, Pixar-like animated character — clearly animated, not a
                  photorealistic video — speaking with that adult&apos;s real cloned
                  voice. Videos are made from VoxTree&apos;s own authored lessons and
                  stories for children ages 2–8 to watch.
                </li>
                <li>
                  The voice is produced by voice conversion (SeedVC): a source reading is
                  converted using the adult&apos;s own short reference recording. The
                  result is a generated performance in the adult&apos;s voice — it is not
                  a live recording of the adult, and videos are labeled as made with AI
                  and a family member&apos;s permission.
                </li>
                <li>
                  Joining the waitlist is free and is not a purchase. We confirm pilot
                  details by email before any charge.
                </li>
              </ul>
            </div>
          </Section>

          <Section eyebrow="PRICE & BILLING" title={<>$29.99 a Month, <span className="serif-italic">Cancel Anytime</span></>}>
            <div style={cardStyle}>
              <ul style={{ paddingLeft: 20, display: "flex", flexDirection: "column", gap: 12, margin: 0 }}>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Pilot price:</strong> $29.99
                  per month (USD), billed monthly through Stripe while your pilot
                  subscription is active. There is no pilot-year prepayment.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Cancellation:</strong> you may
                  cancel anytime from your account settings or the billing portal.
                  Cancellation stops future renewals; your pilot access continues until
                  the end of the billing period already paid for.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Refunds:</strong> payments are
                  non-refundable except where required by law. If we discontinue the
                  pilot entirely, we will stop billing and notify affected families by
                  email.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Price changes:</strong> if
                  post-pilot pricing is introduced, we will share it before it applies to
                  you. No one is moved to a different price without notice and a chance
                  to cancel first.
                </li>
              </ul>
            </div>
          </Section>

          <Section eyebrow="WHO CAN BE CLONED" title={<>Adults Only, <span className="serif-italic">Only Themselves</span></>}>
            <div style={cardStyle}>
              <ul style={{ paddingLeft: 20, display: "flex", flexDirection: "column", gap: 12, margin: 0 }}>
                <li>
                  <strong style={{ color: "var(--paper)" }}>18+ and self-consenting:</strong>{" "}
                  the person depicted in a VoxTree clone is always an adult (18 or older)
                  who creates the clone of themselves and gives their own explicit
                  consent. You must be 18 or older to hold an account or make a purchase.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>No one can clone someone else:</strong>{" "}
                  a parent cannot clone a grandparent, a grandparent cannot clone a
                  parent, and you may not clone any other person — including public
                  figures — with or without their knowledge.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Children are never cloned:</strong>{" "}
                  we do not create a face or voice clone of a child, for any reason. A
                  child&apos;s name may appear only as a spoken personalization in a
                  lesson (for example, a greeting using the child&apos;s first name read
                  in the adult&apos;s cloned voice). Children only watch.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Your voice is yours:</strong>{" "}
                  we use your voice and likeness only to make your family&apos;s VoxTree
                  videos. We do not sell voice or likeness data, rent it to advertisers,
                  or use your family&apos;s recordings to train models for other
                  companies.
                </li>
              </ul>
            </div>
          </Section>

          <Section eyebrow="CONSENT & DELETION" title={<>Revoke or Delete, <span className="serif-italic">Any Time</span></>}>
            <div style={cardStyle}>
              <ul style={{ paddingLeft: 20, display: "flex", flexDirection: "column", gap: 12, margin: 0 }}>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Revoke consent:</strong> the
                  featured adult can pause or revoke consent at any time from their
                  account or by contacting us. Revoking consent triggers deletion of
                  that adult&apos;s voice and likeness (biometric) data, and we confirm
                  when deletion is complete.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>Delete your account:</strong>{" "}
                  account settings provide data export, consent revocation, and permanent
                  account deletion. Deleting your account deletes your voice clones,
                  visual profiles, and generated content associated with the account,
                  except where we must retain limited records to comply with law.
                  Deletion is designed to be safe to retry — repeating a deletion
                  request will not error or resurrect data.
                </li>
                <li>
                  <strong style={{ color: "var(--paper)" }}>After deletion:</strong>{" "}
                  deleted voice and likeness data cannot be recovered, and previously
                  generated videos using that clone are removed with the account.
                </li>
              </ul>
            </div>
          </Section>

          <Section eyebrow="ACCEPTABLE USE" title={<>Using VoxTree <span className="serif-italic">Fairly</span></>}>
            <div style={cardStyle}>
              <ul style={{ paddingLeft: 20, display: "flex", flexDirection: "column", gap: 12, margin: 0 }}>
                <li>Only record and submit your own voice and likeness, or content you have the right to use.</li>
                <li>Do not use a clone to impersonate anyone, deceive a child or anyone else into believing generated content is a live recording, or create content that is unlawful, harassing, or harmful.</li>
                <li>Do not attempt to bypass plan limits, cost caps, consent checks, or security controls. Accounts that do may be suspended.</li>
                <li>Parents and guardians are responsible for what children in their family watch on VoxTree.</li>
              </ul>
            </div>
          </Section>

          <Section eyebrow="NO GUARANTEES" title={<>What We <span className="serif-italic">Don&apos;t Promise</span></>}>
            <div style={cardStyle}>
              <p style={{ marginTop: 0 }}>
                The pilot is provided &ldquo;as is.&rdquo; We work hard to make the
                character and voice warm and recognizable, but we do not guarantee that a
                generated voice or character will sound or look a particular way, that
                any lesson will produce a learning outcome, or that the service will be
                uninterrupted or error-free. VoxTree is a supplement to — never a
                replacement for — real time with family. To the extent permitted by law,
                our liability for the pilot is limited to the amounts you paid us in the
                three months before a claim.
              </p>
              <p style={{ marginBottom: 0 }}>
                We may update these terms as the pilot evolves; material changes will be
                announced by email or in the product before they take effect, and
                continuing to use the pilot after that means you accept the updated
                terms. Questions about these terms:{" "}
                <strong style={{ color: "var(--paper)" }}>hello@vox-tree.com</strong>.
              </p>
            </div>
          </Section>
        </div>
      </div>
    </TwilightShell>
  );
}

function PillarCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div
      style={{
        background: "var(--ink-2)",
        border: "1px solid var(--ink-3)",
        borderRadius: 18,
        padding: 24,
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div style={{ color: "var(--lamp)", display: "flex", alignItems: "center" }}>{icon}</div>
      <h3 className="serif" style={{ fontSize: 18, color: "var(--paper)", margin: 0 }}>
        {title}
      </h3>
      <p style={{ fontSize: 13, color: "var(--paper-dim)", margin: 0, lineHeight: 1.5 }}>{desc}</p>
    </div>
  );
}
