const { PollyClient, SynthesizeSpeechCommand } = require('@aws-sdk/client-polly');

const client = new PollyClient({ region: process.env.AWS_REGION || 'eu-west-1' });

const VOICE_MAP = {
  'en': 'Joanna', 'af': 'Joanna', 'zu': 'Joanna',
  'xh': 'Joanna', 'st': 'Joanna', 'tn': 'Joanna',
  'fr': 'Lea', 'pt': 'Ines', 'es': 'Lucia', 'de': 'Vicki'
};

async function speak(text, language = 'en') {
  const voiceId = VOICE_MAP[language] || 'Joanna';

  const result = await client.send(new SynthesizeSpeechCommand({
    Text: text,
    OutputFormat: 'mp3',
    VoiceId: voiceId,
    Engine: 'neural'
  }));

  const chunks = [];
  for await (const chunk of result.AudioStream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

module.exports = { speak };
