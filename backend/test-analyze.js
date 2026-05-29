import fetch from 'node-fetch';
import fs from 'fs';

async function test() {
  try {
    const transcripts = JSON.parse(fs.readFileSync('../sample-transcripts.json', 'utf8')).transcripts;
    const body = {
      transcript: transcripts[0].transcript,
      model: 'llama3.2',
      useMock: false
    };

    console.log('Sending request to backend /api/analyze...');
    const res = await fetch('http://localhost:5000/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    console.log('Status:', res.status);
    const data = await res.json();
    console.log('Response:', JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
