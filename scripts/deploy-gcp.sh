#!/usr/bin/env bash
# VoxTree — Google Cloud Run deploy (pilot)
#
# LOCAL PREP ONLY (Nov 12, 2026): this script has NOT been run against a
# real project. It is the deploy-day tool for when Goding gives the
# gates in ~/workspace/goals/voxtree-business-fund/files/
# voxtree-gcp-hosting-plan-2026-11-12.md ("Goding's gates").
#
# What it does:
#   1. Builds the app image with Cloud Build (cloudbuild.yaml — build +
#      push to Artifact Registry only) using the NEXT_PUBLIC_* build
#      args, because those are inlined into the client bundle.
#   2. Deploys the image to Cloud Run with runtime env + Secret Manager
#      secrets and the Cloud SQL instance attached.
#
# What it does NOT do: create the project, the Cloud SQL instance, the
# secrets, the bucket, or the service account — those are one-time
# setup steps in the hosting plan, done by hand first.
#
# Port note: Cloud Run injects PORT (default 8080) and routes traffic
# there. `next start` honours the PORT env var (verified locally:
# PORT=18099 -> "Local: http://localhost:18099"; also Next CLI docs:
# --port "Default: 3000, env: PORT"). So this script deliberately does
# NOT pass --port and the Dockerfile needs no PORT change; its
# EXPOSE 3000 is documentation-only and ignored by Cloud Run.
#
# Required environment:
#   PROJECT_ID                  GCP project id (with the $300 credit
#                               billing account attached)
#   SQL_INSTANCE                Cloud SQL instance name (same region)
#   STRIPE_PUBLISHABLE_KEY      pk_test_... for the pilot (build arg)
#   STRIPE_FAMILY_MONTHLY_PRICE_ID / STRIPE_FAMILY_ANNUAL_PRICE_ID
#   STRIPE_PREMIUM_MONTHLY_PRICE_ID / STRIPE_PREMIUM_ANNUAL_PRICE_ID
#   STRIPE_PILOT_PRICE_ID       from scripts/stripe-bootstrap-pilot.mjs
#                               (test-mode bootstrap — still pending)
#
# Optional environment (defaults shown):
#   REGION=us-central1  SERVICE=voxtree  AR_REPO=voxtree
#   APP_URL=https://vox-tree.com
#   GCS_BUCKET_NAME=voxtree-media
#   GOOGLE_CLOUD_CLIENT_EMAIL=   service-account email the app uses for
#                                GCS signed URLs (lib/gcp.ts)
#   AUTH_GOOGLE_ID=              Google OAuth client id (optional)
#   RUN_SERVICE_ACCOUNT=         full email of the Cloud Run runtime SA;
#                                when set it is passed via
#                                --service-account
#   IMAGE_TAG=$(git short sha or timestamp)
#   DRY_RUN=1                    print the commands, run nothing
set -euo pipefail

PROJECT_ID="${PROJECT_ID:?Set PROJECT_ID (GCP project with the credit billing account)}"
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-voxtree}"
AR_REPO="${AR_REPO:-voxtree}"
APP_URL="${APP_URL:-https://vox-tree.com}"
GCS_BUCKET_NAME="${GCS_BUCKET_NAME:-voxtree-media}"
SQL_INSTANCE="${SQL_INSTANCE:?Set SQL_INSTANCE (Cloud SQL instance name in $REGION)}"
STRIPE_PUBLISHABLE_KEY="${STRIPE_PUBLISHABLE_KEY:?Set STRIPE_PUBLISHABLE_KEY (pk_test_... for the pilot)}"
for v in STRIPE_FAMILY_MONTHLY_PRICE_ID STRIPE_FAMILY_ANNUAL_PRICE_ID \
         STRIPE_PREMIUM_MONTHLY_PRICE_ID STRIPE_PREMIUM_ANNUAL_PRICE_ID \
         STRIPE_PILOT_PRICE_ID; do
  : "${!v:?Set $v (Stripe price id; pilot id comes from the test-mode bootstrap)}"
done
IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)}"
IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}/${SERVICE}:${IMAGE_TAG}"

run() {
  if [[ "${DRY_RUN:-0}" == "1" ]]; then
    printf '[dry-run] %s\n' "$*"
  else
    "$@"
  fi
}

# Secret Manager -> Cloud Run env mapping. Secret names are the
# kebab-case names from the hosting plan's env table; every secret is
# pinned to :latest. GOOGLE_CLOUD_PRIVATE_KEY is the service-account
# key for lib/gcp.ts signed URLs (see the plan for the ADC alternative
# and why the key path is kept for the pilot).
SECRETS="DATABASE_URL=database-url:latest"
SECRETS+=",AUTH_SECRET=auth-secret:latest"
SECRETS+=",AUTH_GOOGLE_SECRET=auth-google-secret:latest"
SECRETS+=",STRIPE_SECRET_KEY=stripe-secret-key:latest"
SECRETS+=",STRIPE_WEBHOOK_SECRET=stripe-webhook-secret:latest"
SECRETS+=",RESEND_API_KEY=resend-api-key:latest"
SECRETS+=",REPLICATE_API_TOKEN=replicate-api-token:latest"
SECRETS+=",REPLICATE_WEBHOOK_SECRET=replicate-webhook-secret:latest"
SECRETS+=",GOOGLE_CLOUD_PRIVATE_KEY=google-cloud-private-key:latest"
# Optional when present in Secret Manager — append before deploying:
#   CONSENT_HASH_SALT=consent-hash-salt:latest
#   ALERT_WEBHOOK_URL=alert-webhook-url:latest
#   TRANSACTIONAL_EMAIL_WEBHOOK_URL=transactional-email-webhook-url:latest

# Plain (non-secret) runtime env. No value here may contain a comma —
# gcloud's --set-env-vars is comma-delimited.
ENV_VARS="NODE_ENV=production"
ENV_VARS+=",NEXT_PUBLIC_APP_URL=${APP_URL}"
ENV_VARS+=",GOOGLE_CLOUD_PROJECT_ID=${PROJECT_ID}"
ENV_VARS+=",GCS_BUCKET_NAME=${GCS_BUCKET_NAME}"
ENV_VARS+=",EMAIL_FROM=VoxTree <hello@vox-tree.com>"
ENV_VARS+=",SIMULATION_MODE=false"
ENV_VARS+=",FEATURE_VISUAL_CLONING=false"
ENV_VARS+=",FEATURE_SINGING_VOICE=false"
ENV_VARS+=",FEATURE_TALKING_VIDEO=false"
ENV_VARS+=",STRIPE_FAMILY_MONTHLY_PRICE_ID=${STRIPE_FAMILY_MONTHLY_PRICE_ID}"
ENV_VARS+=",STRIPE_FAMILY_ANNUAL_PRICE_ID=${STRIPE_FAMILY_ANNUAL_PRICE_ID}"
ENV_VARS+=",STRIPE_PREMIUM_MONTHLY_PRICE_ID=${STRIPE_PREMIUM_MONTHLY_PRICE_ID}"
ENV_VARS+=",STRIPE_PREMIUM_ANNUAL_PRICE_ID=${STRIPE_PREMIUM_ANNUAL_PRICE_ID}"
ENV_VARS+=",STRIPE_PILOT_PRICE_ID=${STRIPE_PILOT_PRICE_ID}"
[[ -n "${GOOGLE_CLOUD_CLIENT_EMAIL:-}" ]] && ENV_VARS+=",GOOGLE_CLOUD_CLIENT_EMAIL=${GOOGLE_CLOUD_CLIENT_EMAIL}"
[[ -n "${AUTH_GOOGLE_ID:-}" ]] && ENV_VARS+=",AUTH_GOOGLE_ID=${AUTH_GOOGLE_ID}"
# SEEDVC_SERVICE_URL is deliberately NOT set for the web-only pilot:
# lib/seedvc.ts then defaults to http://localhost:8001 and voice jobs
# cannot run until the worker/SeedVC phase is deployed (see plan §5).

DEPLOY_FLAGS=(
  --image "$IMAGE"
  --region "$REGION"
  --platform managed
  --allow-unauthenticated
  --cpu 1
  --memory 1Gi
  --min-instances 0
  --max-instances 2
  --concurrency 80
  --timeout 300
  --add-cloudsql-instances "${PROJECT_ID}:${REGION}:${SQL_INSTANCE}"
  --set-env-vars "$ENV_VARS"
  --set-secrets "$SECRETS"
)
[[ -n "${RUN_SERVICE_ACCOUNT:-}" ]] && DEPLOY_FLAGS+=(--service-account "$RUN_SERVICE_ACCOUNT")

echo "==> Building $IMAGE via Cloud Build (project $PROJECT_ID, region $REGION)"
run gcloud builds submit \
  --project "$PROJECT_ID" \
  --config cloudbuild.yaml \
  --substitutions "_REGION=${REGION},_AR_REPO=${AR_REPO},_SERVICE=${SERVICE},_IMAGE_TAG=${IMAGE_TAG},_NEXT_PUBLIC_APP_URL=${APP_URL},_NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${STRIPE_PUBLISHABLE_KEY}" \
  .

echo "==> Deploying to Cloud Run service $SERVICE"
run gcloud run deploy "$SERVICE" \
  --project "$PROJECT_ID" \
  "${DEPLOY_FLAGS[@]}"

echo "==> Done. Next manual steps (hosting plan §6): apply db/init/01_schema.sql"
echo "    to a FRESH Cloud SQL instance before enabling signups (only once),"
echo "    create the domain mapping for vox-tree.com, and point the Stripe"
echo "    webhook at ${APP_URL}/api/stripe/webhook."
