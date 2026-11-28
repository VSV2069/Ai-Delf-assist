import { expect, test, type Page } from "@playwright/test";

import { greetingEvents, learnerTurnEvents } from "../fixtures/realtime/conversation";

/**
 * Classroom vertical slice in a real browser:
 * - our server mints the client secret against the local OpenAI stand-in
 *   (tests/e2e/mock-supabase.mjs; nothing reaches api.openai.com);
 * - the browser's SDP POST to api.openai.com is intercepted and answered by
 *   an in-page loopback peer playing the provider, which streams SYNTHETIC,
 *   SDK-typed events over the real `oai-events` data channel.
 */
const MOCK = "http://127.0.0.1:54399";
const PASSWORD = "Bonjour2026";

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

type ProviderWindow = Window & {
  __provider: {
    answer(offer: string): Promise<string>;
    drop(): void;
    received: { connection: number; event: { type: string; item?: { role?: string } } }[];
    connections: number;
  };
  __streams: MediaStream[];
};

async function installProvider(page: Page) {
  await page.addInitScript(
    ({ greeting, learnerTurn }) => {
      const win = window as unknown as ProviderWindow;
      // Record microphone streams to verify they are released.
      const streams: MediaStream[] = [];
      win.__streams = streams;
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        const stream = await original(constraints);
        streams.push(stream);
        return stream;
      };

      let current: RTCPeerConnection | null = null;
      const provider: ProviderWindow["__provider"] = {
        received: [],
        connections: 0,
        drop() {
          current?.close();
        },
        async answer(offer: string) {
          const connection = ++provider.connections;
          const peer = new RTCPeerConnection();
          current = peer;
          const tone = new AudioContext().createMediaStreamDestination();
          for (const track of tone.stream.getTracks()) peer.addTrack(track, tone.stream);
          peer.ondatachannel = ({ channel }) => {
            let greeted = false;
            channel.onmessage = (message) => {
              const event = JSON.parse(String(message.data));
              provider.received.push({ connection, event });
              if (event.type === "response.create" && !greeted && connection === 1) {
                greeted = true;
                for (const item of greeting) channel.send(JSON.stringify(item));
                setTimeout(() => {
                  for (const item of learnerTurn) channel.send(JSON.stringify(item));
                }, 300);
              }
            };
          };
          await peer.setRemoteDescription({ type: "offer", sdp: offer });
          await peer.setLocalDescription(await peer.createAnswer());
          await new Promise<void>((resolve) => {
            if (peer.iceGatheringState === "complete") return resolve();
            peer.onicegatheringstatechange = () => {
              if (peer.iceGatheringState === "complete") resolve();
            };
          });
          return peer.localDescription!.sdp;
        },
      };
      win.__provider = provider;
    },
    { greeting: greetingEvents, learnerTurn: learnerTurnEvents },
  );

  const sdpRequests: { authorization: string | null; contentType: string | null }[] = [];
  await page.route("https://api.openai.com/**", async (route) => {
    const request = route.request();
    if (!request.url().endsWith("/v1/realtime/calls")) return route.abort();
    sdpRequests.push({
      authorization: request.headers()["authorization"] ?? null,
      contentType: request.headers()["content-type"] ?? null,
    });
    const answer = await page.evaluate(
      (offer) => (window as unknown as ProviderWindow).__provider.answer(offer),
      request.postData() ?? "",
    );
    await route.fulfill({ status: 201, contentType: "application/sdp", body: answer });
  });
  return sdpRequests;
}

async function signUpOnboarded(page: Page, name: string) {
  const email = `${name.toLowerCase()}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.request.post(`${MOCK}/__onboard`, { data: { email } });
  return email;
}

async function mockState(page: Page, email: string) {
  return (await page.request.get(`${MOCK}/__state?email=${encodeURIComponent(email)}`)).json();
}

test("start a lesson, talk with the teacher, see the transcript, finish and save", async ({
  page,
}) => {
  const sdpRequests = await installProvider(page);
  const email = await signUpOnboarded(page, "Marie");

  await page.goto("/dashboard");
  const recommended = page.locator('[data-slot="card"]', { hasText: "Recommended next" });
  const lessonTitle = (await recommended.locator('[data-slot="card-title"]').textContent())!.trim();
  await recommended.getByRole("button", { name: "Start lesson" }).click();
  await expect(page).toHaveURL(/\/classroom\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(lessonTitle);

  const credentials = page.waitForResponse("**/api/realtime/client-secret");
  await page.getByRole("button", { name: "Join the lesson" }).click();
  const secretResponse = await credentials;
  const secretBody = await secretResponse.text();
  expect(secretResponse.status()).toBe(200);
  expect(secretBody).toContain("ek_e2e_");
  expect(secretBody).not.toContain("sk-e2e-mock");
  expect(secretBody).not.toContain("instructions");

  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  const log = page.getByRole("log", { name: "Lesson transcript" });
  await expect(log).toContainText("Bonjour Marie ! Qu’avez-vous fait ce week-end ?");
  await expect(log).toContainText(/Je suis allé au.*marché/);
  await expect(log).toContainText("(not heard clearly)");
  await expect(page.getByText("Transcript saved")).toBeVisible({ timeout: 10_000 });

  // The browser used the ephemeral secret for the SDP exchange.
  expect(sdpRequests).toHaveLength(1);
  expect(sdpRequests[0]?.authorization).toMatch(/^Bearer ek_e2e_/);
  expect(sdpRequests[0]?.contentType).toBe("application/sdp");

  // The server composed the session: model, French transcription, teacher persona.
  const minted = await (await page.request.get(`${MOCK}/__openai-requests`)).json();
  expect(minted).toHaveLength(1);
  expect(minted[0]).toMatchObject({
    expires_after: { anchor: "created_at", seconds: 120 },
    session: {
      type: "realtime",
      model: "gpt-realtime-2.1",
      audio: { input: { transcription: { language: "fr" } }, output: { voice: "marin" } },
    },
  });
  expect(minted[0].session.instructions).toContain("Camille");
  const normalize = (text: string) => text.replace(/\s+/g, " ");
  expect(normalize(minted[0].session.instructions)).toContain(normalize(lessonTitle));

  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();

  const state = await mockState(page, email);
  expect(state.sessions).toHaveLength(1);
  expect(state.sessions[0]).toMatchObject({
    status: "completed",
    realtime_model: "gpt-realtime-2.1",
  });
  expect(
    state.messages.map((row: { provider_item_id: string; role: string }) => [
      row.provider_item_id,
      row.role,
    ]),
  ).toEqual([
    ["item_t1", "teacher"],
    ["item_l1", "student"],
  ]);
  expect(state.messages[1].low_confidence_spans).toHaveLength(1);
  expect(state.messages[1].transcription_confidence).toBeGreaterThan(0.5);

  // The microphone is released when the lesson ends.
  const trackStates = await page.evaluate(() =>
    (window as unknown as ProviderWindow).__streams.flatMap((stream) =>
      stream.getTracks().map((track) => track.readyState),
    ),
  );
  expect(trackStates.length).toBeGreaterThan(0);
  expect(trackStates.every((value) => value === "ended")).toBe(true);

  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const recent = page.locator('[data-slot="card"]', { hasText: "Recent sessions" });
  await expect(recent.getByText("Completed", { exact: true })).toBeVisible();
});

test("with transcripts off, nothing is sent or stored", async ({ page }) => {
  await installProvider(page);
  const email = await signUpOnboarded(page, "Nadia");

  await page.goto("/settings");
  await page.getByRole("switch", { name: "Keep conversation transcripts" }).click();
  await page.getByRole("button", { name: "Save privacy settings" }).click();
  await expect(page.getByText("Privacy settings saved")).toBeVisible();

  const messageRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/messages")) messageRequests.push(request.url());
  });

  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/classroom\//);
  await expect(page.getByText(/Transcripts are off: nothing is saved/)).toBeVisible();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  const log = page.getByRole("log", { name: "Lesson transcript" });
  await expect(log).toContainText(/Je suis allé au.*marché/);
  await expect(page.getByText("Transcript not saved (privacy setting)")).toBeVisible();

  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  const state = await mockState(page, email);
  expect(state.sessions[0]).toMatchObject({ status: "completed", kind: "practice" });
  expect(state.messages).toEqual([]);
  expect(messageRequests).toEqual([]);
});

test("a dropped connection reconnects with a fresh secret and keeps the conversation", async ({
  page,
}) => {
  const sdpRequests = await installProvider(page);
  await signUpOnboarded(page, "Omar");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  const log = page.getByRole("log", { name: "Lesson transcript" });
  await expect(log).toContainText(/Je suis allé au.*marché/);

  await page.evaluate(() => (window as unknown as ProviderWindow).__provider.drop());
  await expect(page.getByText("Connection lost")).toBeVisible();
  await expect(page.getByText("Live", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(log).toContainText(/Je suis allé au.*marché/);

  expect(sdpRequests).toHaveLength(2);
  const minted = await (await page.request.get(`${MOCK}/__openai-requests`)).json();
  expect(minted).toHaveLength(2);

  // The new provider session received the history, a system note, then a reply request.
  const second = await page.evaluate(() =>
    (window as unknown as ProviderWindow).__provider.received
      .filter((entry) => entry.connection === 2)
      .map(
        (entry) =>
          `${entry.event.type}${entry.event.item?.role ? `:${entry.event.item.role}` : ""}`,
      ),
  );
  expect(second).toEqual([
    "conversation.item.create:assistant",
    "conversation.item.create:user",
    "conversation.item.create:system",
    "response.create",
  ]);

  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
});

test("leaving mid-lesson releases the microphone; coming back offers to rejoin", async ({
  page,
}) => {
  await installProvider(page);
  await signUpOnboarded(page, "Lina");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText(
    /Je suis allé au.*marché/,
  );

  // Client-side navigation keeps the route mounted (hidden) with <Activity>.
  await page.getByRole("link", { name: "Leave" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const trackStates = await page.evaluate(() =>
    (window as unknown as ProviderWindow).__streams.flatMap((stream) =>
      stream.getTracks().map((track) => track.readyState),
    ),
  );
  expect(trackStates.length).toBeGreaterThan(0);
  expect(trackStates.every((value) => value === "ended")).toBe(true);

  await page.goBack();
  await expect(page.getByText("You left the lesson")).toBeVisible();
  await page.getByRole("button", { name: "Rejoin" }).click();
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  // The transcript is still there after rejoining.
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText(
    /Je suis allé au.*marché/,
  );
  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
});
