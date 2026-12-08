// Claude calls used by the backend: reading a handwritten page, and researching an item.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

export const MODEL = "claude-opus-5-5";
// Server-side refusal fallback: if a request is declined, the API retries it on a
// fallback model chosen by category, inside the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export const PageReading = z.object({
  page_number: z.number().int().nullable().describe("Page number written on the page, if any"),
  page_date: z.string().nullable().describe("Date written on the page as YYYY-MM-DD, if any"),
  title: z.string().describe("A short title (max 6 words) summarising the page"),
  raw_text: z.string().describe("Full transcription of the page, line by line"),
  items: z.array(
    z.object({
      kind: z.enum(["idea", "task", "note"]),
      text: z.string().describe("The item's text, transcribed and lightly cleaned up"),
      done: z.boolean().describe("For tasks: true if ticked or struck through"),
      box_x: z.number().int().describe("Left edge of the item on the image, in pixels"),
      box_y: z.number().int().describe("Top edge of the item on the image, in pixels"),
      box_w: z.number().int().describe("Width of the item on the image, in pixels"),
      box_h: z.number().int().describe("Height of the item on the image, in pixels"),
      needs_research: z
        .boolean()
        .describe("True if supporting links or background research would help"),
    }),
  ),
});
export type PageReading = z.infer<typeof PageReading>;

const READ_SYSTEM = `You read photos of pages from a person's A6 plain (unruled) paper notebook.
They write daily ideas and tasks by hand. Transcribe faithfully, keeping their wording.
Split the page into items: a task is something to do (often has a box, dash or tick),
an idea is a thought, plan or concept, a note is anything else worth keeping
(names, numbers, quotes). Sketches get a short description as a note.
Conventions the person may use: ☐ or [] for tasks, ✓ or strike-through for done, ★ or ! for ideas.
For each item give its bounding box in absolute pixel coordinates of the image you see,
origin at the top left. Mark needs_research for ideas or tasks where links, products,
how-tos or background would genuinely help, not for personal errands.`;

export async function readPage(
  client: Anthropic,
  image: { base64: string; mediaType: "image/jpeg" | "image/png"; width: number; height: number },
): Promise<PageReading> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(PageReading) },
    system: READ_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: image.mediaType, data: image.base64 },
          },
          {
            type: "text",
            text: `The image is ${image.width}x${image.height} pixels. Read this notebook page.`,
          },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("The page could not be read (declined).");
  if (!response.parsed_output) throw new Error(`Could not parse page reading (${response.stop_reason})`);
  return response.parsed_output;
}

/** Split quick typed text (widget / app) into items, without image coordinates. */
export const QuickReading = z.object({
  title: z.string(),
  items: z.array(
    z.object({
      kind: z.enum(["idea", "task", "note"]),
      text: z.string(),
      needs_research: z.boolean(),
    }),
  ),
});
export type QuickReading = z.infer<typeof QuickReading>;

export async function splitQuickNote(client: Anthropic, text: string): Promise<QuickReading> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(QuickReading) },
    system:
      "Split a quick note the person typed on their phone into ideas, tasks and notes. " +
      "Keep their wording. Give a short title (max 6 words). Mark needs_research where " +
      "links or background would genuinely help.",
    messages: [{ role: "user", content: text }],
  });
  if (!response.parsed_output) throw new Error(`Could not parse note (${response.stop_reason})`);
  return response.parsed_output;
}

export interface Research {
  summary: string;
  links: { title: string; url: string }[];
}

/** Research one item on the web and return a short note plus the sources it used. */
export async function researchItem(client: Anthropic, item: { kind: string; text: string }, pageContext: string): Promise<Research> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content:
        `From my notebook (${item.kind}): "${item.text}"\n\nOther things on the same page, for context:\n${pageContext}\n\n` +
        "Search the web and give me a short, practical research note (under 120 words, markdown bullets): " +
        "what this is, the best resources or tools, and a concrete next step. Cite your sources.",
    },
  ];
  const tools: Anthropic.Beta.BetaToolUnion[] = [{ type: "web_search_20260318", name: "web_search", max_uses: 4 }];

  let response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: "low" },
    tools,
    messages,
  });
  // Server tools can pause a long turn; resume it a few times.
  for (let i = 0; i < 4 && response.stop_reason === "pause_turn"; i++) {
    messages.push({ role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      output_config: { effort: "low" },
      tools,
      messages,
      ...(response.container ? { container: response.container.id } : {}),
    });
  }
  if (response.stop_reason === "refusal") throw new Error("Research declined");

  const summary: string[] = [];
  const cited = new Map<string, string>();
  const searched = new Map<string, string>();
  for (const block of response.content) {
    if (block.type === "text") {
      summary.push(block.text);
      for (const c of block.citations ?? []) {
        if (c.type === "web_search_result_location" && !cited.has(c.url)) cited.set(c.url, c.title ?? c.url);
      }
    } else if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const r of block.content) if (!searched.has(r.url)) searched.set(r.url, r.title);
    }
  }
  // Prefer sources Claude actually cited; top up with search results.
  const links = [...cited.entries(), ...[...searched.entries()].filter(([u]) => !cited.has(u))]
    .slice(0, 5)
    .map(([url, title]) => ({ url, title }));
  return { summary: summary.join("").trim(), links };
}
