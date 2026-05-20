const { RekognitionClient, DetectLabelsCommand, DetectTextCommand } = require('@aws-sdk/client-rekognition');

const client = new RekognitionClient({ region: process.env.AWS_REGION || 'eu-west-1' });

async function see(imageBuffer) {
  const [labels, text] = await Promise.all([
    client.send(new DetectLabelsCommand({
      Image: { Bytes: imageBuffer },
      MaxLabels: 15,
      MinConfidence: 70
    })),
    client.send(new DetectTextCommand({
      Image: { Bytes: imageBuffer }
    }))
  ]);

  return {
    labels: labels.Labels.map(l => ({ name: l.Name, confidence: l.Confidence })),
    text: text.TextDetections.filter(t => t.Type === 'LINE').map(t => t.DetectedText),
    scene: labels.Labels.slice(0, 5).map(l => l.Name).join(', ')
  };
}

module.exports = { see };
