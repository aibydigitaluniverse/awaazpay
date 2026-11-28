// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    handler: (handle: () => unknown) => handle,
    inputValidator: (validate: (input: FormData) => File) => ({
      handler: (handle: (args: { data: File }) => Promise<string>) =>
        (args: { data: FormData }) => handle({ data: validate(args.data) }),
    }),
  }),
}));

import { sarvamStatus, transcribeSarvam } from "./sarvam.functions";

function recording(type = "audio/webm") {
  const form = new FormData();
  form.set("file", new File([new Uint8Array(200)], "order.webm", { type }));
  return form;
}

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("Sarvam transcription proxy", () => {
  it("sends saaras:v3 codemix audio with the subscription header and returns the transcript", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-only-key");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ transcript: "do chai aur one samosa" })));
    vi.stubGlobal("fetch", fetchMock);
    expect(await transcribeSarvam({ data: recording("audio/webm;codecs=opus") })).toBe("do chai aur one samosa");
    const [url, request] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://api.sarvam.ai/speech-to-text");
    expect(request.method).toBe("POST");
    expect(request.headers).toEqual({ "api-subscription-key": "test-only-key" });
    expect(request.body.get("model")).toBe("saaras:v3");
    expect(request.body.get("mode")).toBe("codemix");
    expect(request.body.get("file").size).toBe(200);
    expect(request.body.get("file").type).toBe("audio/webm");
  });

  it("rejects unsupported audio before sending it", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(async () => transcribeSarvam({ data: recording("audio/mp4") })).rejects.toThrow("WebM or Ogg");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not expose provider error details", async () => {
    vi.stubEnv("SARVAM_API_KEY", "test-only-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private provider details", { status: 401 })));
    await expect(transcribeSarvam({ data: recording("audio/ogg") })).rejects.toThrow("Didn't catch that");
  });
  it("reports voice input as off instead of crashing when SARVAM_API_KEY is missing", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    expect(await (sarvamStatus as unknown as () => Promise<{ configured: boolean }>)()).toEqual({ configured: false });
  });
});
