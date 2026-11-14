import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const transcribeSarvam = createServerFn({ method: "POST" })
  .inputValidator((input: FormData) => {
    if (!(input instanceof FormData)) throw new Error("Invalid recording.");
    const file = input.get("file");
    if (!(file instanceof File) || file.size < 100 || file.size > 8 * 1024 * 1024 || !/^audio\/(webm|ogg)(;|$)/.test(file.type)) {
      throw new Error("Please record a shorter order in WebM or Ogg format.");
    }
    return file;
  })
  .handler(async ({ data: file }) => {
    const key = process.env['SARVAM_API_KEY'];
    if (!key) throw new Error("Sarvam transcription is not configured yet.");
    const form = new FormData();
    // Sarvam rejects codec parameters in the multipart MIME type.
    const type = file.type.split(";")[0] ?? "audio/webm";
    form.set("file", new Blob([file], { type }), file.name);
    form.set("model", "saaras:v3");
    form.set("mode", "codemix");
    try {
      const response = await fetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: { "api-subscription-key": key },
        body: form,
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) {
        console.error("Sarvam transcription rejected", response.status);
        throw new Error("Transcription request failed.");
      }
      const result = z.object({ transcript: z.string().max(4000) }).parse(await response.json());
      if (!result.transcript.trim()) throw new Error("No speech received.");
      return result.transcript;
    } catch (error) {
      console.error("Sarvam transcription failed", error instanceof Error ? error.message : "Unknown error");
      throw new Error("Didn't catch that. Tap to try again, or type the order.");
    }
  });