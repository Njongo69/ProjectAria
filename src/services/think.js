const { ComprehendMedicalClient, DetectEntitiesV2Command } = require('@aws-sdk/client-comprehendmedical');

const client = new ComprehendMedicalClient({ region: process.env.AWS_REGION || 'eu-west-1' });

async function think(text) {
  if (!text) return { entities: [], context: '' };

  const result = await client.send(new DetectEntitiesV2Command({ Text: text }));

  const entities = result.Entities.map(e => ({
    text: e.Text,
    category: e.Category,
    type: e.Type,
    score: e.Score
  }));

  const context = entities
    .filter(e => e.score > 0.8)
    .map(e => `${e.category}: ${e.text}`)
    .join('; ');

  return { entities, context };
}

module.exports = { think };
