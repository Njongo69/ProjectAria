# Project ARIA

**Accessible Real-time Intelligent Assistant** for visually impaired patients.

Mothobi Healthcare Group — 45 clinics across South Africa & Ireland.

## Pipeline

1. **SEE** — Amazon Rekognition (label detection, OCR, scene analysis)
2. **THINK** — Amazon Comprehend Medical (entity extraction, medical context)
3. **DECIDE** — Amazon Bedrock Claude (generate patient-friendly guidance)
4. **SPEAK** — Amazon Polly Neural (text-to-speech in 11 SA languages)

Additional: Transcribe (speech-to-text), Translate (multi-language support)

## Setup

```bash
cp .env.example .env
# Edit .env with your AWS credentials
npm install
npm start
```

Open http://localhost:3000

## AWS Services Required

- Rekognition, Comprehend Medical, Bedrock (Claude 3 Sonnet), Polly
- Transcribe, Translate, S3, DynamoDB
- Region: eu-west-1 (primary), af-south-1 (secondary)

## Compliance

- POPIA (South Africa), GDPR (Ireland), HIPAA-aligned
- All data encrypted at rest and in transit
