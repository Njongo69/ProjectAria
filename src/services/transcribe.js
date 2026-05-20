const { TranscribeClient, StartTranscriptionJobCommand, GetTranscriptionJobCommand } = require('@aws-sdk/client-transcribe');
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { v4: uuid } = require('uuid');

const region = process.env.AWS_REGION || 'eu-west-1';
const transcribeClient = new TranscribeClient({ region });
const s3Client = new S3Client({ region });
const BUCKET = process.env.S3_BUCKET || 'project-aria-audio';

async function transcribe(audioBuffer, languageCode = 'en-US') {
  const key = `transcribe/${uuid()}.wav`;

  await s3Client.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: audioBuffer }));

  const jobName = `aria-${uuid()}`;
  await transcribeClient.send(new StartTranscriptionJobCommand({
    TranscriptionJobName: jobName,
    LanguageCode: languageCode,
    Media: { MediaFileUri: `s3://${BUCKET}/${key}` },
    Settings: { VocabularyName: process.env.MEDICAL_VOCABULARY || undefined }
  }));

  // Poll for completion
  let job;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const res = await transcribeClient.send(new GetTranscriptionJobCommand({ TranscriptionJobName: jobName }));
    job = res.TranscriptionJob;
    if (job.TranscriptionJobStatus === 'COMPLETED' || job.TranscriptionJobStatus === 'FAILED') break;
  }

  // Cleanup
  await s3Client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));

  if (job.TranscriptionJobStatus === 'FAILED') throw new Error('Transcription failed');

  const transcriptUri = job.Transcript.TranscriptFileUri;
  const response = await fetch(transcriptUri);
  const data = await response.json();
  return data.results.transcripts[0].transcript;
}

module.exports = { transcribe };
