// Smoke test for Granite extraction with watsonx.ai
// Run with: npm run extract:demo

import { parseProse } from '../src/prose-adapter.js';
import { checkTimeline } from '../src/rules/timeline.js';

// Sample manuscript with a deliberate timeline error
const sampleText = `
Chapter 1: The Beginning (2025)

Sarah discovered an ancient artifact in the museum basement. The inscription dated it to 3000 BCE. She knew this would change everything about ancient history.

Chapter 2: The Revelation (2020)

Five years earlier, Sarah had first heard rumors of the artifact from her mentor, Professor Chen. He warned her that some discoveries were better left buried.
`;

async function demo() {
  console.log('=== Granite Extraction Demo ===\n');
  console.log('Sample text:');
  console.log(sampleText);
  console.log('\n--- Extracting with Granite ---\n');
  
  try {
    // Parse the prose using Granite
    const timeline = await parseProse(sampleText);
    
    console.log('Extracted timeline:');
    console.log(JSON.stringify(timeline, null, 2));
    
    console.log('\n--- Checking for Timeline Contradictions ---\n');
    
    // Check for timeline contradictions
    const contradictions = checkTimeline(timeline);
    
    if (contradictions.length === 0) {
      console.log('✓ No timeline contradictions found.');
    } else {
      console.log(`✗ Found ${contradictions.length} timeline contradiction(s):\n`);
      for (const c of contradictions) {
        console.log(`  - Beat ${c.beat_id}: ${c.message}`);
      }
    }
    
    console.log('\n=== Demo Complete ===');
    
  } catch (error) {
    console.error('Error during extraction:', error.message);
    if (error.stack) {
      console.error('\nStack trace:', error.stack);
    }
    process.exit(1);
  }
}

demo();

// Made with Bob
