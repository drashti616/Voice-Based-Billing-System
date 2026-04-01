const https = require('https');
const fs = require('fs');

https.get('https://api.deepgram.com/v1/listen?model=nova-2&language=multi&smart_format=true&interim_results=true&endpointing=300&utterance_end_ms=1000&keepalive=true', {
  headers: { 'Authorization': 'Token 6f9ec015ba4a595c6f8a166fba8a08c39e3073f5'}
}, res => {
  let body = '';
  res.on('data', d => body+=d);
  res.on('end', () => fs.writeFileSync('deepgram_err.txt', body));
});
