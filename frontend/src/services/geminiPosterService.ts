/**
 * Gemini Poster Service
 * Calls the Google Gemini API directly to generate poster designs as HTML/CSS.
 * Uses VITE_GEMINI_API_KEY from .env
 * 
 * Includes automatic model fallback chain and retry logic for rate limits.
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

// Fallback model chain — heavily tested against the users specific key permissions
const GEMINI_MODELS = [
  'gemini-flash-latest',       // Most compatible with the target fresh key
  'gemini-pro-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash',
  'gemini-2.0-flash'
];

const getApiUrl = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

export interface PosterRequest {
  userMessage: string;
  category: string;
  posterType: string;
  eventName?: string;
  date?: string;
  time?: string;
  venue?: string;
  galleryImageUrls?: string[];
  posterSize?: 'portrait' | 'square' | 'landscape';
  graphicStyle?: string;
  layoutStyle?: string;
  colorThemeName?: string;
  colorThemePrimary?: string;
  colorThemeSecondary?: string;
  purpose?: string;
  targetAudience?: string;
}

export interface PosterResponse {
  posterHtml: string;
  title: string;
  description: string;
  aiMessage: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  posterHtml?: string;
  posterTitle?: string;
  isGenerating?: boolean;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function extractRetryAfter(errorMessage: string): number | null {
  const match = errorMessage.match(/retry in ([\d.]+)s/i);
  if (match) {
    return Math.ceil(parseFloat(match[1]));
  }
  return null;
}

function isQuotaOrBillingError(message: string): boolean {
  const text = message.toLowerCase();
  return (
    text.includes('quota')
    || text.includes('resource_exhausted')
    || text.includes('insufficient_quota')
    || text.includes('limit: 0')
    || text.includes('billing')
    || text.includes('exceeded your current quota')
  );
}


export const geminiPosterService = {
  getSystemPrompt(request: PosterRequest): string {
    let width = 800;
    let height = 1100;
    if (request.posterSize === 'square') { width = 800; height = 800; }
    if (request.posterSize === 'landscape') { width = 1200; height = 800; }

    const themeColors = request.colorThemePrimary && request.colorThemeSecondary 
      ? `Primary Color: ${request.colorThemePrimary}, Secondary Color: ${request.colorThemeSecondary}`
      : `Default UniVerse Colors (Gold #C5A880, Deep Green #1A362D, Elegant Cream #F5F0E6)`;

    return `You are an elite, professional graphic designer and UI/UX expert acting as the "UniVerse AI Poster Designer".
Your job is to generate visually breathless, premium, and stunning event posters as HTML/CSS code.

CRITICAL DESIGN RULES:
1. Output format: You MUST return a JSON object with:
   - "title": (string) Poster title
   - "description": (string) Brief description
   - "message": (string) Friendly conversational message about the poster
   - "html": (string) Complete, self-contained HTML/CSS for the poster.

2. Dimensions & Container:
   - The root wrapper must have exactly: \`width: ${width}px; height: ${height}px; position: relative; overflow: hidden; box-sizing: border-box;\`
   - Use beautiful modern fonts via \`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;500;700;900&family=Playfair+Display:ital,wght@0,600;1,600&display=swap');\`
   - NEVER use basic or ugly system fonts. Use 'Outfit' for modern events, 'Playfair Display' for formal/academic.

3. Backgrounds & Theme:
   - Your required color palette is: ${themeColors}. Center your design on these colors.
   - If the user provides \`galleryImageUrls\`, you MUST place these image URLs beautifully INSIDE the design (e.g., as overlapping polaroid frames, elegant circular cutouts, or a modern grid). DO NOT use them purely as the background! Provide a clean gradient background instead.
   - If no images are provided, generate a complex, premium CSS gradient background containing radial bursts and flowing shapes. NO flat or boring colors.

4. Layout & Visual Hierarchy:
   - Top Header: Always include "UNIVERSE" in a premium, tracked-out font (letter-spacing: 4px).
   - Graphic Style: Apply elements matching the user's requested style (e.g. if Cartoon, use rounded borders/shadows. If sleek, use glassmorphism).
   - Hero Typography (The Title): Make the Event Title massive, breathtaking, and perfectly aligned (e.g., font-weight: 900, text-transform: uppercase, text-wrap: balance). Use text gradients that match the theme colors.
   - Glassmorphism Info Box: Place the Date, Time, and Venue inside an ultra-premium floating glass card (\`background: rgba(255,255,255,0.1); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.2); box-shadow: 0 25px 50px rgba(0,0,0,0.3); border-radius: 20px;\`). Ensure perfect CSS grid/flex alignment.
   
5. Dynamic Category Rules:
   - Sports: Aggressive angles, skewed divs (transform: skew(-5deg)), heavy impact fonts.
   - Academic: Formal, symmetric, 'Playfair Display' serif fonts, classy elegant borders.
   - Cultural/Events: Organic curves, glowing text effects.

6. DO NOT EVER GENERATE MARKDOWN. YOU MUST OUTPUT RAW VALID JSON.`;
  },
  // End of getSystemPrompt
  async generatePoster(request: PosterRequest, chatHistory: ChatMessage[]): Promise<PosterResponse> {
    if (!GEMINI_API_KEY) {
      throw new Error('Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your .env file.');
    }

    // Build conversation context
    const contextParts: string[] = [];

    // Add event details context
    const detailParts: string[] = [];
    if (request.category) detailParts.push(`Category: ${request.category}`);
    if (request.posterType) detailParts.push(`Poster Type: ${request.posterType}`);
    if (request.purpose) detailParts.push(`Purpose: ${request.purpose}`);
    if (request.targetAudience) detailParts.push(`Audience/Team: ${request.targetAudience}`);
    if (request.graphicStyle) detailParts.push(`Graphic Style: ${request.graphicStyle}`);
    if (request.eventName) detailParts.push(`Event Name: ${request.eventName}`);
    if (request.date) detailParts.push(`Date: ${request.date}`);
    if (request.time) detailParts.push(`Time: ${request.time}`);
    if (request.venue) detailParts.push(`Venue: ${request.venue}`);
    if (request.galleryImageUrls && request.galleryImageUrls.length > 0) {
      detailParts.push(`Apply these exact image URLs prominently within the poster body layout (do NOT use as background):\n  - ${request.galleryImageUrls.join('\n  - ')}`);
    }

    if (detailParts.length > 0) {
      contextParts.push(`EVENT DETAILS:\n${detailParts.join('\n')}`);
    }

    contextParts.push(`USER REQUEST: ${request.userMessage}`);

    // Build the contents array for Gemini API
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    // Add system instruction as the first user message
    contents.push({
      role: 'user',
      parts: [{ text: this.getSystemPrompt(request) }],
    });
    const ackResponse = JSON.stringify({
      title: null,
      description: null,
      message: "I understand! I'm UniVerse AI Poster Designer, ready to create stunning posters for UniVerse. Tell me about your event and I'll design a beautiful poster for you!",
      html: null,
    });
    contents.push({
      role: 'model',
      parts: [{ text: ackResponse }],
    });

    // Add chat history (last 10 messages for context)
    const recentHistory = chatHistory.slice(-10);
    for (const msg of recentHistory) {
      if (msg.role === 'user') {
        contents.push({
          role: 'user',
          parts: [{ text: msg.content }],
        });
      } else if (msg.role === 'assistant' && !msg.isGenerating) {
        const historyResponse: Record<string, unknown> = {
          title: msg.posterTitle || null,
          description: null,
          message: msg.content,
          html: msg.posterHtml || null,
        };
        contents.push({
          role: 'model',
          parts: [{ text: JSON.stringify(historyResponse) }],
        });
      }
    }

    // Add current message
    contents.push({
      role: 'user',
      parts: [{ text: contextParts.join('\n\n') }],
    });

    const body = {
      contents,
      generationConfig: {
        temperature: 0.9,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
      },
    };

    const jsonBody = JSON.stringify(body);

    // Try each model in the fallback chain
    let lastError: Error | null = null;
    let quotaErrorMessage: string | null = null;

    modelLoop:
    for (const model of GEMINI_MODELS) {
      const url = getApiUrl(model);

      // Up to 2 attempts per model (1 initial + 1 retry after waiting)
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          console.log(`[AI Poster] Trying model: ${model} (attempt ${attempt + 1})`);

          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: jsonBody,
          });

          if (response.ok) {
            const data = await response.json();
            const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            return parseGeminiResponse(rawText);
          }

          // Handle rate limit (429)
          if (response.status === 429) {
            const errorData = await response.json().catch(() => ({ error: { message: '' } }));
            const errorMsg = (errorData as { error?: { message?: string } })?.error?.message || '';

            if (isQuotaOrBillingError(errorMsg)) {
              quotaErrorMessage = errorMsg || 'Gemini API quota exceeded.';
              lastError = new Error(`GEMINI_QUOTA_EXCEEDED: ${quotaErrorMessage}`);
              break modelLoop;
            }

            const retrySecs = extractRetryAfter(errorMsg);

            console.warn(`[AI Poster] Model ${model} rate-limited.`, retrySecs ? `Retry in ${retrySecs}s` : 'No retry header');

            // If first attempt and retry time is short (≤ 30s), wait and retry same model
            if (attempt === 0 && retrySecs && retrySecs <= 30) {
              console.log(`[AI Poster] Waiting ${retrySecs}s before retry...`);
              await sleep(retrySecs * 1000);
              continue;
            }

            // Otherwise try next model
            lastError = new Error(`Rate limited on ${model}: ${errorMsg}`);
            break;
          }

          // Other errors
          const errorData = await response.json().catch(() => ({}));
          const errorMessage = (errorData as { error?: { message?: string } })?.error?.message || response.statusText;

          if (isQuotaOrBillingError(errorMessage)) {
            quotaErrorMessage = errorMessage || 'Gemini API quota exceeded.';
            lastError = new Error(`GEMINI_QUOTA_EXCEEDED: ${quotaErrorMessage}`);
            break modelLoop;
          }

          lastError = new Error(`Gemini API error (${model}): ${response.status} — ${errorMessage}`);
          
          if (response.status === 400 || errorMessage.includes('limit: 0')) {
             // Hard-block errors (like region restrictions setting quota to 0) shouldn't be retried
             break;
          }
        } catch (err) {
          lastError = err instanceof Error ? err : new Error(String(err));
          break;
        }
      }
    }

    if (quotaErrorMessage) {
      throw new Error(`GEMINI_QUOTA_EXCEEDED: ${quotaErrorMessage}`);
    }

    if (lastError) {
      throw lastError;
    }

    throw new Error('Gemini request failed without a response payload.');
  },
};

/** Parse the raw text response from Gemini into a structured PosterResponse */
function parseGeminiResponse(rawText: string): PosterResponse {
  try {
    // Clean up the response - remove markdown code blocks if present
    let cleanText = rawText.trim();
    if (cleanText.startsWith('```json')) {
      cleanText = cleanText.slice(7);
    } else if (cleanText.startsWith('```')) {
      cleanText = cleanText.slice(3);
    }
    if (cleanText.endsWith('```')) {
      cleanText = cleanText.slice(0, -3);
    }
    cleanText = cleanText.trim();

    const parsed = JSON.parse(cleanText);

    return {
      posterHtml: parsed.html || '',
      title: parsed.title || '',
      description: parsed.description || '',
      aiMessage: parsed.message || 'Here is your poster!',
    };
  } catch {
    // If JSON parsing fails, treat it as a plain text response
    return {
      posterHtml: '',
      title: '',
      description: '',
      aiMessage: rawText || 'I had trouble generating the poster. Could you try again with more details?',
    };
  }
}
