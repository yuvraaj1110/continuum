// Granite extraction wrapper — Phase 2 (I/O, not unit-tested).
//
// Supports two providers: Ollama (local) and watsonx.ai (cloud).
// Provider is chosen by process.env.GRANITE_PROVIDER ('ollama' default, or 'watsonx').
// Must return the GraniteExtraction shape documented in prose-adapter.js
// ({ units: [...] }).

// In-memory token cache for watsonx
let cachedToken = null;
let tokenExpiry = 0;

/**
 * Build the shared prompt with schema and one-shot example.
 * Used by both Ollama and watsonx providers.
 */
function buildPrompt(text) {
  return `You are a continuity analysis assistant. Extract structured information from prose manuscripts.

Return ONLY valid JSON matching this exact schema (no markdown, no explanation):

{
  "units": [
    {
      "label": "Chapter 1",
      "summary": "Brief one-line summary",
      "chron": 1990,
      "flashback": false,
      "facts": [
        { "entity": "Alice", "type": "presence" },
        { "entity": "Alice", "type": "knowledge", "value": "the secret code", "mode": "learn" }
      ]
    }
  ]
}

Schema rules:
- label: chapter/section identifier (string)
- summary: one-line summary (string)
- chron: chronological year/day if stated, else null (number or null)
- flashback: true if intentional out-of-order scene, else false (boolean)
- facts: array of character/place facts
  - entity: character or place name (string)
  - type: one of "presence", "knowledge", "state", "enter", "exit", "speak"
  - value: (optional) for knowledge/state facts (string)
  - offstage: (optional) for speak facts, true if O.S./V.O. (boolean)
  - mode: (required for knowledge facts) "learn" or "use" (string)
    - "learn": the scene where the character is FIRST TOLD / DISCOVERS the information from an external source (a letter, another character, an event). This is the ORIGIN of their knowing.
    - "use": any moment the character references, reacts to, or acts on that information — including emotional reactions like confronting or grieving.

CRITICAL: If a character reacts to information in an earlier scene than the scene where they are first told it, tag the reaction as "use" and the telling as "learn" — do NOT assume the first mention is learn. Anchor "learn" to the explicit moment of being informed.

Example 1 - Normal sequence (learn then use):
"Chapter 1: The Discovery (1995)
Sarah found the ancient map in her grandmother's attic. It showed a location she'd never heard of.

Chapter 2: The Journey (1996)
Sarah traveled to the remote island marked on the map."

Example 1 output:
{
  "units": [
    {
      "label": "Chapter 1",
      "summary": "Sarah discovers ancient map",
      "chron": 1995,
      "flashback": false,
      "facts": [
        { "entity": "Sarah", "type": "presence" },
        { "entity": "Sarah", "type": "knowledge", "value": "ancient map location", "mode": "learn" }
      ]
    },
    {
      "label": "Chapter 2",
      "summary": "Sarah travels to island",
      "chron": 1996,
      "flashback": false,
      "facts": [
        { "entity": "Sarah", "type": "presence" },
        { "entity": "Sarah", "type": "knowledge", "value": "ancient map location", "mode": "use" }
      ]
    }
  ]
}

Example 2 - Reaction before revelation (use then learn):
"Chapter 1: The Confrontation (2010)
Marcus stormed into the office, furious about the betrayal. He couldn't believe what had been done.

Chapter 2: The Letter (2009, flashback)
Marcus opened the letter from his partner. It revealed the entire scheme to embezzle funds."

Example 2 output:
{
  "units": [
    {
      "label": "Chapter 1",
      "summary": "Marcus confronts about betrayal",
      "chron": 2010,
      "flashback": false,
      "facts": [
        { "entity": "Marcus", "type": "presence" },
        { "entity": "Marcus", "type": "knowledge", "value": "partner's embezzlement scheme", "mode": "use" }
      ]
    },
    {
      "label": "Chapter 2",
      "summary": "Marcus reads revealing letter",
      "chron": 2009,
      "flashback": true,
      "facts": [
        { "entity": "Marcus", "type": "presence" },
        { "entity": "Marcus", "type": "knowledge", "value": "partner's embezzlement scheme", "mode": "learn" }
      ]
    }
  ]
}

IMPORTANT: For every knowledge fact, you MUST include a "mode" field set to either "learn" or "use".

Now analyze this text and return ONLY the JSON:

${text}`;
}

/**
 * Parse and validate Granite response JSON.
 * Strips markdown fences, parses JSON, validates structure.
 * Used by both Ollama and watsonx providers.
 */
function parseGraniteResponse(rawText) {
  // Strip any markdown code fences
  let cleanedText = rawText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  
  // Parse JSON
  let extraction;
  try {
    extraction = JSON.parse(cleanedText);
  } catch (parseError) {
    throw new Error(`Granite returned malformed JSON. Raw output:\n${rawText}\n\nParse error: ${parseError.message}`);
  }
  
  // Validate structure
  if (!extraction.units || !Array.isArray(extraction.units)) {
    throw new Error(`Invalid extraction format: missing or invalid "units" array. Got: ${JSON.stringify(extraction)}`);
  }
  
  return extraction;
}

/**
 * Get an IAM access token for watsonx.ai, with caching.
 * Tokens are cached until 5 minutes before expiry.
 */
async function getIAMToken() {
  const apiKey = process.env.WATSONX_API_KEY;
  
  if (!apiKey) {
    throw new Error('WATSONX_API_KEY environment variable is required');
  }
  
  // Check if we have a valid cached token (with 5 min buffer)
  const now = Date.now();
  if (cachedToken && tokenExpiry > now + 5 * 60 * 1000) {
    return cachedToken;
  }
  
  // Request new token
  const response = await fetch('https://iam.cloud.ibm.com/identity/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `grant_type=urn:ibm:params:oauth:grant-type:apikey&apikey=${apiKey}`,
  });
  
  if (!response.ok) {
    throw new Error(`IAM token request failed: ${response.status} ${response.statusText}`);
  }
  
  const data = await response.json();
  
  // Cache the token
  cachedToken = data.access_token;
  tokenExpiry = now + (data.expires_in * 1000); // expires_in is in seconds
  
  return cachedToken;
}

/**
 * Extract using Ollama (local provider).
 */
async function extractWithOllama(text) {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
  const ollamaModel = process.env.OLLAMA_MODEL || 'granite3.3';
  
  const prompt = buildPrompt(text);
  
  try {
    const response = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: ollamaModel,
        prompt: prompt,
        stream: false,
        format: 'json',
        options: {
          temperature: 0,
        },
      }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}\n${errorText}`);
    }
    
    const result = await response.json();
    
    // Extract generated text from Ollama response
    if (!result.response) {
      throw new Error('Unexpected Ollama response format: missing response field');
    }
    
    const generatedText = result.response.trim();
    
    // Use shared parser
    return parseGraniteResponse(generatedText);
  } catch (error) {
    throw error;
  }
}

/**
 * Extract using watsonx.ai (cloud provider).
 */
async function extractWithWatsonx(text) {
  const projectId = process.env.WATSONX_PROJECT_ID;
  const watsonxUrl = process.env.WATSONX_URL;
  const modelId = process.env.GRANITE_MODEL_ID || 'ibm/granite-13b-chat-v2';
  
  if (!projectId) {
    throw new Error('WATSONX_PROJECT_ID environment variable is required');
  }
  if (!watsonxUrl) {
    throw new Error('WATSONX_URL environment variable is required');
  }
  
  // Get IAM token
  const accessToken = await getIAMToken();
  
  const prompt = buildPrompt(text);
  
  try {
    // Call watsonx.ai Granite API
    const response = await fetch(`${watsonxUrl}/ml/v1/text/generation?version=2023-05-29`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        model_id: modelId,
        project_id: projectId,
        input: prompt,
        parameters: {
          decoding_method: 'greedy',
          max_new_tokens: 2000,
        },
      }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`watsonx.ai API error: ${response.status} ${response.statusText}\n${errorText}`);
    }
    
    const result = await response.json();
    
    // Extract generated text from response
    if (!result.results || !result.results[0] || !result.results[0].generated_text) {
      throw new Error('Unexpected watsonx.ai response format: missing results[0].generated_text');
    }
    
    const generatedText = result.results[0].generated_text.trim();
    
    // Use shared parser
    return parseGraniteResponse(generatedText);
  } catch (error) {
    throw error;
  }
}

/**
 * Extract structured continuity data from prose.
 * Dispatches to Ollama or watsonx based on GRANITE_PROVIDER env var.
 */
export async function graniteExtract(text) {
  const provider = process.env.GRANITE_PROVIDER || 'ollama';
  
  if (provider === 'ollama') {
    return extractWithOllama(text);
  } else if (provider === 'watsonx') {
    return extractWithWatsonx(text);
  } else {
    throw new Error(`Unknown GRANITE_PROVIDER: ${provider}. Must be 'ollama' or 'watsonx'.`);
  }
}
