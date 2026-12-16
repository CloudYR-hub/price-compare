import Anthropic, { toFile } from '@anthropic-ai/sdk';
import { env } from '../config/env';
import { UNITS } from './validation';

// What we ask Claude to return for one leaflet. Claude is told to answer in
// exactly this shape (structured output), so we do not have to guess at the
// text it writes back.
const LEAFLET_SCHEMA = {
  type: 'object',
  properties: {
    shop: {
      type: 'string',
      description: 'Shop chain name printed on the leaflet, e.g. Maxima, Rimi, Iki, Lidl',
    },
    valid_from: {
      type: ['string', 'null'],
      description: 'First day the prices apply, as YYYY-MM-DD. Null if not printed.',
    },
    valid_until: {
      type: ['string', 'null'],
      description: 'Last day the prices apply, as YYYY-MM-DD. Null if not printed.',
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Product name as printed' },
          size: {
            type: 'number',
            description:
              'Package size converted to the base unit: 500 g is 0.5, 1.5 l is 1.5, 10 eggs is 10',
          },
          unit: { type: 'string', enum: [...UNITS] },
          price: { type: 'number', description: 'Offer price in euros' },
          is_sale: {
            type: 'boolean',
            description: 'True when this is a discounted leaflet price',
          },
        },
        required: ['name', 'size', 'unit', 'price', 'is_sale'],
        additionalProperties: false,
      },
    },
  },
  required: ['shop', 'valid_from', 'valid_until', 'items'],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT = `You read Lithuanian supermarket leaflets and list the products in them.

Rules:
- Only list products that have a clearly printed price. Skip anything unreadable.
- Convert every package size to the base unit: grams to kg (500 g -> 0.5),
  millilitres to litres (330 ml -> 0.33), and piece counts stay as pieces (10 eggs -> 10).
- unit must be "kg" for weight, "l" for liquids, "pcs" for countable items.
- price is the offer price in euros as a number, for example 1.29.
- Do not invent products, prices or sizes. If a value is not printed, leave the
  product out instead of guessing.`;

export type LeafletItem = {
  name: string;
  size: number;
  unit: string;
  price: number;
  is_sale: boolean;
};

export type ParsedLeaflet = {
  shop: string;
  valid_from: string | null;
  valid_until: string | null;
  items: LeafletItem[];
};

export type ParseUsage = {
  input_tokens: number;
  output_tokens: number;
};

export type ParseResult = {
  leaflet: ParsedLeaflet;
  usage: ParseUsage;
};

export class LeafletParseError extends Error {}

// Sends the PDF itself to Claude. There is no PDF text-extraction library:
// supermarket leaflets are mostly pictures, and the model reads the page.
//
// The file is uploaded once through the Files API and referenced by id, instead
// of being pasted into the request as base64. A 21 MB leaflet would grow to
// ~28 MB as base64 and bump into the request size limit.
export async function parseLeaflet(pdf: Buffer): Promise<ParseResult> {
  const client = new Anthropic({ apiKey: env.anthropicApiKey });

  const uploaded = await client.files.upload({
    file: await toFile(pdf, 'leaflet.pdf', { type: 'application/pdf' }),
    // Safety net: deletes itself after an hour even if our own delete fails.
    expires_in_seconds: 3600,
  });

  try {
    // Streaming, because a full leaflet can be hundreds of products and a
    // non-streaming request that long can hit the HTTP timeout.
    const stream = client.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 64000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'document', source: { type: 'file', file_id: uploaded.id } },
            { type: 'text', text: 'List every product and price in this leaflet.' },
          ],
        },
      ],
      output_config: {
        format: { type: 'json_schema', schema: LEAFLET_SCHEMA },
      },
    });

    const response = await stream.finalMessage();

    if (response.stop_reason === 'refusal') {
      throw new LeafletParseError('The model declined to read this file');
    }

    if (response.stop_reason === 'max_tokens') {
      throw new LeafletParseError(
        'The leaflet was too long to read in one go (answer was cut off)',
      );
    }

    const textBlock = response.content.find((block) => block.type === 'text');

    if (!textBlock || textBlock.type !== 'text') {
      throw new LeafletParseError('The model returned no text to read');
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(textBlock.text);
    } catch {
      throw new LeafletParseError('The model did not return valid JSON');
    }

    return {
      leaflet: parsed as ParsedLeaflet,
      usage: {
        input_tokens: response.usage.input_tokens,
        output_tokens: response.usage.output_tokens,
      },
    };
  } finally {
    // Do not leave the shop's leaflet sitting on an outside service.
    await client.files.delete(uploaded.id).catch(() => undefined);
  }
}
