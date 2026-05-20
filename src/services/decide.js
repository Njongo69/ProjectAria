const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION || 'eu-west-1' });

async function decide({ visionData, medicalContext, userText, language }) {
  const prompt = buildPrompt(visionData, medicalContext, userText, language);

  const response = await client.send(new InvokeModelCommand({
    modelId: process.env.BEDROCK_MODEL_ID || 'amazon.nova-lite-v1:0',
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      messages: [{ role: 'user', content: [{ text: prompt }] }],
      system: [{ text: 'You are ARIA, an AI assistant helping visually impaired patients navigate healthcare environments. Provide clear, concise, actionable guidance. Describe surroundings simply. Flag medical information for staff review. Respond in the requested language.' }],
      inferenceConfig: { maxTokens: 500 }
    })
  }));

  const body = JSON.parse(new TextDecoder().decode(response.body));
  return { response: body.output.message.content[0].text, model: 'amazon-nova-lite' };
}

function buildPrompt(visionData, medicalContext, userText, language) {
  let parts = [];
  if (visionData?.scene) parts.push(`Scene: ${visionData.scene}`);
  if (visionData?.text?.length) parts.push(`Visible text: ${visionData.text.join(', ')}`);
  if (medicalContext) parts.push(`Medical context: ${medicalContext}`);
  if (userText) parts.push(`Patient says: "${userText}"`);
  parts.push(`Respond in language: ${language}`);
  return parts.join('\n');
}

module.exports = { decide };
