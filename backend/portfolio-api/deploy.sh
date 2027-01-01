#!/usr/bin/env bash
# Explicitly run in Google Cloud Shell after confirming billing and permissions.
# Phase 1 provisions least-privilege identities; Phase 2 deploys a keyless API.
set -euo pipefail
PROJECT="${PORTFOLIO_PROJECT:?Set PORTFOLIO_PROJECT to your Google Cloud project ID}"
REGION="${PORTFOLIO_REGION:-europe-west1}"
RUNTIME="portfolio-runtime@${PROJECT}.iam.gserviceaccount.com"
READER="portfolio-reader@${PROJECT}.iam.gserviceaccount.com"
cd -- "$(dirname -- "$0")"
case "${1:-}" in
  identities)
    gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iamcredentials.googleapis.com drive.googleapis.com sheets.googleapis.com --project="$PROJECT"
    for SA in portfolio-runtime portfolio-reader; do
      if ! gcloud iam service-accounts describe "${SA}@${PROJECT}.iam.gserviceaccount.com" --project="$PROJECT" >/dev/null 2>&1; then
        gcloud iam service-accounts create "$SA" --project="$PROJECT" --display-name="$SA"
      fi
    done
    gcloud iam service-accounts add-iam-policy-binding "$READER" --project="$PROJECT" --member="serviceAccount:$RUNTIME" --role="roles/iam.serviceAccountTokenCreator"
    printf 'Reader account: %s\nShare only the private CV folder, private portfolio documents folder and management Sheet with this exact identity as Viewer. Do not enable anyone-link sharing.\n' "$READER"
    ;;
  service)
    : "${PORTFOLIO_SHEET_ID:?Set the management spreadsheet ID}"
    : "${PORTFOLIO_FOLDER_IDS:?Set the two private folder IDs separated by commas}"
    gcloud run deploy portfolio-secure-api --project="$PROJECT" --region="$REGION" --source=. --service-account="$RUNTIME" --allow-unauthenticated --cpu=1 --memory=2Gi --min-instances=0 --max-instances=2 --concurrency=2 --timeout=120 --set-env-vars="^@^PORTFOLIO_SHEET_ID=$PORTFOLIO_SHEET_ID@PORTFOLIO_FOLDER_IDS=$PORTFOLIO_FOLDER_IDS@PORTFOLIO_READER_ACCOUNT=$READER"
    gcloud run services describe portfolio-secure-api --project="$PROJECT" --region="$REGION" --format='value(status.url)'
    ;;
  *) echo "Usage: bash deploy.sh identities | service" >&2; exit 2;;
esac
