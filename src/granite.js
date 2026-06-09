// Granite extraction wrapper — Phase 2 (I/O, not unit-tested).
//
// Calls IBM watsonx.ai Granite to extract structured continuity data from prose.
// Must return the GraniteExtraction shape documented in prose-adapter.js
// ({ units: [...] }).

// In-memory token cache
let cachedToken = null;
let tokenExpiry = 0;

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
 * Extract structured continuity data from prose using IBM watsonx.ai Granite.
 */
export async function graniteExtract(text) {
  // Read configuration from environment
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
  
  // Construct the prompt with schema and one-shot example
  const prompt = `You are a continuity analysis assistant. Extract structured information from prose manuscripts.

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
        { "entity": "Alice", "type": "knowledge", "value": "the secret code" }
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

Example input:
"Chapter 1: The Discovery (1995)
Sarah found the ancient map in her grandmother's attic. It showed a location she'd never heard of.

Chapter 2: The Journey (1996)
Sarah traveled to the remote island marked on the map."

Example output:
{
  "units": [
    {
      "label": "Chapter 1",
      "summary": "Sarah discovers ancient map",
      "chron": 1995,
      "flashback": false,
      "facts": [
        { "entity": "Sarah", "type": "presence" },
        { "entity": "Sarah", "type": "knowledge", "value": "ancient map location" }
      ]
    },
    {
      "label": "Chapter 2",
      "summary": "Sarah travels to island",
      "chron": 1996,
      "flashback": false,
      "facts": [
        { "entity": "Sarah", "type": "presence" }
      ]
    }
  ]
}

Now analyze this text and return ONLY the JSON:

${text}`;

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
    
    let generatedText = result.results[0].generated_text.trim();
    
    // Strip any markdown code fences
    generatedText = generatedText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    // Parse JSON
    let extraction;
    try {
      extraction = JSON.parse(generatedText);
    } catch (parseError) {
      throw new Error(`Granite returned malformed JSON. Raw output:\n${generatedText}\n\nParse error: ${parseError.message}`);
    }
    
    // Validate structure
    if (!extraction.units || !Array.isArray(extraction.units)) {
      throw new Error(`Invalid extraction format: missing or invalid "units" array. Got: ${JSON.stringify(extraction)}`);
    }
    
    return extraction;
  } catch (error) {
    // Re-throw with context
    throw error;
  }
}
