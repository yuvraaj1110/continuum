// Granite extraction wrapper — Phase 2 (I/O, not unit-tested).
//
// Calls IBM Granite to extract structured continuity data from prose.
// Must return the GraniteExtraction shape documented in prose-adapter.js
// ({ units: [...] }).
//
// IMPLEMENT IN IBM BOB:
//   - Read GRANITE_API_KEY / endpoint from env (do NOT hardcode secrets).
//   - Send `text` with a schema-constrained prompt instructing Granite to
//     return ONLY JSON matching the GraniteExtraction shape.
//   - Parse + return the JSON. Throw on malformed output.
// Smoke-test manually with a real chapter; this is not in the unit suite.
export async function graniteExtract(text) {
  // Read API credentials from environment variables
  const apiKey = process.env.GRANITE_API_KEY;
  const apiEndpoint = process.env.GRANITE_API_ENDPOINT || 'https://api.ibm.com/granite/v1/extract';
  
  if (!apiKey) {
    throw new Error('GRANITE_API_KEY environment variable is required');
  }
  
  // Construct the prompt that constrains Granite to return only JSON
  const prompt = `You are a continuity analysis assistant. Extract structured information from the following prose text and return ONLY valid JSON matching this exact schema:

{
  "units": [
    {
      "label": "string (e.g., 'Chapter 1')",
      "summary": "string (one-line summary)",
      "chron": number or null (chronological position like year or day number),
      "flashback": boolean (optional, default false - true if this is an intentional flashback),
      "facts": [
        {
          "entity": "string (character or place name)",
          "type": "string (one of: 'presence', 'knowledge', 'state', 'enter', 'exit', 'speak')",
          "value": "string (optional, for knowledge/state facts)",
          "offstage": boolean (optional, for speak facts - true if O.S./V.O.)
        }
      ]
    }
  ]
}

Return ONLY the JSON object, no additional text or explanation.

Text to analyze:
${text}`;

  try {
    // Make API call to Granite
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        prompt: prompt,
        max_tokens: 4000,
        temperature: 0.1, // Low temperature for more deterministic output
      }),
    });
    
    if (!response.ok) {
      throw new Error(`Granite API error: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    
    // Extract the generated text from the response
    // The exact response format may vary by API, adjust as needed
    let generatedText = result.generated_text || result.text || result.output || '';
    
    // Try to parse the JSON from the response
    // Remove any markdown code blocks if present
    generatedText = generatedText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    const extraction = JSON.parse(generatedText);
    
    // Validate the structure
    if (!extraction.units || !Array.isArray(extraction.units)) {
      throw new Error('Invalid extraction format: missing or invalid "units" array');
    }
    
    return extraction;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Granite returned malformed JSON: ${error.message}`);
    }
    throw error;
  }
}
