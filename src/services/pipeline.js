const { see } = require('./see');
const { think } = require('./think');
const { decide } = require('./decide');
const { speak } = require('./speak');
const { TranslateClient, TranslateTextCommand } = require('@aws-sdk/client-translate');

const translateClient = new TranslateClient({ region: process.env.AWS_REGION || 'eu-west-1' });

async function pipeline({ image, text, language }) {
  const steps = {};

  // SEE: Analyze image if provided
  if (image) {
    steps.see = await see(image);
  }

  // Translate user text to English for medical analysis if needed
  let englishText = text;
  if (text && language !== 'en') {
    try {
      const translated = await translateClient.send(new TranslateTextCommand({
        Text: text, SourceLanguageCode: language, TargetLanguageCode: 'en'
      }));
      englishText = translated.TranslatedText;
    } catch (e) {
      englishText = text; // Use original if translation unsupported
    }
  }

  // THINK: Extract medical entities
  const combinedText = [englishText, steps.see?.text?.join(' ')].filter(Boolean).join('. ');
  steps.think = await think(combinedText);

  // DECIDE: Generate response using Bedrock
  steps.decide = await decide({
    visionData: steps.see,
    medicalContext: steps.think.context,
    userText: text,
    language
  });

  // SPEAK: Generate audio
  const audioBuffer = await speak(steps.decide.response, language);
  steps.audioBase64 = audioBuffer.toString('base64');

  return {
    response: steps.decide.response,
    audio: steps.audioBase64,
    vision: steps.see || null,
    medical: steps.think.entities,
    pipeline: ['SEE', 'THINK', 'DECIDE', 'SPEAK']
  };
}

module.exports = { pipeline };
