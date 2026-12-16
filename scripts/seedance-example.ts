// Seedance 2.5 text-to-video example using the official Higgsfield SDK.
// Run: npm run seedance   (makes a billable generation request)
import {
  createHiggsfieldClient,
  AuthenticationError,
  NotEnoughCreditsError,
  ValidationError,
  BadInputError,
  CredentialsMissedError,
  TimeoutError,
} from "@higgsfield/client/v2";

// Load .env.local into process.env (server-side only; values are never printed).
try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: fall back to variables already set in the environment.
}

// The TS SDK's name is HF_CREDENTIALS; the design handoff calls it HF_KEY. Either works.
const credentials = (process.env.HF_CREDENTIALS || process.env.HF_KEY)?.trim();
if (!credentials) {
  console.error("HF_CREDENTIALS (or HF_KEY) is not set. Add it to .env.local as key-id:key-secret.");
  process.exit(1);
}

const client = createHiggsfieldClient({
  credentials,
  maxPollTime: 15 * 60 * 1000, // video can take longer than the SDK's 5-minute default
});

const MODEL = "bytedance/seedance-2.5/text-to-video";

async function main(): Promise<void> {
  console.log(`Submitting ${MODEL} and waiting for completion...`);

  const result = await client.subscribe(MODEL, {
    input: {
      prompt: "A cinematic scene at sunset",
      duration: 5,
      resolution: "720p",
      aspect_ratio: "16:9",
    },
    withPolling: true,
  });

  // The SDK types list queued/in_progress/completed/failed/nsfw; "canceled" is
  // handled too in case the API returns it.
  const status = result.status as string;
  console.log(`Request ${result.request_id} finished with status: ${status}`);

  switch (status) {
    case "completed": {
      const url = result.video?.url;
      if (!url) {
        console.error("Request completed but no video URL was returned.");
        process.exit(1);
      }
      console.log(`Video URL: ${url}`);
      return;
    }
    case "nsfw":
      console.error("Generation was rejected by moderation (credits are refunded).");
      break;
    case "failed":
      console.error("Generation failed (credits are refunded).");
      break;
    case "canceled":
    case "cancelled":
      console.error("Generation was canceled.");
      break;
    default:
      console.error(`Generation did not complete (status: ${status}).`);
  }
  process.exit(1);
}

main().catch((err: unknown) => {
  if (err instanceof CredentialsMissedError || err instanceof AuthenticationError) {
    console.error("Authentication failed: check HF_CREDENTIALS in .env.local.");
  } else if (err instanceof NotEnoughCreditsError) {
    console.error("Not enough Higgsfield credits for this generation.");
  } else if (err instanceof ValidationError || err instanceof BadInputError) {
    console.error("The API rejected the input:", err.message);
  } else if (err instanceof TimeoutError) {
    console.error("Timed out waiting for the video:", err.message);
  } else {
    console.error("Request failed:", err instanceof Error ? err.message : err);
  }
  process.exit(1);
});
